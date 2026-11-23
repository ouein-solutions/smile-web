[CmdletBinding()]
param(
    [Parameter(Mandatory = $true)]
    [string]$FeaturePath,

    [Parameter(Mandatory = $true)]
    [ValidateSet(
        "StartBuild",
        "Begin",
        "ResumeDeveloper",
        "DeveloperImplemented",
        "InvalidHandoff",
        "TestPass",
        "TestFail",
        "TestBlocked",
        "ResumeTest",
        "ReviewApprove",
        "ReviewChanges",
        "EnterAwaitingMerge",
        "Complete",
        "Block",
        "Unblock"
    )]
    [string]$Action,

    [string]$TaskId,
    [string]$NextTask,
    [string]$BlockedReason,
    [string]$Authorization,
    [string]$Evidence = "N/A"
)

$ErrorActionPreference = "Stop"
Set-StrictMode -Version Latest

# ---------------------------------------------------------------------------
# Paths
# ---------------------------------------------------------------------------

$repoRoot = Split-Path -Parent $PSScriptRoot

if (Split-Path -Path $FeaturePath -IsAbsolute) {
    $candidatePath = $FeaturePath
}
else {
    $candidatePath = Join-Path $repoRoot $FeaturePath
}

$resolvedFeaturePath = $ExecutionContext.SessionState.Path.GetUnresolvedProviderPathFromPSPath($candidatePath)

$statePath = Join-Path $resolvedFeaturePath "workflow-state.json"
$logPath   = Join-Path $resolvedFeaturePath "execution-log.md"
$lockPath  = Join-Path $resolvedFeaturePath ".workflow-transition.lock"

if (-not (Test-Path -LiteralPath $resolvedFeaturePath -PathType Container)) {
    throw "Feature folder does not exist: $resolvedFeaturePath"
}

if (-not (Test-Path -LiteralPath $statePath -PathType Leaf)) {
    throw "workflow-state.json does not exist: $statePath"
}

# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

function Test-Blank {
    param($Value)
    return ($null -eq $Value) -or ("$Value".Trim().Length -eq 0)
}

function Assert-RealEvidence {
    param([Parameter(Mandatory = $true)][string]$Context)

    if ((Test-Blank $Evidence) -or $Evidence.Trim() -eq "N/A") {
        throw "$Context requires specific -Evidence; Evidence=N/A is not allowed."
    }
}

function Assert-Authorization {
    param(
        [Parameter(Mandatory = $true)][string]$Expected,
        [Parameter(Mandatory = $true)][string]$Context
    )

    if ($Authorization -ne $Expected) {
        throw "$Context requires -Authorization $Expected."
    }
}

function Read-WorkflowState {
    param([Parameter(Mandatory = $true)][string]$Path)

    try {
        return Get-Content -LiteralPath $Path -Raw -Encoding UTF8 | ConvertFrom-Json
    }
    catch {
        throw "workflow-state.json is not valid JSON: $($_.Exception.Message)"
    }
}

function Get-TaskStatus {
    param(
        [Parameter(Mandatory = $true)][object]$State,
        [Parameter(Mandatory = $true)][string]$Id
    )

    $property = $State.tasks.PSObject.Properties[$Id]

    if ($null -eq $property) {
        throw "Task '$Id' does not exist in workflow-state.json."
    }

    return [string]$property.Value.status
}

function Set-TaskStatus {
    param(
        [Parameter(Mandatory = $true)][object]$State,
        [Parameter(Mandatory = $true)][string]$Id,
        [Parameter(Mandatory = $true)][string]$Status
    )

    $property = $State.tasks.PSObject.Properties[$Id]

    if ($null -eq $property) {
        throw "Task '$Id' does not exist in workflow-state.json."
    }

    $property.Value.status = $Status
}

function Assert-Status {
    param(
        [Parameter(Mandatory = $true)][string]$Actual,
        [Parameter(Mandatory = $true)][string[]]$Allowed,
        [Parameter(Mandatory = $true)][string]$Context
    )

    if ($Allowed -notcontains $Actual) {
        throw "$Context requires status [$($Allowed -join ', ')], but found '$Actual'."
    }
}

function Assert-State {
    param(
        [Parameter(Mandatory = $true)][object]$State,
        [Parameter(Mandatory = $true)][string[]]$Allowed,
        [Parameter(Mandatory = $true)][string]$Context
    )

    if ($Allowed -notcontains [string]$State.state) {
        throw "$Context requires workflow state [$($Allowed -join ', ')], but found '$($State.state)'."
    }
}

function Assert-TaskId {
    param([string]$Id)

    if (Test-Blank $Id) {
        throw "TaskId is required for action '$Action'."
    }

    if ($Id -notmatch '^T\d{3}$') {
        throw "TaskId must match T###. Received '$Id'."
    }
}

function Assert-CurrentTask {
    param(
        [Parameter(Mandatory = $true)][object]$State,
        [Parameter(Mandatory = $true)][string]$Id,
        [Parameter(Mandatory = $true)][string]$Context
    )

    if ($State.currentTask -ne $Id) {
        throw "$Context TaskId '$Id' does not match currentTask '$($State.currentTask)'."
    }
}

function Assert-AllReviewed {
    param(
        [Parameter(Mandatory = $true)][object]$State,
        [Parameter(Mandatory = $true)][string]$Context
    )

    foreach ($taskProperty in $State.tasks.PSObject.Properties) {
        if ($taskProperty.Value.status -ne "REVIEWED") {
            throw "$Context requires every task to be REVIEWED. Task '$($taskProperty.Name)' is '$($taskProperty.Value.status)'."
        }
    }
}

function Clear-Outcomes {
    param([Parameter(Mandatory = $true)][object]$State)

    $State.testerResult = $null
    $State.reviewerDecision = $null
    $State.blockedReason = $null
}

function Assert-WorkflowState {
    param([Parameter(Mandatory = $true)][object]$State)

    $workflowStates = @(
        "DISCOVER", "SPECIFY", "DESIGN", "PLAN", "AWAITING_APPROVAL",
        "BUILD", "TEST", "REVIEW", "AWAITING_MERGE", "COMPLETE", "BLOCKED"
    )

    $taskStatuses = @(
        "TODO", "IN_PROGRESS", "IMPLEMENTED", "TEST_BLOCKED",
        "TEST_FAILED", "TEST_PASSED", "CHANGES_REQUESTED", "REVIEWED"
    )

    $requiredFields = @(
        "version", "feature", "state", "currentTask", "tasks",
        "testerResult", "reviewerDecision", "blockedReason"
    )

    $actualFields = @($State.PSObject.Properties.Name)

    foreach ($field in $requiredFields) {
        if ($actualFields -notcontains $field) {
            throw "workflow-state.json is missing required field '$field'."
        }
    }

    foreach ($field in $actualFields) {
        if ($requiredFields -notcontains $field) {
            throw "workflow-state.json contains unsupported field '$field'."
        }
    }

    if ([int]$State.version -ne 1) {
        throw "Unsupported workflow-state version '$($State.version)'. Expected version 1."
    }

    if ($workflowStates -notcontains [string]$State.state) {
        throw "Unsupported workflow state '$($State.state)'."
    }

    if (Test-Blank $State.feature) {
        throw "workflow-state feature must not be empty."
    }

    if ($null -ne $State.currentTask -and [string]$State.currentTask -notmatch '^T\d{3}$') {
        throw "currentTask must be null or match T###."
    }

    foreach ($taskProperty in $State.tasks.PSObject.Properties) {
        if ($taskProperty.Name -notmatch '^T\d{3}$') {
            throw "Invalid task ID '$($taskProperty.Name)'. Expected T###."
        }

        $taskFields = @($taskProperty.Value.PSObject.Properties.Name)

        if ($taskFields.Count -ne 1 -or $taskFields[0] -ne "status") {
            throw "Task '$($taskProperty.Name)' must contain only the 'status' field."
        }

        if ($taskStatuses -notcontains [string]$taskProperty.Value.status) {
            throw "Task '$($taskProperty.Name)' has invalid status '$($taskProperty.Value.status)'."
        }
    }

    if ($null -ne $State.currentTask) {
        if ($null -eq $State.tasks.PSObject.Properties[[string]$State.currentTask]) {
            throw "currentTask '$($State.currentTask)' does not exist in tasks."
        }
    }

    if ($null -ne $State.testerResult -and @("PASS", "FAIL") -notcontains $State.testerResult) {
        throw "testerResult must be null, PASS, or FAIL."
    }

    if ($null -ne $State.reviewerDecision -and @("APPROVE", "REQUEST_CHANGES") -notcontains $State.reviewerDecision) {
        throw "reviewerDecision must be null, APPROVE, or REQUEST_CHANGES."
    }

    if ($null -ne $State.blockedReason -and (Test-Blank $State.blockedReason)) {
        throw "blockedReason must be null or a non-empty string."
    }

    if ($State.state -eq "BLOCKED" -and (Test-Blank $State.blockedReason)) {
        throw "BLOCKED state requires a blockedReason."
    }

    if ($State.state -eq "TEST") {
        if ($null -eq $State.currentTask) {
            throw "TEST state requires currentTask."
        }

        $status = Get-TaskStatus -State $State -Id ([string]$State.currentTask)

        if (@("IMPLEMENTED", "TEST_BLOCKED") -notcontains $status) {
            throw "TEST state requires current task status IMPLEMENTED or TEST_BLOCKED."
        }
    }

    if ($State.state -eq "REVIEW") {
        if ($null -eq $State.currentTask) {
            throw "REVIEW state requires currentTask."
        }

        $status = Get-TaskStatus -State $State -Id ([string]$State.currentTask)

        if ($status -ne "TEST_PASSED") {
            throw "REVIEW state requires current task status TEST_PASSED."
        }
    }

    if (@("AWAITING_MERGE", "COMPLETE") -contains $State.state) {
        foreach ($taskProperty in $State.tasks.PSObject.Properties) {
            if ($taskProperty.Value.status -ne "REVIEWED") {
                throw "$($State.state) requires every task to be REVIEWED."
            }
        }

        if ($null -ne $State.currentTask) {
            throw "$($State.state) requires currentTask = null."
        }

        if ($null -ne $State.blockedReason) {
            throw "$($State.state) requires blockedReason = null."
        }
    }
}

function Write-Utf8NoBom {
    param(
        [Parameter(Mandatory = $true)][string]$Path,
        [Parameter(Mandatory = $true)][AllowEmptyString()][string]$Content
    )

    $encoding = New-Object System.Text.UTF8Encoding($false)
    $writer = New-Object System.IO.StreamWriter($Path, $false, $encoding)

    try {
        $writer.Write($Content)
    }
    finally {
        $writer.Dispose()
    }
}

function New-TransitionLogEntry {
    param(
        [string]$Task,
        [string]$TransitionAction,
        [string]$FromState,
        [string]$ToState,
        [string]$FromStatus,
        [string]$ToStatus,
        [string]$EvidenceText
    )

    $timestamp = (Get-Date).ToString("yyyy-MM-ddTHH:mm:ssK")

    $lines = @(
        "",
        "## $timestamp | $Task | Orchestrator | $TransitionAction",
        "",
        "- State before / after: $FromState / $ToState",
        "- Task status before / after: $FromStatus / $ToStatus",
        "- Evidence: $EvidenceText",
        "- Decision: Deterministic transition accepted by scripts/transition-task.ps1."
    )

    return ($lines -join "`n")
}

function Commit-StateAndLogTransaction {
    param(
        [Parameter(Mandatory = $true)][object]$State,
        [Parameter(Mandatory = $true)][string]$StateFile,
        [Parameter(Mandatory = $true)][string]$LogFile,
        [Parameter(Mandatory = $true)][string]$LogEntry
    )

    $directory = Split-Path -Parent $StateFile
    $transactionId = (New-Guid).ToString("N")

    $stateTemp   = Join-Path $directory "workflow-state.$transactionId.tmp"
    $logTemp     = Join-Path $directory "execution-log.$transactionId.tmp"
    $stateBackup = Join-Path $directory "workflow-state.$transactionId.bak"
    $logBackup   = Join-Path $directory "execution-log.$transactionId.bak"

    $logExisted = Test-Path -LiteralPath $LogFile -PathType Leaf

    try {
        # 1. Prepare both new files without touching live files.
        $stateJson = $State | ConvertTo-Json -Depth 20
        Write-Utf8NoBom -Path $stateTemp -Content ($stateJson + "`n")

        $preparedState = Read-WorkflowState -Path $stateTemp
        Assert-WorkflowState -State $preparedState

        if ($logExisted) {
            $existingLog = Get-Content -LiteralPath $LogFile -Raw -Encoding UTF8
            if ($null -eq $existingLog) { $existingLog = "" }
        }
        else {
            $existingLog = "# Execution Log`n"
        }

        $newLog = $existingLog.TrimEnd("`r", "`n") + "`n" + $LogEntry.TrimEnd("`r", "`n") + "`n"
        Write-Utf8NoBom -Path $logTemp -Content $newLog

        # 2. Back up live files.
        Copy-Item -LiteralPath $StateFile -Destination $stateBackup -Force

        if ($logExisted) {
            Copy-Item -LiteralPath $LogFile -Destination $logBackup -Force
        }

        # 3. Commit both.
        Move-Item -LiteralPath $stateTemp -Destination $StateFile -Force
        Move-Item -LiteralPath $logTemp -Destination $LogFile -Force

        # 4. Verify both.
        $finalState = Read-WorkflowState -Path $StateFile
        Assert-WorkflowState -State $finalState

        $finalLog = Get-Content -LiteralPath $LogFile -Raw -Encoding UTF8
        if ($null -eq $finalLog -or -not $finalLog.Contains($LogEntry.Trim())) {
            throw "Execution-log verification failed after commit."
        }
    }
    catch {
        $commitMessage = $_.Exception.Message
        $rollbackErrors = @()

        try {
            if (Test-Path -LiteralPath $stateBackup -PathType Leaf) {
                Copy-Item -LiteralPath $stateBackup -Destination $StateFile -Force
            }
        }
        catch {
            $rollbackErrors += "state rollback failed: $($_.Exception.Message)"
        }

        try {
            if ($logExisted) {
                if (Test-Path -LiteralPath $logBackup -PathType Leaf) {
                    Copy-Item -LiteralPath $logBackup -Destination $LogFile -Force
                }
            }
            elseif (Test-Path -LiteralPath $LogFile -PathType Leaf) {
                Remove-Item -LiteralPath $LogFile -Force
            }
        }
        catch {
            $rollbackErrors += "log rollback failed: $($_.Exception.Message)"
        }

        if ($rollbackErrors.Count -gt 0) {
            throw "Transition commit failed: $commitMessage. CRITICAL rollback failure: $($rollbackErrors -join '; ')"
        }

        throw "Transition commit failed and was rolled back: $commitMessage"
    }
    finally {
        foreach ($artifact in @($stateTemp, $logTemp, $stateBackup, $logBackup)) {
            if (Test-Path -LiteralPath $artifact) {
                Remove-Item -LiteralPath $artifact -Force -ErrorAction SilentlyContinue
            }
        }
    }
}

# ---------------------------------------------------------------------------
# Lock, read, validate, transition, commit.
# ---------------------------------------------------------------------------

$lockStream = $null
$lockAcquired = $false

try {
    try {
        $lockStream = New-Object System.IO.FileStream($lockPath, "CreateNew", "Write", "None")
        $lockAcquired = $true
    }
    catch {
        $holder = "unknown"
        try {
            $holder = Get-Content -LiteralPath $lockPath -Raw -ErrorAction Stop
        }
        catch {
            $holder = "unreadable"
        }

        throw "Another workflow transition may be running, or a stale lock exists. Lock file: $lockPath. Holder: $holder. Do not delete it automatically; ask the human."
    }

    $lockEncoding = New-Object System.Text.UTF8Encoding($false)
    $lockBytes = $lockEncoding.GetBytes("PID=$PID; Started=$((Get-Date).ToString('o')); Action=$Action")
    $lockStream.Write($lockBytes, 0, $lockBytes.Length)
    $lockStream.Flush()

    $state = Read-WorkflowState -Path $statePath
    Assert-WorkflowState -State $state

    $beforeState = [string]$state.state

    if ($null -eq $state.currentTask) {
        $beforeTask = "N/A"
        $beforeStatus = "N/A"
    }
    else {
        $beforeTask = [string]$state.currentTask
        $beforeStatus = Get-TaskStatus -State $state -Id $beforeTask
    }

    $effectiveTask = $TaskId

    switch ($Action) {

        # -------------------------------------------------------------------
        # Entering BUILD
        # -------------------------------------------------------------------

        "StartBuild" {
            # Moves a freshly initialized or reconciled feature into BUILD.
            # The Orchestrator validates approval before calling this.
            Assert-State -State $state -Allowed @("AWAITING_APPROVAL") -Context "StartBuild"

            if ($null -ne $state.currentTask) {
                throw "StartBuild requires currentTask = null."
            }

            $state.state = "BUILD"
            $state.currentTask = $null
            Clear-Outcomes -State $state
            $effectiveTask = "N/A"
        }

        "Begin" {
            Assert-TaskId -Id $TaskId
            Assert-Status -Actual (Get-TaskStatus -State $state -Id $TaskId) -Allowed @("TODO") -Context "Begin"
            Assert-State -State $state -Allowed @("BUILD") -Context "Begin"

            if ($state.state -eq "BUILD" -and $null -ne $state.currentTask -and $state.currentTask -ne $TaskId) {
                $currentStatus = Get-TaskStatus -State $state -Id ([string]$state.currentTask)
                if ($currentStatus -ne "TODO" -and $currentStatus -ne "REVIEWED") {
                    throw "Begin cannot start '$TaskId' while currentTask '$($state.currentTask)' is '$currentStatus'."
                }
            }

            Set-TaskStatus -State $state -Id $TaskId -Status "IN_PROGRESS"
            $state.state = "BUILD"
            $state.currentTask = $TaskId
            Clear-Outcomes -State $state
        }

        # -------------------------------------------------------------------
        # Developer
        # -------------------------------------------------------------------

        "ResumeDeveloper" {
            Assert-TaskId -Id $TaskId
            Assert-State -State $state -Allowed @("BUILD") -Context "ResumeDeveloper"
            Assert-Status -Actual (Get-TaskStatus -State $state -Id $TaskId) -Allowed @("TEST_FAILED", "CHANGES_REQUESTED", "IN_PROGRESS") -Context "ResumeDeveloper"

            if ($null -ne $state.currentTask) {
                Assert-CurrentTask -State $state -Id $TaskId -Context "ResumeDeveloper"
            }

            Set-TaskStatus -State $state -Id $TaskId -Status "IN_PROGRESS"
            $state.state = "BUILD"
            $state.currentTask = $TaskId
            Clear-Outcomes -State $state
        }

        "DeveloperImplemented" {
            Assert-TaskId -Id $TaskId
            Assert-State -State $state -Allowed @("BUILD") -Context "DeveloperImplemented"
            Assert-Status -Actual (Get-TaskStatus -State $state -Id $TaskId) -Allowed @("IN_PROGRESS") -Context "DeveloperImplemented"
            Assert-CurrentTask -State $state -Id $TaskId -Context "DeveloperImplemented"

            Set-TaskStatus -State $state -Id $TaskId -Status "IMPLEMENTED"
            $state.state = "TEST"
            Clear-Outcomes -State $state
        }

        "InvalidHandoff" {
            # Tester returned INVALID_HANDOFF: the task should never have
            # entered IMPLEMENTED. Return it to the Developer.
            Assert-TaskId -Id $TaskId
            Assert-RealEvidence -Context "InvalidHandoff"
            Assert-State -State $state -Allowed @("TEST") -Context "InvalidHandoff"
            Assert-Status -Actual (Get-TaskStatus -State $state -Id $TaskId) -Allowed @("IMPLEMENTED") -Context "InvalidHandoff"
            Assert-CurrentTask -State $state -Id $TaskId -Context "InvalidHandoff"

            Set-TaskStatus -State $state -Id $TaskId -Status "IN_PROGRESS"
            $state.state = "BUILD"
            Clear-Outcomes -State $state
        }

        # -------------------------------------------------------------------
        # Tester
        # -------------------------------------------------------------------

        "TestPass" {
            Assert-TaskId -Id $TaskId
            Assert-State -State $state -Allowed @("TEST") -Context "TestPass"
            Assert-Status -Actual (Get-TaskStatus -State $state -Id $TaskId) -Allowed @("IMPLEMENTED") -Context "TestPass"
            Assert-CurrentTask -State $state -Id $TaskId -Context "TestPass"

            Set-TaskStatus -State $state -Id $TaskId -Status "TEST_PASSED"
            $state.state = "REVIEW"
            Clear-Outcomes -State $state
            $state.testerResult = "PASS"
        }

        "TestFail" {
            # Allowed from TEST_BLOCKED too: a real defect can be found
            # while part of the verification is blocked.
            Assert-TaskId -Id $TaskId
            Assert-State -State $state -Allowed @("TEST") -Context "TestFail"
            Assert-Status -Actual (Get-TaskStatus -State $state -Id $TaskId) -Allowed @("IMPLEMENTED", "TEST_BLOCKED") -Context "TestFail"
            Assert-CurrentTask -State $state -Id $TaskId -Context "TestFail"

            Set-TaskStatus -State $state -Id $TaskId -Status "TEST_FAILED"
            $state.state = "BUILD"
            Clear-Outcomes -State $state
            $state.testerResult = "FAIL"
        }

        "TestBlocked" {
            Assert-TaskId -Id $TaskId

            if (Test-Blank $BlockedReason) {
                throw "TestBlocked requires -BlockedReason."
            }

            Assert-State -State $state -Allowed @("TEST") -Context "TestBlocked"
            Assert-Status -Actual (Get-TaskStatus -State $state -Id $TaskId) -Allowed @("IMPLEMENTED") -Context "TestBlocked"
            Assert-CurrentTask -State $state -Id $TaskId -Context "TestBlocked"

            Set-TaskStatus -State $state -Id $TaskId -Status "TEST_BLOCKED"
            $state.state = "TEST"
            Clear-Outcomes -State $state
            $state.blockedReason = $BlockedReason
        }

        "ResumeTest" {
            Assert-TaskId -Id $TaskId
            Assert-State -State $state -Allowed @("TEST") -Context "ResumeTest"
            Assert-Status -Actual (Get-TaskStatus -State $state -Id $TaskId) -Allowed @("TEST_BLOCKED") -Context "ResumeTest"
            Assert-CurrentTask -State $state -Id $TaskId -Context "ResumeTest"

            Set-TaskStatus -State $state -Id $TaskId -Status "IMPLEMENTED"
            $state.state = "TEST"
            Clear-Outcomes -State $state
        }

        # -------------------------------------------------------------------
        # Reviewer
        # -------------------------------------------------------------------

        "ReviewChanges" {
            Assert-TaskId -Id $TaskId
            Assert-State -State $state -Allowed @("REVIEW") -Context "ReviewChanges"
            Assert-Status -Actual (Get-TaskStatus -State $state -Id $TaskId) -Allowed @("TEST_PASSED") -Context "ReviewChanges"
            Assert-CurrentTask -State $state -Id $TaskId -Context "ReviewChanges"

            Set-TaskStatus -State $state -Id $TaskId -Status "CHANGES_REQUESTED"
            $state.state = "BUILD"
            Clear-Outcomes -State $state
            # Reviewer outcome "REQUEST CHANGES" -> schema value REQUEST_CHANGES
            $state.reviewerDecision = "REQUEST_CHANGES"
        }

        "ReviewApprove" {
            Assert-TaskId -Id $TaskId
            Assert-State -State $state -Allowed @("REVIEW") -Context "ReviewApprove"
            Assert-Status -Actual (Get-TaskStatus -State $state -Id $TaskId) -Allowed @("TEST_PASSED") -Context "ReviewApprove"
            Assert-CurrentTask -State $state -Id $TaskId -Context "ReviewApprove"

            if (-not (Test-Blank $NextTask)) {
                Assert-TaskId -Id $NextTask
                Assert-Status -Actual (Get-TaskStatus -State $state -Id $NextTask) -Allowed @("TODO") -Context "ReviewApprove NextTask"
            }

            Set-TaskStatus -State $state -Id $TaskId -Status "REVIEWED"
            $state.state = "BUILD"
            Clear-Outcomes -State $state
            $state.reviewerDecision = "APPROVE"

            if (Test-Blank $NextTask) {
                # Final task approved. Never implies merge readiness.
                $state.currentTask = $null
            }
            else {
                $state.currentTask = $NextTask
            }
        }

        # -------------------------------------------------------------------
        # Release and completion
        # -------------------------------------------------------------------

        "EnterAwaitingMerge" {
            Assert-Authorization -Expected "RELEASE_GATES_VERIFIED" -Context "EnterAwaitingMerge"
            Assert-RealEvidence -Context "EnterAwaitingMerge"
            Assert-State -State $state -Allowed @("BUILD") -Context "EnterAwaitingMerge"
            Assert-AllReviewed -State $state -Context "EnterAwaitingMerge"

            if ($null -ne $state.currentTask) {
                throw "EnterAwaitingMerge requires currentTask = null."
            }

            $state.state = "AWAITING_MERGE"
            $state.currentTask = $null
            Clear-Outcomes -State $state
            $effectiveTask = "N/A"
        }

        "Complete" {
            Assert-Authorization -Expected "HUMAN_MERGE_VERIFIED" -Context "Complete"
            Assert-RealEvidence -Context "Complete"
            Assert-State -State $state -Allowed @("AWAITING_MERGE") -Context "Complete"
            Assert-AllReviewed -State $state -Context "Complete"

            if ($null -ne $state.currentTask) {
                throw "Complete requires currentTask = null."
            }

            $state.state = "COMPLETE"
            $state.currentTask = $null
            Clear-Outcomes -State $state
            $effectiveTask = "N/A"
        }

        # -------------------------------------------------------------------
        # Blocking and recovery
        # -------------------------------------------------------------------

        "Block" {
            if (Test-Blank $BlockedReason) {
                throw "Block requires -BlockedReason."
            }

            if ($state.state -eq "COMPLETE") {
                throw "Block is not allowed on a COMPLETE feature. Start a new workflow context."
            }

            if (-not (Test-Blank $TaskId)) {
                Assert-TaskId -Id $TaskId
                Get-TaskStatus -State $state -Id $TaskId | Out-Null

                if ($null -ne $state.currentTask -and $state.currentTask -ne $TaskId) {
                    throw "Block TaskId '$TaskId' would replace currentTask '$($state.currentTask)'. Block the current task, or omit -TaskId."
                }

                $state.currentTask = $TaskId
                $effectiveTask = $TaskId
            }
            elseif ($null -ne $state.currentTask) {
                $effectiveTask = [string]$state.currentTask
            }
            else {
                $effectiveTask = "N/A"
            }

            # Task status, testerResult and reviewerDecision are preserved,
            # so Unblock can restore the exact stage.
            $state.state = "BLOCKED"
            $state.blockedReason = $BlockedReason
        }

        "Unblock" {
            # Exits BLOCKED and restores the stage that matches the current
            # task status. Never changes any task status.
            Assert-Authorization -Expected "BLOCKER_RESOLVED" -Context "Unblock"
            Assert-RealEvidence -Context "Unblock"
            Assert-State -State $state -Allowed @("BLOCKED") -Context "Unblock"

            if ($null -eq $state.currentTask) {
                $state.state = "BUILD"
                Clear-Outcomes -State $state
                $effectiveTask = "N/A"
            }
            else {
                $currentId = [string]$state.currentTask
                $status = Get-TaskStatus -State $state -Id $currentId
                $effectiveTask = $currentId

                switch ($status) {
                    "TODO" {
                        $state.state = "BUILD"
                        $state.currentTask = $null
                        Clear-Outcomes -State $state
                    }
                    "IN_PROGRESS" {
                        $state.state = "BUILD"
                        Clear-Outcomes -State $state
                    }
                    "TEST_FAILED" {
                        $state.state = "BUILD"
                        $state.blockedReason = $null
                    }
                    "CHANGES_REQUESTED" {
                        $state.state = "BUILD"
                        $state.blockedReason = $null
                    }
                    "IMPLEMENTED" {
                        $state.state = "TEST"
                        Clear-Outcomes -State $state
                    }
                    "TEST_BLOCKED" {
                        $state.state = "TEST"
                        Clear-Outcomes -State $state
                    }
                    "TEST_PASSED" {
                        $state.state = "REVIEW"
                        $state.reviewerDecision = $null
                        $state.blockedReason = $null
                        $state.testerResult = "PASS"
                    }
                    "REVIEWED" {
                        $state.state = "BUILD"
                        $state.currentTask = $null
                        Clear-Outcomes -State $state
                    }
                    default {
                        throw "Unblock cannot restore a stage for task status '$status'."
                    }
                }
            }
        }
    }

    # Validate proposed state before any write.
    Assert-WorkflowState -State $state

    $afterState = [string]$state.state

    if (-not (Test-Blank $effectiveTask)) {
        $logTask = $effectiveTask
    }
    elseif ($null -ne $state.currentTask) {
        $logTask = [string]$state.currentTask
    }
    else {
        $logTask = $beforeTask
    }

    if ($logTask -eq "N/A" -or $null -eq $state.tasks.PSObject.Properties[$logTask]) {
        $afterStatus = "N/A"
    }
    else {
        $afterStatus = Get-TaskStatus -State $state -Id $logTask
    }

    $logEntry = New-TransitionLogEntry `
        -Task $logTask `
        -TransitionAction $Action `
        -FromState $beforeState `
        -ToState $afterState `
        -FromStatus $beforeStatus `
        -ToStatus $afterStatus `
        -EvidenceText $Evidence

    Commit-StateAndLogTransaction `
        -State $state `
        -StateFile $statePath `
        -LogFile $logPath `
        -LogEntry $logEntry

    $finalState = Read-WorkflowState -Path $statePath

    Write-Host "TRANSITION_OK"
    Write-Host "Action: $Action"
    Write-Host "Feature: $($finalState.feature)"
    Write-Host "State: $beforeState -> $($finalState.state)"
    Write-Host "Task: $logTask"
    Write-Host "Task status: $beforeStatus -> $afterStatus"

    if ($null -eq $finalState.currentTask) {
        Write-Host "Current task: null"
    }
    else {
        Write-Host "Current task: $($finalState.currentTask)"
    }

    if ($null -ne $finalState.testerResult) {
        Write-Host "Tester result: $($finalState.testerResult)"
    }

    if ($null -ne $finalState.reviewerDecision) {
        Write-Host "Reviewer decision: $($finalState.reviewerDecision)"
    }

    if ($null -ne $finalState.blockedReason) {
        Write-Host "Blocked reason: $($finalState.blockedReason)"
    }
}
finally {
    if ($null -ne $lockStream) {
        $lockStream.Dispose()
    }

    if ($lockAcquired -and (Test-Path -LiteralPath $lockPath)) {
        Remove-Item -LiteralPath $lockPath -Force -ErrorAction SilentlyContinue
    }
}