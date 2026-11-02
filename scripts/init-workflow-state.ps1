param(
    [Parameter(Mandatory = $true)]
    [string]$FeaturePath
)

$tasksPath = Join-Path $FeaturePath "tasks.md"
$statePath = Join-Path $FeaturePath "workflow-state.json"

if (-not (Test-Path $tasksPath)) {
    throw "Cannot initialize workflow state: missing $tasksPath"
}

if (Test-Path $statePath) {
    throw "Cannot initialize workflow state: $statePath already exists"
}

$content = Get-Content $tasksPath -Raw -Encoding UTF8

$matches = [regex]::Matches(
    $content,
    '(?m)^###?\s+(T\d{3})\b|(?m)^Task ID:\s*(T\d{3})\b'
)

$taskIds = @()

foreach ($match in $matches) {
    $id = $match.Groups[1].Value

    if (-not $id) {
        $id = $match.Groups[2].Value
    }

    if ($id -and $taskIds -notcontains $id) {
        $taskIds += $id
    }
}

if ($taskIds.Count -eq 0) {
    throw "Cannot initialize workflow state: no task IDs found in tasks.md"
}

$tasks = [ordered]@{}

foreach ($taskId in $taskIds) {
    $tasks[$taskId] = [ordered]@{
        status = "TODO"
    }
}

$featureName = Split-Path $FeaturePath -Leaf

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

$state |
    ConvertTo-Json -Depth 10 |
    Set-Content $statePath -Encoding UTF8

Write-Host "WORKFLOW_STATE_INITIALIZED"
Write-Host "Feature: $featureName"
Write-Host "Tasks: $($taskIds -join ', ')"