param(
    [Parameter(Mandatory = $true)][string]$FeaturePath,
    [string]$ApprovedBy = (git config user.name),
    [string]$Method = "manual",
    [string]$ExpectedSpecHash,
    [string]$ExpectedPlanHash,
    [string]$ExpectedTasksHash
)
$ErrorActionPreference = "Stop"

if (-not $ApprovedBy) { throw "Cannot approve: approver name is empty. Set git config user.name." }

$files = @("spec.md", "plan.md", "tasks.md")
$hash = @{}
foreach ($file in $files) {
    $path = Join-Path $FeaturePath $file
    if (-not (Test-Path -LiteralPath $path)) { throw "Cannot approve: missing $file" }
    $hash[$file] = (Get-FileHash -LiteralPath $path -Algorithm SHA256).Hash
}

$expected = @{ "spec.md" = $ExpectedSpecHash; "plan.md" = $ExpectedPlanHash; "tasks.md" = $ExpectedTasksHash }
foreach ($file in $files) {
    if ($expected[$file] -and $expected[$file] -ne $hash[$file]) {
        throw "Cannot approve: $file changed after it was shown for review."
    }
}

@"
Approval-Version: 1
Approved-By: $ApprovedBy
Approved-Date: $((Get-Date).ToString("yyyy-MM-ddTHH:mm:ssK"))
Approval-Method: $Method
Feature-Path: $FeaturePath
spec.md-SHA256: $($hash['spec.md'])
plan.md-SHA256: $($hash['plan.md'])
tasks.md-SHA256: $($hash['tasks.md'])
"@ | Set-Content -LiteralPath (Join-Path $FeaturePath "APPROVED") -Encoding UTF8

Write-Host "APPROVED by $ApprovedBy via $Method"
foreach ($file in $files) { Write-Host "  $file  $($hash[$file])" }