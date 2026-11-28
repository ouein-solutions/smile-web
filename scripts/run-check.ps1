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

$featureName = Split-Path $featureDir -Leaf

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

function Try-ReserveEvidenceAttempt {
    param(
        [Parameter(Mandatory = $true)][string]$ReservationPath,
        [Parameter(Mandatory = $true)][string]$ReservationContent
    )

    $stream = $null

    try {
        # CreateNew fails if the file already exists. This makes the
        # reservation atomic across concurrent runs.
        $stream = New-Object System.IO.FileStream($ReservationPath, "CreateNew", "Write", "None")

        $encoding = New-Object System.Text.UTF8Encoding($false)
        $bytes = $encoding.GetBytes($ReservationContent)

        $stream.Write($bytes, 0, $bytes.Length)
        $stream.Flush()

        return $true
    }
    catch [System.IO.IOException] {
        return $false
    }
    finally {
        if ($null -ne $stream) {
            $stream.Dispose()
        }
    }
}

# ---------------------------------------------------------------------------
# Atomically reserve an evidence attempt.
#
# An attempt is occupied if its JSON, stdout, stderr, or reservation file
# exists. A reservation left behind by an interrupted run is deliberately
# never reused, so partial evidence from that run is never overwritten.
# ---------------------------------------------------------------------------

$attempt = 1
$baseName = $null
$jsonPath = $null
$stdoutPath = $null
$stderrPath = $null
$reservationPath = $null

while ($true) {
    $candidateBase = "{0}-{1}-{2:D2}" -f $TaskId, $CheckType, $attempt
    $candidateJson = Join-Path $evidenceDir "$candidateBase.json"
    $candidateStdout = Join-Path $evidenceDir "$candidateBase.stdout.txt"
    $candidateStderr = Join-Path $evidenceDir "$candidateBase.stderr.txt"
    $candidateReservation = Join-Path $evidenceDir "$candidateBase.reserve"

    $occupied =
    (Test-Path -LiteralPath $candidateJson) -or
    (Test-Path -LiteralPath $candidateStdout) -or
    (Test-Path -LiteralPath $candidateStderr) -or
    (Test-Path -LiteralPath $candidateReservation)

    if ($occupied) {
        $attempt++
        continue
    }

    $reservationContent = @(
        "schemaVersion=1",
        "feature=$featureName",
        "taskId=$TaskId",
        "checkType=$CheckType",
        "attempt=$attempt",
        "processId=$PID",
        "createdAt=$((Get-Date).ToString('o'))"
    ) -join "`n"

    $reserved = Try-ReserveEvidenceAttempt `
        -ReservationPath $candidateReservation `
        -ReservationContent $reservationContent

    if (-not $reserved) {
        # Another run reserved this attempt after our existence check.
        $attempt++
        continue
    }

    # Recheck after reserving, in case evidence files appeared meanwhile.
    $collision =
    (Test-Path -LiteralPath $candidateJson) -or
    (Test-Path -LiteralPath $candidateStdout) -or
    (Test-Path -LiteralPath $candidateStderr)

    if ($collision) {
        Remove-Item -LiteralPath $candidateReservation -Force -ErrorAction SilentlyContinue
        $attempt++
        continue
    }

    $baseName = $candidateBase
    $jsonPath = $candidateJson
    $stdoutPath = $candidateStdout
    $stderrPath = $candidateStderr
    $reservationPath = $candidateReservation
    break
}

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
# Run the check.
#
# Uses System.Diagnostics.Process directly instead of Start-Process.
# Output is read in memory and written to files only after the process
# exits, so no file is held open and the exit code is always available.
# This works for .exe, .cmd (such as npm.cmd), and cmd.exe commands.
# ---------------------------------------------------------------------------

$argumentString = ConvertTo-ArgumentString -Items $Arguments
$displayCommand = ("$Executable $argumentString").Trim()

$startedAt = Get-Date
$exitCode = $null
$result = $null
$executionError = $null
$stdoutText = ""
$stderrText = ""

try {
    # Resolve the program on PATH, including .cmd files such as npm.cmd.
    $resolved = Get-Command -Name $Executable -CommandType Application -ErrorAction Stop |
        Select-Object -First 1

    $utf8 = New-Object System.Text.UTF8Encoding($false)

    $psi = New-Object System.Diagnostics.ProcessStartInfo
    $psi.FileName = $resolved.Source
    $psi.Arguments = $argumentString
    $psi.WorkingDirectory = $wd
    $psi.UseShellExecute = $false
    $psi.RedirectStandardOutput = $true
    $psi.RedirectStandardError = $true
    $psi.StandardOutputEncoding = $utf8
    $psi.StandardErrorEncoding = $utf8
    $psi.CreateNoWindow = $true

    $process = New-Object System.Diagnostics.Process
    $process.StartInfo = $psi
    $null = $process.Start()

    # Read both streams asynchronously so a full pipe can never deadlock.
    $stdoutTask = $process.StandardOutput.ReadToEndAsync()
    $stderrTask = $process.StandardError.ReadToEndAsync()

    $process.WaitForExit()

    $stdoutText = $stdoutTask.Result
    $stderrText = $stderrTask.Result
    $exitCode = $process.ExitCode
    $process.Dispose()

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

# Write output files only after the process has exited. Nothing holds them open.
if ($null -eq $stdoutText) { $stdoutText = "" }
if ($null -eq $stderrText) { $stderrText = "" }

if ($null -ne $executionError -and $stderrText.Length -eq 0) {
    $stderrText = $executionError
}

Write-Utf8NoBom -Path $stdoutPath -Content $stdoutText
Write-Utf8NoBom -Path $stderrPath -Content $stderrText

# ---------------------------------------------------------------------------
# Evidence record (written atomically, never overwritten)
# ---------------------------------------------------------------------------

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

    if (Test-Path -LiteralPath $jsonPath) {
        throw "Evidence collision detected: '$jsonPath' already exists."
    }

    # No -Force: an existing evidence file is never replaced.
    Move-Item -LiteralPath $tempPath -Destination $jsonPath
}
finally {
    if (Test-Path -LiteralPath $tempPath) {
        Remove-Item -LiteralPath $tempPath -Force -ErrorAction SilentlyContinue
    }
}

# ---------------------------------------------------------------------------
# Release the reservation only when all three evidence files exist.
# If anything is missing, the reservation stays so the attempt is not reused.
# ---------------------------------------------------------------------------

$evidenceComplete =
(Test-Path -LiteralPath $jsonPath -PathType Leaf) -and
(Test-Path -LiteralPath $stdoutPath -PathType Leaf) -and
(Test-Path -LiteralPath $stderrPath -PathType Leaf)

if (-not $evidenceComplete) {
    throw "Evidence attempt '$baseName' is incomplete. The reservation is kept to prevent reuse."
}

Remove-Item -LiteralPath $reservationPath -Force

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