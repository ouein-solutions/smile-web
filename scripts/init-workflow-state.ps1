[CmdletBinding()]
param(
    [Parameter(Mandatory = $true)]
    [string]$FeaturePath
)

$ErrorActionPreference = "Stop"
Set-StrictMode -Version Latest

# ---------------------------------------------------------------------------
# Paths
# ---------------------------------------------------------------------------

$repoRoot = Split-Path -Parent $PSScriptRoot

if (Split-Path -Path $FeaturePath -IsAbsolute) {
    $candidateFeaturePath = $FeaturePath
}
else {
    $candidateFeaturePath = Join-Path $repoRoot $FeaturePath
}

$resolvedFeaturePath =
    $ExecutionContext.SessionState.Path.GetUnresolvedProviderPathFromPSPath(
        $candidateFeaturePath
    )

$tasksPath = Join-Path $resolvedFeaturePath "tasks.md"
$statePath = Join-Path $resolvedFeaturePath "workflow-state.json"
$schemaPath = Join-Path `
    $repoRoot `
    ".ai\workflow\workflow-state.schema.json"

if (-not (Test-Path -LiteralPath $resolvedFeaturePath -PathType Container)) {
    throw "Cannot initialize workflow state: feature folder does not exist: $resolvedFeaturePath"
}

if (-not (Test-Path -LiteralPath $tasksPath -PathType Leaf)) {
    throw "Cannot initialize workflow state: missing $tasksPath"
}

if (-not (Test-Path -LiteralPath $schemaPath -PathType Leaf)) {
    throw "Cannot initialize workflow state: missing schema $schemaPath"
}

if (Test-Path -LiteralPath $statePath) {
    throw "Cannot initialize workflow state: $statePath already exists"
}

# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

function Write-Utf8NoBom {
    param(
        [Parameter(Mandatory = $true)]
        [string]$Path,

        [Parameter(Mandatory = $true)]
        [AllowEmptyString()]
        [string]$Content
    )

    $encoding = New-Object System.Text.UTF8Encoding($false)

    $writer = New-Object System.IO.StreamWriter(
        $Path,
        $false,
        $encoding
    )

    try {
        $writer.Write($Content)
    }
    finally {
        $writer.Dispose()
    }
}

function Read-JsonFile {
    param(
        [Parameter(Mandatory = $true)]
        [string]$Path,

        [Parameter(Mandatory = $true)]
        [string]$Description
    )

    try {
        return Get-Content `
            -LiteralPath $Path `
            -Raw `
            -Encoding UTF8 |
            ConvertFrom-Json
    }
    catch {
        throw "Cannot initialize workflow state: invalid $Description JSON at '$Path': $($_.Exception.Message)"
    }
}

function Assert-InitializerState {
    param(
        [Parameter(Mandatory = $true)]
        [object]$State,

        [Parameter(Mandatory = $true)]
        [string[]]$ExpectedTaskIds
    )

    $requiredFields = @(
        "version",
        "feature",
        "state",
        "currentTask",
        "tasks",
        "testerResult",
        "reviewerDecision",
        "blockedReason"
    )

    $actualFields = @($State.PSObject.Properties.Name)

    foreach ($field in $requiredFields) {
        if ($actualFields -notcontains $field) {
            throw "Cannot initialize workflow state: generated state is missing '$field'."
        }
    }

    if ($actualFields.Count -ne $requiredFields.Count) {
        $unexpectedFields = @(
            $actualFields |
                Where-Object { $requiredFields -notcontains $_ }
        )

        throw "Cannot initialize workflow state: generated state contains unexpected fields: $($unexpectedFields -join ', ')."
    }

    if ([int]$State.version -ne 1) {
        throw "Cannot initialize workflow state: generated version must be 1."
    }

    if ([string]::IsNullOrWhiteSpace([string]$State.feature)) {
        throw "Cannot initialize workflow state: generated feature name is empty."
    }

    if ($State.state -ne "AWAITING_APPROVAL") {
        throw "Cannot initialize workflow state: initializer must create AWAITING_APPROVAL state."
    }

    if ($null -ne $State.currentTask) {
        throw "Cannot initialize workflow state: initializer must create currentTask = null."
    }

    if ($null -ne $State.testerResult) {
        throw "Cannot initialize workflow state: initializer must create testerResult = null."
    }

    if ($null -ne $State.reviewerDecision) {
        throw "Cannot initialize workflow state: initializer must create reviewerDecision = null."
    }

    if ($null -ne $State.blockedReason) {
        throw "Cannot initialize workflow state: initializer must create blockedReason = null."
    }

    $actualTaskIds = @($State.tasks.PSObject.Properties.Name)

    if ($actualTaskIds.Count -ne $ExpectedTaskIds.Count) {
        throw "Cannot initialize workflow state: generated task count does not match tasks.md."
    }

    for ($index = 0; $index -lt $ExpectedTaskIds.Count; $index++) {
        if ($actualTaskIds[$index] -ne $ExpectedTaskIds[$index]) {
            throw "Cannot initialize workflow state: generated task order does not match tasks.md. Expected '$($ExpectedTaskIds[$index])' at position $($index + 1), found '$($actualTaskIds[$index])'."
        }
    }

    foreach ($taskProperty in $State.tasks.PSObject.Properties) {
        if ($taskProperty.Name -notmatch '^T[0-9]{3}$') {
            throw "Cannot initialize workflow state: generated invalid task ID '$($taskProperty.Name)'."
        }

        $taskFields = @($taskProperty.Value.PSObject.Properties.Name)

        if ($taskFields.Count -ne 1 -or $taskFields[0] -ne "status") {
            throw "Cannot initialize workflow state: task '$($taskProperty.Name)' must contain only status."
        }

        if ($taskProperty.Value.status -ne "TODO") {
            throw "Cannot initialize workflow state: task '$($taskProperty.Name)' must initialize as TODO."
        }
    }
}

function Get-NpxCommand {
    $npxCommand = Get-Command "npx.cmd" -ErrorAction SilentlyContinue

    if ($null -eq $npxCommand) {
        $npxCommand = Get-Command "npx" -ErrorAction SilentlyContinue
    }

    if ($null -eq $npxCommand) {
        throw "Cannot initialize workflow state: npx is required to validate workflow-state.json against the Draft 2020-12 schema."
    }

    return $npxCommand.Source
}

function Invoke-WorkflowStateSchemaValidation {
    param(
        [Parameter(Mandatory = $true)]
        [string]$SchemaFile,

        [Parameter(Mandatory = $true)]
        [string]$DataFile
    )

    $npxExecutable = Get-NpxCommand

    $validationOutput = @(
        & $npxExecutable `
            --yes `
            "ajv-cli@5.0.0" `
            validate `
            "--spec=draft2020" `
            "-s" `
            $SchemaFile `
            "-d" `
            $DataFile `
            2>&1
    )

    $exitCode = $LASTEXITCODE

if ($exitCode -ne 0) {
        $outputText = $validationOutput -join [System.Environment]::NewLine

        throw "Cannot initialize workflow state: schema validation failed for '$DataFile' with exit code $exitCode.$([System.Environment]::NewLine)$outputText"
    }

    return $validationOutput
}

# ---------------------------------------------------------------------------
# Parse tasks.md
#
# Supported task declarations:
#
#   ### T001 - Task title
#   ## T001 - Task title
#   - [ ] T001 Task title
#   - [x] T001 Task title
#   Task ID: T001
#
# A task-like declaration using one of these prefixes but an invalid ID is
# rejected instead of being silently ignored.
# ---------------------------------------------------------------------------

$content = Get-Content `
    -LiteralPath $tasksPath `
    -Raw `
    -Encoding UTF8

$lines = $content -split "\r?\n"

$taskIds = New-Object System.Collections.Generic.List[string]
$taskLocations = @{}

for ($index = 0; $index -lt $lines.Count; $index++) {
    $line = $lines[$index]
    $lineNumber = $index + 1

    $id = $null
    $recognizedTaskDeclaration = $false
    $taskLikeDeclaration = $false

    # Markdown heading:
    # ## T001 ...
    # ### T001 ...
    if ($line -match '^\s*#{2,3}\s+(T[0-9]{3})\b') {
        $id = $Matches[1]
        $recognizedTaskDeclaration = $true
        $taskLikeDeclaration = $true
    }
    elseif ($line -match '^\s*#{2,3}\s+T[0-9]') {
        $taskLikeDeclaration = $true
    }

    # Markdown task checkbox:
    # - [ ] T001 ...
    # - [x] T001 ...
    elseif ($line -match '^\s*-\s*\[[ xX]\]\s+(T[0-9]{3})\b') {
        $id = $Matches[1]
        $recognizedTaskDeclaration = $true
        $taskLikeDeclaration = $true
    }
    elseif ($line -match '^\s*-\s*\[[ xX]\]\s+T[0-9]') {
        $taskLikeDeclaration = $true
    }

    # Explicit Task ID:
    # Task ID: T001
    elseif ($line -match '^\s*Task\s+ID\s*:\s*(T[0-9]{3})\b') {
        $id = $Matches[1]
        $recognizedTaskDeclaration = $true
        $taskLikeDeclaration = $true
    }
    elseif ($line -match '^\s*Task\s+ID\s*:') {
        $taskLikeDeclaration = $true
    }

    if ($taskLikeDeclaration -and -not $recognizedTaskDeclaration) {
        throw "Cannot initialize workflow state: malformed task declaration at tasks.md line ${lineNumber}: $line"
    }

    if (-not $recognizedTaskDeclaration) {
        continue
    }

    if ($id -notmatch '^T[0-9]{3}$') {
        throw "Cannot initialize workflow state: invalid task ID '$id' at tasks.md line $lineNumber."
    }

    if ($taskLocations.ContainsKey($id)) {
        $firstLine = $taskLocations[$id]

        throw "Cannot initialize workflow state: duplicate task ID '$id' at tasks.md line $lineNumber; first declared at line $firstLine."
    }

    $taskLocations[$id] = $lineNumber
    $taskIds.Add($id)
}

if ($taskIds.Count -eq 0) {
    throw "Cannot initialize workflow state: no task IDs found in tasks.md"
}

# ---------------------------------------------------------------------------
# Create deterministic ordered initial state.
# ---------------------------------------------------------------------------

$tasks = [ordered]@{}

foreach ($taskId in $taskIds) {
    $tasks[$taskId] = [ordered]@{
        status = "TODO"
    }
}

$featureName = Split-Path $resolvedFeaturePath -Leaf

if ([System.String]::IsNullOrWhiteSpace($featureName)) {
    throw "Cannot initialize workflow state: feature name is empty."
}

$state = [ordered]@{
    version          = 1
    feature          = $featureName
    state            = "AWAITING_APPROVAL"
    currentTask      = $null
    tasks            = $tasks
    testerResult     = $null
    reviewerDecision = $null
    blockedReason    = $null
}

$stateObject = $state |
    ConvertTo-Json -Depth 20 |
    ConvertFrom-Json

Assert-InitializerState `
    -State $stateObject `
    -ExpectedTaskIds @($taskIds)

# ---------------------------------------------------------------------------
# Prepare, validate against the real JSON Schema, and publish atomically.
# ---------------------------------------------------------------------------

$transactionId = (New-Guid).ToString("N")

$tempPath = Join-Path `
    $resolvedFeaturePath `
    "workflow-state.$transactionId.tmp.json"

$published = $false

try {
    $json = $state | ConvertTo-Json -Depth 20

    Write-Utf8NoBom `
        -Path $tempPath `
        -Content ($json + [System.Environment]::NewLine)

    # Verify that the actual temporary JSON can be parsed.
    $preparedState = Read-JsonFile `
        -Path $tempPath `
        -Description "prepared workflow state"

    Assert-InitializerState `
        -State $preparedState `
        -ExpectedTaskIds @($taskIds)

    # Validate with the actual Draft 2020-12 JSON Schema.
    Invoke-WorkflowStateSchemaValidation `
        -SchemaFile $schemaPath `
        -DataFile $tempPath |
        Out-Null

    # Protect against a race after the initial existence check.
    if (Test-Path -LiteralPath $statePath) {
        throw "Cannot initialize workflow state: $statePath was created by another process."
    }

    Move-Item `
        -LiteralPath $tempPath `
        -Destination $statePath

    $published = $true

    # Re-read and verify the exact persisted file.
    $finalState = Read-JsonFile `
        -Path $statePath `
        -Description "persisted workflow state"

    Assert-InitializerState `
        -State $finalState `
        -ExpectedTaskIds @($taskIds)

    Invoke-WorkflowStateSchemaValidation `
        -SchemaFile $schemaPath `
        -DataFile $statePath |
        Out-Null
}
catch {
    $initializationError = $_

    if (
        $published -and
        (Test-Path -LiteralPath $statePath -PathType Leaf)
    ) {
        Remove-Item `
            -LiteralPath $statePath `
            -Force `
            -ErrorAction SilentlyContinue
    }

    throw $initializationError
}
finally {
    if (Test-Path -LiteralPath $tempPath) {
        Remove-Item `
            -LiteralPath $tempPath `
            -Force `
            -ErrorAction SilentlyContinue
    }
}

Write-Host "WORKFLOW_STATE_INITIALIZED"
Write-Host "Feature: $featureName"
Write-Host "State: AWAITING_APPROVAL"
Write-Host "Current task: null"
Write-Host "Tasks: $($taskIds -join ', ')"