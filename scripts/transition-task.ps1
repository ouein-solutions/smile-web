[CmdletBinding()]
param(
    [Parameter(Mandatory = $true)]
    [string]$FeaturePath,

    [Parameter(Mandatory = $true)]
    [ValidateSet(
        "Begin",
        "DeveloperImplemented",
        "TestPass",
        "TestFail",
        "TestBlocked",
        "ResumeTest",
        "ReviewApprove",
        "ReviewChanges",
        "EnterAwaitingMerge",
        "Complete",
        "ResumeDeveloper",
        "Block"
    )]
    [string]$Action,

    [string]$TaskId,
    [string]$NextTask,
    [string]$BlockedReason,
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

        $existingLog = ""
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
        throw "Another workflow transition may be running, or a stale lock exists. Lock file: $lockPath"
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

        "Begin" {
            Assert-TaskId -Id $TaskId
            Assert-Status -Actual (Get-TaskStatus -State $state -Id $TaskId) -Allowed @("TODO") -Context "Begin"

            if (@("BUILD", "AWAITING_APPROVAL") -notcontains $state.state) {
                throw "Begin requires BUILD or AWAITING_APPROVAL state; found '$($state.state)'."
            }

            Set-TaskStatus -State $state -Id $TaskId -Status "IN_PROGRESS"
            $state.state = "BUILD"
            $state.currentTask = $TaskId
            $state.testerResult = $null
            $state.reviewerDecision = $null
            $state.blockedReason = $null
        }

        "ResumeDeveloper" {
            Assert-TaskId -Id $TaskId
            Assert-Status -Actual (Get-TaskStatus -State $state -Id $TaskId) -Allowed @("TEST_FAILED", "CHANGES_REQUESTED", "IN_PROGRESS") -Context "ResumeDeveloper"

            Set-TaskStatus -State $state -Id $TaskId -Status "IN_PROGRESS"
            $state.state = "BUILD"
            $state.currentTask = $TaskId
            $state.testerResult = $null
            $state.reviewerDecision = $null
            $state.blockedReason = $null
        }

        "DeveloperImplemented" {
            Assert-TaskId -Id $TaskId
            Assert-Status -Actual (Get-TaskStatus -State $state -Id $TaskId) -Allowed @("IN_PROGRESS") -Context "DeveloperImplemented"
            Assert-CurrentTask -State $state -Id $TaskId -Context "DeveloperImplemented"

            Set-TaskStatus -State $state -Id $TaskId -Status "IMPLEMENTED"
            $state.state = "TEST"
            $state.testerResult = $null
            $state.reviewerDecision = $null
            $state.blockedReason = $null
        }

        "TestPass" {
            Assert-TaskId -Id $TaskId
            Assert-Status -Actual (Get-TaskStatus -State $state -Id $TaskId) -Allowed @("IMPLEMENTED") -Context "TestPass"
            Assert-CurrentTask -State $state -Id $TaskId -Context "TestPass"

            Set-TaskStatus -State $state -Id $TaskId -Status "TEST_PASSED"
            $state.state = "REVIEW"
            $state.testerResult = "PASS"
            $state.reviewerDecision = $null
            $state.blockedReason = $null
        }

        "TestFail" {
            Assert-TaskId -Id $TaskId
            Assert-Status -Actual (Get-TaskStatus -State $state -Id $TaskId) -Allowed @("IMPLEMENTED") -Context "TestFail"
            Assert-CurrentTask -State $state -Id $TaskId -Context "TestFail"

            Set-TaskStatus -State $state -Id $TaskId -Status "TEST_FAILED"
            $state.state = "BUILD"
            $state.testerResult = "FAIL"
            $state.reviewerDecision = $null
            $state.blockedReason = $null
        }

        "TestBlocked" {
            Assert-TaskId -Id $TaskId

            if (Test-Blank $BlockedReason) {
                throw "TestBlocked requires -BlockedReason."
            }

            Assert-Status -Actual (Get-TaskStatus -State $state -Id $TaskId) -Allowed @("IMPLEMENTED") -Context "TestBlocked"
            Assert-CurrentTask -State $state -Id $TaskId -Context "TestBlocked"

            Set-TaskStatus -State $state -Id $TaskId -Status "TEST_BLOCKED"
            $state.state = "TEST"
            $state.testerResult = $null
            $state.reviewerDecision = $null
            $state.blockedReason = $BlockedReason
        }

        "ResumeTest" {
            Assert-TaskId -Id $TaskId
            Assert-Status -Actual (Get-TaskStatus -State $state -Id $TaskId) -Allowed @("TEST_BLOCKED") -Context "ResumeTest"
            Assert-CurrentTask -State $state -Id $TaskId -Context "ResumeTest"

            Set-TaskStatus -State $state -Id $TaskId -Status "IMPLEMENTED"
            $state.state = "TEST"
            $state.testerResult = $null
            $state.reviewerDecision = $null
            $state.blockedReason = $null
        }

        "ReviewChanges" {
            Assert-TaskId -Id $TaskId
            Assert-Status -Actual (Get-TaskStatus -State $state -Id $TaskId) -Allowed @("TEST_PASSED") -Context "ReviewChanges"
            Assert-CurrentTask -State $state -Id $TaskId -Context "ReviewChanges"

            Set-TaskStatus -State $state -Id $TaskId -Status "CHANGES_REQUESTED"
            $state.state = "BUILD"
            $state.testerResult = $null
            # Reviewer outcome "REQUEST CHANGES" -> schema value REQUEST_CHANGES
            $state.reviewerDecision = "REQUEST_CHANGES"
            $state.blockedReason = $null
        }

        "ReviewApprove" {
            Assert-TaskId -Id $TaskId
            Assert-Status -Actual (Get-TaskStatus -State $state -Id $TaskId) -Allowed @("TEST_PASSED") -Context "ReviewApprove"
            Assert-CurrentTask -State $state -Id $TaskId -Context "ReviewApprove"

            if (-not (Test-Blank $NextTask)) {
                Assert-TaskId -Id $NextTask
                Assert-Status -Actual (Get-TaskStatus -State $state -Id $NextTask) -Allowed @("TODO") -Context "ReviewApprove NextTask"
            }

            Set-TaskStatus -State $state -Id $TaskId -Status "REVIEWED"
            $state.state = "BUILD"
            $state.testerResult = $null
            $state.reviewerDecision = "APPROVE"
            $state.blockedReason = $null

            if (Test-Blank $NextTask) {
                # Final task approved. Never implies merge readiness.
                $state.currentTask = $null
            }
            else {
                $state.currentTask = $NextTask
            }
        }

        "EnterAwaitingMerge" {
            if ($state.state -ne "BUILD") {
                throw "EnterAwaitingMerge requires BUILD state; found '$($state.state)'."
            }

            foreach ($taskProperty in $state.tasks.PSObject.Properties) {
                if ($taskProperty.Value.status -ne "REVIEWED") {
                    throw "EnterAwaitingMerge requires every task to be REVIEWED. Task '$($taskProperty.Name)' is '$($taskProperty.Value.status)'."
                }
            }

            if ($null -ne $state.currentTask) {
                throw "EnterAwaitingMerge requires currentTask = null."
            }

            $state.state = "AWAITING_MERGE"
            $state.testerResult = $null
            $state.reviewerDecision = $null
            $state.blockedReason = $null
            $effectiveTask = "N/A"
        }

        "Complete" {
            if ($state.state -ne "AWAITING_MERGE") {
                throw "Complete requires AWAITING_MERGE state; found '$($state.state)'."
            }

            $state.state = "COMPLETE"
            $state.testerResult = $null
            $state.reviewerDecision = $null
            $state.blockedReason = $null
            $effectiveTask = "N/A"
        }

        "Block" {
            if (Test-Blank $BlockedReason) {
                throw "Block requires -BlockedReason."
            }

            if (-not (Test-Blank $TaskId)) {
                Assert-TaskId -Id $TaskId
                Get-TaskStatus -State $state -Id $TaskId | Out-Null
                $state.currentTask = $TaskId
                $effectiveTask = $TaskId
            }
            elseif ($null -ne $state.currentTask) {
                $effectiveTask = [string]$state.currentTask
            }
            else {
                $effectiveTask = "N/A"
            }

            $state.state = "BLOCKED"
            $state.blockedReason = $BlockedReason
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