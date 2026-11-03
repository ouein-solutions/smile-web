param(
    [Parameter(Mandatory = $true)]
    [string]$FeaturePath
)

$ErrorActionPreference = "Stop"

function Fail([string]$Message) {
    [Console]::Error.WriteLine($Message)
    exit 1
}

try {
    $approvalPath = Join-Path $FeaturePath "APPROVED"
    if (-not (Test-Path -LiteralPath $approvalPath)) {
        Fail "APPROVAL_MISSING: $approvalPath does not exist."
    }

    $approval = @{}
    Get-Content -LiteralPath $approvalPath -Encoding UTF8 | ForEach-Object {
        if ($_ -match '^([^:]+):\s*(.+)$') {
            $approval[$matches[1].Trim()] = $matches[2].Trim()
        }
    }

    $required = @("Approval-Version", "Approved-By", "Approved-Date", "Feature-Path",
                  "spec.md-SHA256", "plan.md-SHA256", "tasks.md-SHA256")
    foreach ($field in $required) {
        if (-not $approval.ContainsKey($field)) { Fail "APPROVAL_INVALID: Missing field '$field'." }
    }

    $root = (Get-Location).Path
    $requested = [System.IO.Path]::GetFullPath((Join-Path $root $FeaturePath)).TrimEnd('\', '/')
    $approved  = [System.IO.Path]::GetFullPath((Join-Path $root $approval["Feature-Path"])).TrimEnd('\', '/')
    if ($approved -ne $requested) {
        Fail "APPROVAL_INVALID: Feature path does not match. Approved: $approved Requested: $requested"
    }

    foreach ($file in @("spec.md", "plan.md", "tasks.md")) {
        $path = Join-Path $FeaturePath $file
        if (-not (Test-Path -LiteralPath $path)) { Fail "APPROVAL_INVALID: Missing approved artifact '$file'." }
        $current = (Get-FileHash -LiteralPath $path -Algorithm SHA256).Hash
        if ($current -ne $approval["$file-SHA256"]) { Fail "APPROVAL_STALE: $file changed after human approval." }
    }

    Write-Host "APPROVAL_VALID"
    Write-Host "Approved By: $($approval['Approved-By'])"
    Write-Host "Approved Date: $($approval['Approved-Date'])"
    exit 0
}
catch {
    [Console]::Error.WriteLine("APPROVAL_INVALID: $($_.Exception.Message)")
    exit 1
}