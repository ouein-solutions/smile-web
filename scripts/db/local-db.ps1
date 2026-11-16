param(
    [ValidateSet("up", "down", "reset")]
    [string]$Action = "up"
)

$ErrorActionPreference = "Stop"

$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$composeFile = Join-Path (Join-Path $scriptDir "..\..") "docker-compose.local.yml"
$composeFile = [System.IO.Path]::GetFullPath($composeFile)

if (-not (Test-Path $composeFile)) {
    Write-Error "Compose file not found: $composeFile"
    exit 1
}

if (-not (Get-Command docker -ErrorAction SilentlyContinue)) {
    Write-Error "Docker CLI was not found. Install Docker Desktop/Compose first."
    exit 1
}

function Invoke-Compose {
    param([string[]]$ComposeArgs)
    & docker compose -f $composeFile @ComposeArgs
    return $LASTEXITCODE
}

$null = & docker compose version
$versionCode = $LASTEXITCODE
if ($versionCode -ne 0) {
    Write-Error "Docker Compose is unavailable. Ensure 'docker compose' works on this machine."
    exit $versionCode
}

switch ($Action) {
    "up" {
        $code = Invoke-Compose -ComposeArgs @("up", "-d", "postgres")
        if ($code -ne 0) { exit $code }
    }
    "down" {
        $code = Invoke-Compose -ComposeArgs @("down", "--remove-orphans")
        if ($code -ne 0) { exit $code }
    }
    "reset" {
        $code = Invoke-Compose -ComposeArgs @("down", "--volumes", "--remove-orphans")
        if ($code -ne 0) { exit $code }
        $code = Invoke-Compose -ComposeArgs @("up", "-d", "postgres")
        if ($code -ne 0) { exit $code }
    }
}

Write-Host "Local DB action completed: $Action"
