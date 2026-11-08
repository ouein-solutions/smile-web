param(
    [Parameter(Mandatory = $true)][string]$FeaturePath,
    [string]$ApprovedBy = (git config user.name),
    [ValidateSet("manual", "chat")][string]$Method = "manual",
    [string]$ExpectedSpecHash,
    [string]$ExpectedPlanHash,
    [string]$ExpectedTasksHash
)
$ErrorActionPreference = "Stop"

# --- Validate inputs before reading or writing anything ---------------------

if ([string]::IsNullOrWhiteSpace($ApprovedBy)) {
    throw "Cannot approve: approver label is empty. Provide ApprovedBy or configure your Git user name."
}
if ($ApprovedBy -match '[\r\n]') {
    throw "Cannot approve: approver label must be a single line."
}
if (-not (Test-Path -LiteralPath $FeaturePath -PathType Container)) {
    throw "Cannot approve: feature folder not found: $FeaturePath"
}

$files = @("spec.md", "plan.md", "tasks.md")
$expected = [ordered]@{
    "spec.md"  = $ExpectedSpecHash
    "plan.md"  = $ExpectedPlanHash
    "tasks.md" = $ExpectedTasksHash
}
$parameterNames = @{
    "spec.md"  = "ExpectedSpecHash"
    "plan.md"  = "ExpectedPlanHash"
    "tasks.md" = "ExpectedTasksHash"
}

foreach ($file in $files) {
    $value = $expected[$file]
    $provided = -not [string]::IsNullOrWhiteSpace($value)

    if ($Method -eq "chat" -and -not $provided) {
        throw "Cannot approve: chat approval requires -$($parameterNames[$file]) (the hash shown to the human)."
    }
    if ($provided -and $value -notmatch '^[0-9A-Fa-f]{64}$') {
        throw "Cannot approve: -$($parameterNames[$file]) must be exactly 64 hexadecimal characters."
    }
}

# --- Calculate current hashes ------------------------------------------------

$hash = @{}
foreach ($file in $files) {
    $path = Join-Path $FeaturePath $file
    if (-not (Test-Path -LiteralPath $path -PathType Leaf)) {
        throw "Cannot approve: missing $file"
    }
    $hash[$file] = (Get-FileHash -LiteralPath $path -Algorithm SHA256).Hash
}

# --- Reject any file that changed after it was shown for review -------------

foreach ($file in $files) {
    $value = $expected[$file]
    if (-not [string]::IsNullOrWhiteSpace($value) -and $value -ne $hash[$file]) {
        throw "Cannot approve: $file changed after it was shown for review."
    }
}

# --- Write the manifest only after every check has passed -------------------

$manifest = @"
Approval-Version: 1
Approved-By: $ApprovedBy
Approved-Date: $((Get-Date).ToString("yyyy-MM-ddTHH:mm:ssK"))
Approval-Method: $Method
Feature-Path: $FeaturePath
spec.md-SHA256: $($hash['spec.md'])
plan.md-SHA256: $($hash['plan.md'])
tasks.md-SHA256: $($hash['tasks.md'])
"@

$target = Join-Path $FeaturePath "APPROVED"
$temp = Join-Path $FeaturePath ("APPROVED.tmp." + [guid]::NewGuid().ToString("N"))

try {
    Set-Content -LiteralPath $temp -Value $manifest -Encoding UTF8
    Move-Item -LiteralPath $temp -Destination $target -Force
}
finally {
    if (Test-Path -LiteralPath $temp) { Remove-Item -LiteralPath $temp -Force }
}

Write-Host "APPROVED by $ApprovedBy via $Method"
foreach ($file in $files) { Write-Host "  $file  $($hash[$file])" }