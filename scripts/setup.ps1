Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$repoRoot = [System.IO.Path]::GetFullPath((Join-Path $scriptDir ".."))
$prismaSchemaPath = Join-Path $repoRoot "prisma/schema.prisma"
$envLocalPath = Join-Path $repoRoot ".env.local"

$managedLocalDatabaseUrl = "postgresql://smile_local_user:smile_local_password@127.0.0.1:5432/smile_web?schema=public"
$managedTestDatabaseUrl = "postgresql://smile_test_user:smile_test_password@127.0.0.1:5434/smile_web_test?schema=public"
$dockerReadyTimeoutSeconds = 180

function Test-DockerDaemon {
    & docker info | Out-Null
    return $LASTEXITCODE -eq 0
}

function Get-DockerDesktopExecutablePath {
    $candidates = @()
    if (-not [string]::IsNullOrWhiteSpace($env:ProgramFiles)) {
        $candidates += (Join-Path $env:ProgramFiles "Docker\Docker\Docker Desktop.exe")
    }
    if (-not [string]::IsNullOrWhiteSpace(${env:ProgramFiles(x86)})) {
        $candidates += (Join-Path ${env:ProgramFiles(x86)} "Docker\Docker\Docker Desktop.exe")
    }

    foreach ($candidate in $candidates) {
        if (-not [string]::IsNullOrWhiteSpace($candidate) -and (Test-Path $candidate)) {
            return $candidate
        }
    }

    return $null
}

function Ensure-DockerReady {
    param([int]$TimeoutSeconds = 180)

    if (-not (Get-Command docker -ErrorAction SilentlyContinue)) {
        throw "Docker CLI was not found. Install Docker Desktop, then rerun 'npm run setup'."
    }

    if (Test-DockerDaemon) {
        return
    }

    if ($env:OS -eq "Windows_NT") {
        $dockerDesktopPath = Get-DockerDesktopExecutablePath
        if ([string]::IsNullOrWhiteSpace($dockerDesktopPath)) {
            throw "Docker daemon is not running and Docker Desktop was not found. Start Docker Desktop, then rerun 'npm run setup'."
        }

        try {
            Start-Process -FilePath $dockerDesktopPath | Out-Null
        }
        catch {
            throw "Docker Desktop was found but could not be started automatically. Start Docker Desktop manually, then rerun 'npm run setup'."
        }
    }
    else {
        throw "Docker daemon is not running. Start Docker, then rerun 'npm run setup'."
    }

    $deadline = (Get-Date).AddSeconds($TimeoutSeconds)
    while ((Get-Date) -lt $deadline) {
        Start-Sleep -Seconds 3
        if (Test-DockerDaemon) {
            return
        }
    }

    throw "Docker daemon did not become ready within $TimeoutSeconds seconds after starting Docker Desktop. Check Docker Desktop status, then rerun 'npm run setup'."
}

function Get-EnvLineMap {
    param([string]$Path)

    $map = @{}

    if (-not (Test-Path $Path)) {
        return $map
    }

    foreach ($line in (Get-Content -Path $Path)) {
        if ([string]::IsNullOrWhiteSpace($line)) {
            continue
        }

        if ($line.TrimStart().StartsWith("#")) {
            continue
        }

        $parts = $line -split "=", 2
        if ($parts.Length -ne 2) {
            continue
        }

        $key = $parts[0].Trim()
        $value = $parts[1].Trim()
        if (-not [string]::IsNullOrWhiteSpace($key)) {
            $map[$key] = $value
        }
    }

    return $map
}

function Save-ManagedEnvFile {
    param(
        [string]$Path,
        [string]$DatabaseUrl,
        [string]$TestDatabaseUrl
    )

    $existing = Get-EnvLineMap -Path $Path

    if (-not $existing.ContainsKey("APP_ENV")) {
        $existing["APP_ENV"] = "local"
    }
    if (-not $existing.ContainsKey("NODE_ENV")) {
        $existing["NODE_ENV"] = "development"
    }

    $existing["DATABASE_URL"] = $DatabaseUrl
    $existing["TEST_DATABASE_URL"] = $TestDatabaseUrl

    $orderedKeys = @(
        "APP_ENV",
        "NODE_ENV",
        "DATABASE_URL",
        "TEST_DATABASE_URL",
        "AUTH_SECRET",
        "SESSION_SECRET",
        "OPS_ALLOWED_EMAILS",
        "EXPORT_TIMEZONE"
    )

    $output = New-Object System.Collections.Generic.List[string]
    foreach ($key in $orderedKeys) {
        if ($existing.ContainsKey($key)) {
            $output.Add(("{0}={1}" -f $key, $existing[$key]))
        }
    }

    foreach ($entry in $existing.GetEnumerator() | Sort-Object Name) {
        if (-not $orderedKeys.Contains($entry.Key)) {
            $output.Add(("{0}={1}" -f $entry.Key, $entry.Value))
        }
    }

    Set-Content -Path $Path -Value $output -Encoding UTF8
}

function Assert-LocalSafeDatabaseUrl {
    param(
        [Parameter(Mandatory = $true)][string]$Url,
        [Parameter(Mandatory = $true)][string]$Label
    )

    $uri = $null
    try {
        $uri = [System.Uri]$Url
    }
    catch {
        throw "$Label is not a valid URL."
    }

    if ($uri.Scheme -ne "postgresql" -and $uri.Scheme -ne "postgres") {
        throw "$Label must use the PostgreSQL protocol."
    }

    $dbHost = $uri.Host.ToLowerInvariant()
    if ($dbHost -ne "localhost" -and $dbHost -ne "127.0.0.1") {
        throw "$Label must target localhost. Refusing non-local host '$dbHost'."
    }
}

function Wait-LocalPostgresReady {
    for ($attempt = 0; $attempt -lt 30; $attempt++) {
        $client = $null
        try {
            $client = [System.Net.Sockets.TcpClient]::new()
            $connectTask = $client.ConnectAsync("127.0.0.1", 5432)
            $connected = $connectTask.Wait(1000)
            if ($connected -and $client.Connected) {
                return
            }
        }
        catch {
            # retry
        }
        finally {
            if ($null -ne $client) {
                $client.Dispose()
            }
        }

        Start-Sleep -Seconds 1
    }

    throw "Local PostgreSQL did not become reachable on 127.0.0.1:5432 within 30 seconds."
}

function Confirm-DatabaseConnectivity {
    param([Parameter(Mandatory = $true)][string]$DatabaseUrl)

    $connectCheck = @'
const { Client } = require("pg");
const url = process.env.DATABASE_URL;

if (!url) {
  throw new Error("DATABASE_URL is missing.");
}

const client = new Client({ connectionString: url });
(async () => {
  try {
    await client.connect();
    await client.query("SELECT 1 AS ok");
    await client.end();
  } catch (error) {
    try { await client.end(); } catch {}
    console.error(error);
    process.exit(1);
  }
})();
'@

    $env:DATABASE_URL = $DatabaseUrl
    $env:APP_ENV = "local"
    $env:NODE_ENV = "development"

    $connectCheck | node -
    if ($LASTEXITCODE -ne 0) {
        throw "Connectivity check failed for local PostgreSQL."
    }
}

function Invoke-Step {
    param(
        [Parameter(Mandatory = $true)][string]$Name,
        [Parameter(Mandatory = $true)][scriptblock]$Action,
        [string]$Hint
    )

    Write-Host ""
    Write-Host "==> $Name"

    try {
        & $Action
        if ($LASTEXITCODE -and $LASTEXITCODE -ne 0) {
            throw "Exited with code $LASTEXITCODE"
        }
        Write-Host "OK: $Name complete"
    }
    catch {
        Write-Error "FAILED: $Name failed: $($_.Exception.Message)"
        if ($Hint) {
            Write-Host "Action: $Hint"
        }
        exit 1
    }
}

Push-Location $repoRoot
try {
    if (-not (Get-Command npm -ErrorAction SilentlyContinue)) {
        Write-Error "npm was not found. Install Node.js 22+ and ensure npm is on PATH."
        exit 1
    }

    Invoke-Step -Name "Checking Docker availability and daemon readiness" -Action {
        Ensure-DockerReady -TimeoutSeconds $dockerReadyTimeoutSeconds
    }

    Invoke-Step -Name "Restoring dependencies" -Hint "Run 'npm install' manually and fix any package/network/auth errors." -Action {
        & npm install --no-audit --no-fund
    }

    Invoke-Step -Name "Starting local database automation" -Hint "Ensure Docker Desktop is running and 'docker compose' is available, then rerun 'npm run setup'." -Action {
        & npm run db:up
    }

    Invoke-Step -Name "Preparing managed local environment contract" -Hint "Ensure '.env.local' is writable, then rerun setup." -Action {
        Save-ManagedEnvFile -Path $envLocalPath -DatabaseUrl $managedLocalDatabaseUrl -TestDatabaseUrl $managedTestDatabaseUrl
    }

    Invoke-Step -Name "Waiting for local PostgreSQL readiness" -Hint "Inspect Docker Desktop and local container logs for startup failures." -Action {
        Wait-LocalPostgresReady
    }

    Invoke-Step -Name "Verifying local connection safety" -Hint "Ensure local DB automation is active and URLs are localhost-only." -Action {
        Assert-LocalSafeDatabaseUrl -Url $managedLocalDatabaseUrl -Label "DATABASE_URL"
        Assert-LocalSafeDatabaseUrl -Url $managedTestDatabaseUrl -Label "TEST_DATABASE_URL"
    }

    $env:DATABASE_URL = $managedLocalDatabaseUrl
    $env:TEST_DATABASE_URL = $managedTestDatabaseUrl
    $env:APP_ENV = "local"
    $env:NODE_ENV = "development"

    if (Test-Path $prismaSchemaPath) {
        Invoke-Step -Name "Generating Prisma client" -Hint "Fix Prisma schema errors in 'prisma/schema.prisma' and rerun setup." -Action {
            & npx prisma generate
        }

        Invoke-Step -Name "Applying Prisma migrations" -Hint "Ensure DATABASE_URL is configured and reachable, then rerun setup." -Action {
            & npx prisma migrate deploy
        }

        Invoke-Step -Name "Checking local Prisma connectivity" -Hint "Inspect local PostgreSQL status and schema/migration health, then rerun setup." -Action {
            Confirm-DatabaseConnectivity -DatabaseUrl $managedLocalDatabaseUrl
        }
    }
    else {
        Write-Warning "Prisma schema not found at '$prismaSchemaPath'. Skipping Prisma generate/migrate for now."
        Write-Host "Action: Add Prisma schema and migrations, then rerun 'npm run setup' to execute Prisma steps."
    }

    Write-Host ""
    Write-Host "Setup completed."
}
finally {
    Pop-Location
}
