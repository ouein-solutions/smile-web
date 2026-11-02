param(
    [Parameter(Mandatory = $true)]
    [string]$FeaturePath
)

$approvalPath = Join-Path $FeaturePath "APPROVED"

if (-not (Test-Path $approvalPath)) {
    Write-Error "APPROVAL_MISSING: $approvalPath does not exist."
    exit 1
}

$approval = @{}

Get-Content $approvalPath -Encoding UTF8 | ForEach-Object {
    if ($_ -match '^([^:]+):\s*(.+)$') {
        $approval[$matches[1].Trim()] = $matches[2].Trim()
    }
}

$requiredFields = @(
    "Approval-Version",
    "Approved-By",
    "Approved-Date",
    "Feature-Path",
    "spec.md-SHA256",
    "plan.md-SHA256",
    "tasks.md-SHA256"
)

foreach ($field in $requiredFields) {
    if (-not $approval.ContainsKey($field)) {
        Write-Error "APPROVAL_INVALID: Missing field '$field'."
        exit 1
    }
}

$normalizedRequestedPath = [System.IO.Path]::GetFullPath(
    (Join-Path (Get-Location) $FeaturePath)
).TrimEnd('\', '/')

$normalizedApprovedPath = [System.IO.Path]::GetFullPath(
    (Join-Path (Get-Location) $approval["Feature-Path"])
).TrimEnd('\', '/')

if ($normalizedApprovedPath -ne $normalizedRequestedPath) {
    Write-Error "APPROVAL_INVALID: Feature path does not match."
    Write-Error "Approved: $normalizedApprovedPath"
    Write-Error "Requested: $normalizedRequestedPath"
    exit 1
}

$files = @("spec.md", "plan.md", "tasks.md")

foreach ($file in $files) {

    $path = Join-Path $FeaturePath $file

    if (-not (Test-Path $path)) {
        Write-Error "APPROVAL_INVALID: Missing approved artifact '$file'."
        exit 1
    }

    $currentHash = (Get-FileHash $path -Algorithm SHA256).Hash
    $approvedHash = $approval["$file-SHA256"]

    if ($currentHash -ne $approvedHash) {
        Write-Error "APPROVAL_STALE: $file changed after human approval."
        exit 1
    }
}

Write-Host "APPROVAL_VALID"
Write-Host "Approved By: $($approval['Approved-By'])"
Write-Host "Approved Date: $($approval['Approved-Date'])"

exit 0