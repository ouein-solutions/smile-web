[CmdletBinding()]
param(
    [Parameter(Mandatory = $true)]
    [string]$FeaturePath,

    [Parameter(Mandatory = $true)]
    [string]$TaskId,

    [Parameter(Mandatory = $true)]
    [ValidateSet("sanity", "lint", "static", "security", "typecheck",
                 "unit", "integration", "e2e", "visual", "build", "other")]
    [string]$CheckType,

    [Parameter(Mandatory = $true)]
    [string]$Executable,

    [string[]]$Arguments = @(),

    [string]$WorkingDirectory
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

$featureDir = $ExecutionContext.SessionState.Path.GetUnresolvedProviderPathFromPSPath($candidatePath)

if (-not (Test-Path -LiteralPath $featureDir -PathType Container)) {
    throw "Feature folder does not exist: $featureDir"
}

if ($TaskId -notmatch '^T\d{3}$') {
    throw "TaskId must match T###. Received '$TaskId'."
}

if ($PSBoundParameters.ContainsKey("WorkingDirectory") -and $WorkingDirectory.Trim().Length -gt 0) {
    if (Split-Path -Path $WorkingDirectory -IsAbsolute) {
        $wd = $WorkingDirectory
    }
    else {
        $wd = Join-Path $repoRoot $WorkingDirectory
    }
}
else {
    $wd = $repoRoot
}

if (-not (Test-Path -LiteralPath $wd -PathType Container)) {
    throw "Working directory does not exist: $wd"
}

$evidenceDir = Join-Path $featureDir "evidence"

if (-not (Test-Path -LiteralPath $evidenceDir)) {
    New-Item -ItemType Directory -Path $evidenceDir | Out-Null
}

# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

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

function ConvertTo-ArgumentString {
    param([string[]]$Items)

    $quoted = foreach ($item in $Items) {
        if ($item -match '[\s"]') {
            '"' + ($item -replace '"', '\"') + '"'
        }
        else {
            $item
        }
    }

    return ($quoted -join ' ')
}

function Get-GitValue {
    param([string[]]$GitArgs)

    try {
        $output = & git -C $repoRoot @GitArgs 2>$null

        if ($LASTEXITCODE -eq 0) {
            return (($output | Out-String).Trim())
        }
    }
    catch {
    }

    return $null
}

function Get-Sha256 {
    param([string]$Path)

    if (Test-Path -LiteralPath $Path -PathType Leaf) {
        return (Get-FileHash -LiteralPath $Path -Algorithm SHA256).Hash
    }

    return $null
}

# ---------------------------------------------------------------------------
# Evidence file names. Never overwrite: each run gets the next number.
# ---------------------------------------------------------------------------

$attempt = 1

while (Test-Path -LiteralPath (Join-Path $evidenceDir ("{0}-{1}-{2:D2}.json" -f $TaskId, $CheckType, $attempt))) {
    $attempt++
}

$baseName   = "{0}-{1}-{2:D2}" -f $TaskId, $CheckType, $attempt
$jsonPath   = Join-Path $evidenceDir "$baseName.json"
$stdoutPath = Join-Path $evidenceDir "$baseName.stdout.txt"
$stderrPath = Join-Path $evidenceDir "$baseName.stderr.txt"

# ---------------------------------------------------------------------------
# Git context (captured before the run)
# ---------------------------------------------------------------------------

$gitCommit = Get-GitValue -GitArgs @("rev-parse", "HEAD")
$gitBranch = Get-GitValue -GitArgs @("rev-parse", "--abbrev-ref", "HEAD")
$gitStatus = Get-GitValue -GitArgs @("status", "--porcelain")

if ($null -eq $gitStatus) {
    $workingTreeDirty = $null
}
else {
    $workingTreeDirty = ($gitStatus.Length -gt 0)
}

# ---------------------------------------------------------------------------
# Run the check
# ---------------------------------------------------------------------------

$argumentString = ConvertTo-ArgumentString -Items $Arguments
$displayCommand = ("$Executable $argumentString").Trim()

$startedAt = Get-Date
$exitCode = $null
$result = $null
$executionError = $null

try {
    $startParams = @{
        FilePath               = $Executable
        WorkingDirectory       = $wd
        RedirectStandardOutput = $stdoutPath
        RedirectStandardError  = $stderrPath
        NoNewWindow            = $true
        PassThru               = $true
    }

    if ($Arguments.Count -gt 0) {
        $startParams.ArgumentList = $argumentString
    }

    $process = Start-Process @startParams

    # Touch the handle so ExitCode is reliable in Windows PowerShell 5.1.
    $null = $process.Handle
    $process.WaitForExit()

    $exitCode = $process.ExitCode

    if ($null -eq $exitCode) {
        $result = "EXECUTION_ERROR"
        $executionError = "Process exit code could not be determined."
    }
    elseif ($exitCode -eq 0) {
        $result = "PASS"
    }
    else {
        $result = "FAIL"
    }
}
catch {
    $result = "EXECUTION_ERROR"
    $executionError = $_.Exception.Message
}

$finishedAt = Get-Date

# Make sure both output files exist even when the process never started.
if (-not (Test-Path -LiteralPath $stdoutPath)) {
    Write-Utf8NoBom -Path $stdoutPath -Content ""
}

if (-not (Test-Path -LiteralPath $stderrPath)) {
    $errorText = ""
    if ($null -ne $executionError) {
        $errorText = $executionError
    }
    Write-Utf8NoBom -Path $stderrPath -Content $errorText
}

# ---------------------------------------------------------------------------
# Evidence record (written atomically)
# ---------------------------------------------------------------------------

$featureName = Split-Path $featureDir -Leaf

$record = [ordered]@{
    schemaVersion    = 1
    feature          = $featureName
    taskId           = $TaskId
    checkType        = $CheckType
    attempt          = $attempt
    executable       = $Executable
    arguments        = @($Arguments)
    command          = $displayCommand
    workingDirectory = $wd
    startedAt        = $startedAt.ToString("o")
    finishedAt       = $finishedAt.ToString("o")
    durationMs       = [int](($finishedAt - $startedAt).TotalMilliseconds)
    exitCode         = $exitCode
    result           = $result
    executionError   = $executionError
    gitCommit        = $gitCommit
    gitBranch        = $gitBranch
    workingTreeDirty = $workingTreeDirty
    stdoutFile       = "$baseName.stdout.txt"
    stderrFile       = "$baseName.stderr.txt"
    stdoutSha256     = Get-Sha256 -Path $stdoutPath
    stderrSha256     = Get-Sha256 -Path $stderrPath
}

$tempPath = Join-Path $evidenceDir ("$baseName." + (New-Guid).ToString("N") + ".tmp")

try {
    Write-Utf8NoBom -Path $tempPath -Content (($record | ConvertTo-Json -Depth 5) + "`n")
    Move-Item -LiteralPath $tempPath -Destination $jsonPath
}
finally {
    if (Test-Path -LiteralPath $tempPath) {
        Remove-Item -LiteralPath $tempPath -Force -ErrorAction SilentlyContinue
    }
}

# ---------------------------------------------------------------------------
# Result. The exit code always reflects the real outcome.
# ---------------------------------------------------------------------------

Write-Host "CHECK_RESULT: $result"
Write-Host "Task: $TaskId | Check: $CheckType | Attempt: $attempt"
Write-Host "Command: $displayCommand"
Write-Host "Exit code: $exitCode"
Write-Host "Evidence: $jsonPath"

if ($result -eq "PASS") {
    exit 0
}
elseif ($result -eq "FAIL") {
    exit $exitCode
}
else {
    exit 127
}