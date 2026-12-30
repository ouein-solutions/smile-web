param(
    [ValidateSet("start", "stop", "reset", "serve")]
    [string]$Action = "start",
    [string]$StateFile = "",
    [int]$Port = 3000,
    [switch]$Json
)

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

if ([string]::IsNullOrWhiteSpace($StateFile)) {
    $StateFile = Join-Path $env:TEMP "smile-web-test-db-state.json"
}

function Ensure-Docker {
    if (-not (Get-Command docker -ErrorAction SilentlyContinue)) {
        throw "Docker CLI was not found. Install Docker Desktop/Compose first."
    }

    & docker version | Out-Null
    if ($LASTEXITCODE -ne 0) {
        throw "Docker daemon is unavailable. Ensure Docker Desktop is running."
    }
}

function Get-FreePort {
    for ($i = 0; $i -lt 30; $i++) {
        $port = Get-Random -Minimum 55000 -Maximum 59999
        $listener = $null
        try {
            $listener = [System.Net.Sockets.TcpListener]::new([System.Net.IPAddress]::Loopback, $port)
            $listener.Start()
            return $port
        }
        catch {
            continue
        }
        finally {
            if ($null -ne $listener) {
                $listener.Stop()
            }
        }
    }

    throw "Unable to find an available local TCP port for disposable test PostgreSQL."
}

function Write-Result {
    param([hashtable]$Payload)

    if ($Json) {
        $Payload | ConvertTo-Json -Compress
    }
    else {
        $Payload.GetEnumerator() | ForEach-Object {
            "{0}={1}" -f $_.Key, $_.Value
        }
    }
}

function Stop-ContainerFromState {
    if (-not (Test-Path $StateFile)) {
        return @{
            action = "stop"
            stopped = $false
            stateFile = $StateFile
        }
    }

    $state = Get-Content -Path $StateFile -Raw | ConvertFrom-Json
    $containerName = [string]$state.containerName

    if (-not [string]::IsNullOrWhiteSpace($containerName)) {
        & docker rm -f $containerName | Out-Null
        if ($LASTEXITCODE -ne 0) {
            throw "Failed to stop disposable test DB container '$containerName'."
        }
    }

    Remove-Item -Path $StateFile -Force -ErrorAction SilentlyContinue

    return @{
        action = "stop"
        stopped = $true
        containerName = $containerName
        stateFile = $StateFile
    }
}

function New-ContainerConfig {
    $port = Get-FreePort
    $containerName = "smile-web-test-postgres-{0}" -f ([Guid]::NewGuid().ToString("N").Substring(0, 12))
    $dbName = "smile_web_test"
    $dbUser = "smile_test_user"
    $dbPassword = "smile_test_password_{0}" -f ([Guid]::NewGuid().ToString("N").Substring(0, 12))

    return @{
        port = $port
        containerName = $containerName
        dbName = $dbName
        dbUser = $dbUser
        dbPassword = $dbPassword
    }
}

function Start-DisposablePostgresContainer {
    param([hashtable]$Config)

    $args = @(
        "run",
        "-d",
        "--rm",
        "--name", $Config.containerName,
        "--label", "smile-web.test-db=true",
        "-e", "POSTGRES_DB=$($Config.dbName)",
        "-e", "POSTGRES_USER=$($Config.dbUser)",
        "-e", "POSTGRES_PASSWORD=$($Config.dbPassword)",
        "-p", "127.0.0.1:$($Config.port):5432",
        "postgres:16-alpine"
    )

    & docker @args | Out-Null
    if ($LASTEXITCODE -ne 0) {
        throw "Failed to start disposable PostgreSQL container."
    }
}

function Wait-DisposablePostgresReady {
    param([hashtable]$Config)

    for ($attempt = 0; $attempt -lt 60; $attempt++) {
        & docker exec $Config.containerName pg_isready -U $Config.dbUser -d $Config.dbName | Out-Null
        if ($LASTEXITCODE -eq 0) {
            return
        }
        Start-Sleep -Seconds 1
    }

    & docker rm -f $Config.containerName | Out-Null
    throw "Disposable PostgreSQL did not become ready within 60 seconds."
}

function Save-ContainerState {
    param([hashtable]$State)

    $stateDir = Split-Path -Path $StateFile -Parent
    if (-not [string]::IsNullOrWhiteSpace($stateDir) -and -not (Test-Path $stateDir)) {
        New-Item -ItemType Directory -Path $stateDir -Force | Out-Null
    }

    $State | ConvertTo-Json -Depth 4 | Set-Content -Path $StateFile -Encoding UTF8
}

function Start-Container {
    if (Test-Path $StateFile) {
        $null = Stop-ContainerFromState
    }

    $config = New-ContainerConfig
    Start-DisposablePostgresContainer -Config $config
    Wait-DisposablePostgresReady -Config $config

    $databaseUrl = "postgresql://{0}:{1}@127.0.0.1:{2}/{3}?schema=public" -f $config.dbUser, $config.dbPassword, $config.port, $config.dbName
    $state = @{
        containerName = $config.containerName
        port = $config.port
        dbName = $config.dbName
        dbUser = $config.dbUser
        databaseUrl = $databaseUrl
        startedAt = (Get-Date).ToString("o")
    }
    Save-ContainerState -State $state

    return @{
        action = "start"
        stateFile = $StateFile
        containerName = $config.containerName
        port = $config.port
        databaseUrl = $databaseUrl
    }
}

try {
    Ensure-Docker

    switch ($Action) {
        "start" {
            Write-Result -Payload (Start-Container)
        }
        "stop" {
            Write-Result -Payload (Stop-ContainerFromState)
        }
        "reset" {
            $null = Stop-ContainerFromState
            Write-Result -Payload (Start-Container)
        }
        "serve" {
            $database = Start-Container
            try {
                $env:APP_ENV = "test"
                $env:DATABASE_URL = $database.databaseUrl
                $env:DIRECT_URL = $database.databaseUrl
                $env:TEST_DATABASE_URL = $database.databaseUrl
                if (-not $env:MARKETING_UNSUBSCRIBE_SECRET) {
                    $env:MARKETING_UNSUBSCRIBE_SECRET = & node -p "require('node:crypto').randomBytes(32).toString('hex')"
                }
                & node node_modules/prisma/build/index.js migrate deploy
                if ($LASTEXITCODE -ne 0) { throw "Could not apply migrations to the disposable test database." }
                & node node_modules/next/dist/bin/next dev --hostname 127.0.0.1 --port $Port
                exit $LASTEXITCODE
            }
            finally {
                $null = Stop-ContainerFromState
            }
        }
    }
}
catch {
    if ($Json) {
        @{
            action = $Action
            error = $_.Exception.Message
            stateFile = $StateFile
        } | ConvertTo-Json -Compress
    }
    else {
        Write-Error $_.Exception.Message
    }
    exit 1
}
