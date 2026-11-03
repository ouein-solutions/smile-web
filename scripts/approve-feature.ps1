param(
    [Parameter(Mandatory = $true)]
    [string]$FeaturePath,

    [Parameter(Mandatory = $true)]
    [string]$ApprovedBy
)

$requiredFiles = @("spec.md", "plan.md", "tasks.md")

foreach ($file in $requiredFiles) {
    $path = Join-Path $FeaturePath $file

    if (-not (Test-Path $path)) {
        throw "Cannot approve: missing $path"
    }
}

$specHash = (Get-FileHash "$FeaturePath\spec.md" -Algorithm SHA256).Hash
$planHash = (Get-FileHash "$FeaturePath\plan.md" -Algorithm SHA256).Hash
$tasksHash = (Get-FileHash "$FeaturePath\tasks.md" -Algorithm SHA256).Hash
$approvedDate = (Get-Date).ToString("yyyy-MM-ddTHH:mm:ssK")

$content = @"
Approval-Version: 1
Approved-By: $ApprovedBy
Approved-Date: $approvedDate
Feature-Path: $FeaturePath
spec.md-SHA256: $specHash
plan.md-SHA256: $planHash
tasks.md-SHA256: $tasksHash
"@

$content | Set-Content "$FeaturePath\APPROVED" -Encoding UTF8

Write-Host "Approved exact artifact versions:"
Write-Host "  spec.md  $specHash"
Write-Host "  plan.md  $planHash"
Write-Host "  tasks.md $tasksHash"