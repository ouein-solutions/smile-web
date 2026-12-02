# Tasks: Vercel Web Analytics for the Marketing Homepage

**Feature:** `002-vercel-web-analytics` · **Branch:** `feat/2-vercel-web-analytics`  
**Inputs:** [Request and clarifications](./request.md), [specification](./spec.md), [revised plan](./plan.md), [proposed ADR-009](../../docs/decisions/ADR-009-isolated-homepage-analytics-verification.md), [latest PLAN_READY](./execution-log.md#2026-11-29t23281255110430200--t004--architect--plan_ready).

**Source milestone:** Ship the real `@vercel/analytics/next` integration on `/`, off by default, with a compact consent region and reproducible isolated proof of the SDK and app gates. Report **live unverified**. The superseded, never-approved T001–T003 are retired without reusing IDs; no runtime or evidence carries forward. Obtain fresh human planning approval for the revised artifacts before BUILD. This list is not approval, runtime state or live authorization.

## Execution and evidence conventions

- **Repository baseline:** `9ac7ee8793aee21cc4a4b7cf481af0f9961387bf`; its public tree preserves feature 001 (`ba4310ddf130aad83dc23277e679d918b3402697`). No project bootstrap. Reuse npm lockfile v3, Git/tar, locked Next/React, lint/types, generated Prisma declarations, and Playwright/PNG tooling. A binary path alone does not establish launch readiness.
- **Local source toolchain:** Use exactly Node.js `v26.13.1` and `npm.cmd` `11.20.0` on the credential-free Windows x64 runner for setup and every local source validation session, including independent reruns. Keep the checked resolution and PATH for the session; on a mismatch, missing tool or resolution change, stop and recheck before proceeding. Use the launcher's absolute `process.execPath` for its Next and focused Playwright CLI children and other Node children, including staged dev, visual, build/start and device lanes. Keep the sanitized child environment; do not switch Node via a new PATH lookup in the stage.
- **Separate CI evidence:** Keep the existing [Node 22 CI](../../.github/workflows/ci.yml#L41-L53) job evidence tied to the reviewed revision, separate from the local source records. Local evidence is not Node-major parity or a substitute for CI. CI, deployment/runtime and the release gates below are unchanged.
- **Edit boundary:** Only each task's `Files`. Keep root layout/global styles, public sections/assets, `/privacy`, pilot form/validation/API/persistence, operations/auth, Prisma, package scripts, root test configs, CI, hooks and workflow tooling unchanged. Strict TypeScript, no `any`, functions under 50 lines and new code files under 400 lines; no new suppressions, runtime test seams or assets. Planning, approval, runtime state and evidence are not source edit targets.
- **Environment:** Only credential-free package/browser restore before isolation. Before app proof the runner owner confirms actual egress denial for browser **and** server, with enforcement and run window recorded. Loopback only except the bounded device lane. Playwright interception does not establish that DNS, preconnect or server egress is blocked. No dotenv/credentials, global Vercel/Playwright CLI, Vercel project or live access, default Vitest/Playwright/DB runner, setup, migration, provisioning, or deployment. Ordinary workflows never set an analytics target. Distinguish tool/version, permission, port/readiness, network/certificate and isolation failures; stop at the affected gate, never weaken protections.

### Ordered deterministic checks

After reapproval, define these helpers from repo root in PowerShell. Begin every local setup or validation session with `Confirm-AnalyticsToolchain` for the relevant task, including conditional browser restore and independent reruns. `Confirm-AnalyticsCode` does this first for the standard chain; use the standalone check for sessions running only setup or selected checks. Run each task's block after creating its inputs (T004 edits its manifest first, then records toolchain sanity before any install). Each check must exit `0`; stop the block on the first failure. Repeat from the earliest invalidated check after correction. Use clean type inputs, not stale root `.next` output.

The probe uses a native `powershell.exe` child with a UTF-16LE `-EncodedCommand` argument to avoid nested quoting in `run-check.ps1`. It checks the exit codes and exact version outputs, verifies the Node process identity, and confirms that `cmd.exe` resolves the same `npm.cmd` used in the T004 commands and that the installed shim uses the checked adjacent `node.exe`. For direct Node commands below, set `$analyticsNode = (Get-Command -Name node -CommandType Application -ErrorAction Stop | Select-Object -First 1).Source` after sanity passes and require that it matches the path in that session's evidence.

```powershell
function Invoke-AnalyticsCheck([string]$Task, [string]$Kind, [string[]]$Argv, [string]$Exe = 'node') {
    $ErrorActionPreference = 'Stop'
    & ./scripts/run-check.ps1 -FeaturePath 'specs/002-vercel-web-analytics' `
        -TaskId $Task -CheckType $Kind -Executable $Exe -WorkingDirectory '.' -Arguments $Argv
    if ($LASTEXITCODE -ne 0) { throw "$Task/$Kind failed (exit $LASTEXITCODE)." }
}

$analyticsToolchainProbe = @'
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
try {
    function Resolve-Application([string]$Name) {
        (Get-Command -Name $Name -CommandType Application | Select-Object -First 1).Source
    }

    $node = Resolve-Application 'node'
    $nodeVersion = @(& $node --version)
    if ($LASTEXITCODE -ne 0 -or $nodeVersion.Count -ne 1 -or $nodeVersion[0] -cne 'v26.13.1') {
        throw "Expected Node v26.13.1 at '$node'; got '$nodeVersion' (exit $LASTEXITCODE)."
    }
    $identity = & $node -p 'JSON.stringify({platform:process.platform,arch:process.arch,execPath:process.execPath})'
    if ($LASTEXITCODE -ne 0) { throw "Cannot read Node process identity at '$node'." }
    $runtime = $identity | ConvertFrom-Json
    if ($runtime.platform -cne 'win32' -or $runtime.arch -cne 'x64' -or $runtime.execPath -ine $node) {
        throw "Expected win32/x64 Node at '$node'; got '$identity'."
    }
    Write-Output "local Node $($nodeVersion[0]); $($runtime.platform)/$($runtime.arch); process.execPath=$($runtime.execPath)"

    $cmd = Resolve-Application 'cmd.exe'
    $npm = Resolve-Application 'npm.cmd'
    $npmMatches = @(& (Join-Path (Split-Path -Parent $cmd) 'where.exe') npm.cmd)
    if ($LASTEXITCODE -ne 0 -or $npmMatches.Count -eq 0 -or $npmMatches[0] -ine $npm) {
        throw "npm.cmd resolution differs from '$npm'; first cmd match: '$($npmMatches | Select-Object -First 1)'."
    }
    if ((Join-Path (Split-Path -Parent $npm) 'node.exe') -ine $node) {
        throw "npm.cmd '$npm' is not paired with the checked Node '$node'."
    }
    $npmVersion = @(& $cmd /d /c npm.cmd --version)
    if ($LASTEXITCODE -ne 0 -or $npmVersion.Count -ne 1 -or $npmVersion[0] -cne '11.20.0') {
        throw "Expected npm.cmd 11.20.0 at '$npm'; got '$npmVersion' (exit $LASTEXITCODE)."
    }
    Write-Output "local npm.cmd $($npmVersion[0]); launcher=$npm; cmd.exe=$cmd"
    exit 0
} catch {
    [Console]::Error.WriteLine($_.Exception.Message)
    exit 1
}
'@
$analyticsToolchainArgv = @('-NoProfile','-NonInteractive','-EncodedCommand',
    [Convert]::ToBase64String([Text.Encoding]::Unicode.GetBytes($analyticsToolchainProbe)))

function Confirm-AnalyticsToolchain([string]$Task) {
    Invoke-AnalyticsCheck $Task sanity $analyticsToolchainArgv 'powershell.exe'
}
function Confirm-AnalyticsCode([string]$Task) {
    Confirm-AnalyticsToolchain $Task
    Invoke-AnalyticsCheck $Task sanity @('tests/e2e/analytics/run.mjs','preflight')
    Invoke-AnalyticsCheck $Task lint @('node_modules/eslint/bin/eslint.js','.','--max-warnings=0')
    Invoke-AnalyticsCheck $Task static @('tests/e2e/analytics/run.mjs','scope')
    Invoke-AnalyticsCheck $Task typecheck @('node_modules/typescript/bin/tsc','--noEmit','--incremental','false')
}
```

For **each required command**, verify its current-revision `specs/002-vercel-web-analytics/evidence/<task>-<kind>-NN.json` is `PASS` with exit `0`, correct arguments and matching stdout/stderr hashes. Link each local run to its toolchain `sanity` record: require both exact versions and resolved paths (`process.execPath` and the `npm.cmd` launcher) in stdout and label it local Windows x64. Version/identity checks and declared-engine compatibility are not clean restore, Prisma/native-load, build, browser or application evidence. Require the stated meaningful results, not just the exit code. No stale evidence, absent/skipped required cases, retries masking a failure, or `EXECUTION_ERROR`. Keep wrapper evidence append-only. Use a unique `test-results/analytics-002/<run-id>/` for browser/build artifacts; record source and lock hashes, reference identity where used, case/discovery, engine/viewport, isolation/fonts and artifact hashes with sanitized conclusions. Never record real data, tokens, cookies, full headers or private URLs. Device and screen-reader observations are separate evidence, not wrapper verdicts.

### Local npm registry readiness

After reapproval and reconciliation, use the [Architect's package registry profile](./plan.md#package-registry-access) for every local `npm install` or `npm ci`. From repo root, after exact `Confirm-AnalyticsToolchain` sanity for the task, run `Invoke-AnalyticsNpmRestore` before its first download, including any conditional or independent rerun that actually needs a package restore. Use the same credential-free runner, resolved Node/npm and PATH, public registry, strict SSL, and runner-required CA/proxy settings (including `NODE_USE_SYSTEM_CA`, `NODE_EXTRA_CA_CERTS` and `HTTPS_PROXY` where needed). Leave those variables intact; never print or record values, dump config, load dotenv, use auth/real service credentials or registry overrides, change persistent config, weaken TLS, or elevate. These process-only settings apply to package preparation before egress isolation, not to Playwright browser installs, app/test processes, CI or deployment. No restore is required solely for a rerun.

The only preflight download is `cmd.exe /d /c npm.cmd pack --ignore-scripts --prefer-online --loglevel=http --pack-destination=. https://registry.npmjs.org/@vercel/analytics/-/analytics-2.0.1.tgz https://registry.npmjs.org/typescript/-/typescript-5.9.3.tgz`. Use a runner-owned temp parent outside the checkout (not a link into it). The inner `sanity` record captures the exact command in the new temp working directory; the wrapper keeps JSON and stdout/stderr under the feature evidence directory. The enclosing `sanity` record verifies both named network GET 200 cache misses, nonempty archives, SHA-512 SRI against the pinned baseline TypeScript lock entry, unchanged checkout hashes and verified cleanup. Link both records to the current toolchain evidence. A ping, metadata/cache-only result, different runner, or exit `0` alone does not pass. The pack cache is never used for installation.

```powershell
$analyticsRegistryProbe = @'
$ErrorActionPreference = 'Stop'
$repo = (Get-Location).ProviderPath
$probeRoot = [IO.Path]::GetFullPath((Join-Path ([IO.Path]::GetTempPath()) ('analytics-002-registry-' + [guid]::NewGuid().ToString('N'))))
if ($probeRoot.StartsWith(($repo.TrimEnd('\') + '\'), [StringComparison]::OrdinalIgnoreCase)) { throw 'Registry probe must be outside the checkout.' }
$cacheBefore = [Environment]::GetEnvironmentVariable('NPM_CONFIG_CACHE', 'Process')
$packageFiles = 'package.json','package-lock.json'
$beforeHashes = (Get-FileHash -LiteralPath $packageFiles -Algorithm SHA256).Hash -join ','
$expectedSri = & node -p "JSON.parse(require('node:child_process').execFileSync('git',['--no-pager','show','9ac7ee8793aee21cc4a4b7cf481af0f9961387bf:package-lock.json'],{encoding:'utf8'})).packages['node_modules/typescript'].integrity"
if ($LASTEXITCODE -ne 0 -or $expectedSri -cnotmatch '^sha512-[A-Za-z0-9+/]{86}==$') { throw 'Missing baseline TypeScript SHA-512 integrity.' }
$tarballs = [ordered]@{
  'vercel-analytics-2.0.1.tgz' = 'https://registry.npmjs.org/@vercel/analytics/-/analytics-2.0.1.tgz'
  'typescript-5.9.3.tgz' = 'https://registry.npmjs.org/typescript/-/typescript-5.9.3.tgz'
}
$packArgv = @('/d','/c','npm.cmd','pack','--ignore-scripts','--prefer-online','--loglevel=http','--pack-destination=.') + @($tarballs.Values)
$null = New-Item -ItemType Directory -Path $probeRoot
try {
  [Environment]::SetEnvironmentVariable('NPM_CONFIG_CACHE', (Join-Path $probeRoot 'cache'), 'Process')
  $output = @(& ./scripts/run-check.ps1 -FeaturePath 'specs/002-vercel-web-analytics' -TaskId $task `
    -CheckType sanity -Executable 'cmd.exe' -Arguments $packArgv -WorkingDirectory $probeRoot 6>&1)
  $packExit = $LASTEXITCODE
  $records = @($output | ForEach-Object { if ("$_" -cmatch '^Evidence: (.+\.json)$') { $Matches[1] } })
  if ($records.Count -eq 1) { Write-Output "Registry pack evidence: $($records[0])" }
  if ($packExit -ne 0 -or $records.Count -ne 1) { throw "Registry pack failed (exit $packExit) or has no unique evidence record." }
  $record = [IO.File]::ReadAllText($records[0]) | ConvertFrom-Json
  if ($record.result -cne 'PASS' -or $record.exitCode -ne 0 -or $record.workingDirectory -ine $probeRoot -or
    $record.executable -cne 'cmd.exe' -or ($record.arguments -join ' ') -cne ($packArgv -join ' ')) { throw 'Registry pack evidence mismatch.' }
  $log = foreach ($stream in 'stdout','stderr') {
    $logPath = Join-Path (Split-Path -Parent $records[0]) $record."${stream}File"
    if ((Get-FileHash -LiteralPath $logPath -Algorithm SHA256).Hash -cne $record."${stream}Sha256") { throw 'Registry pack log hash mismatch.' }
    [IO.File]::ReadAllText($logPath)
  }
  foreach ($archive in $tarballs.Keys) {
    $url = $tarballs[$archive]
    $pattern = '(?m)^npm http fetch GET 200 ' + [regex]::Escape($url) + ' \d+ms(?: attempt #\d+)? \(cache miss\)\r?$'
    if (($log -join "`n") -cnotmatch $pattern) { throw "Missing network GET 200 (cache miss) for $url." }
    $file = Get-Item -LiteralPath (Join-Path $probeRoot $archive)
    if ($file.PSIsContainer -or $file.Length -le 0) { throw "Missing or empty archive: $archive." }
    Write-Output "GET 200 (cache miss) $url; $archive $($file.Length) bytes"
  }
  $sha512 = [Security.Cryptography.SHA512]::Create()
  $typescriptArchive = Join-Path $probeRoot 'typescript-5.9.3.tgz'
  try { $actualSri = 'sha512-' + [Convert]::ToBase64String($sha512.ComputeHash([IO.File]::ReadAllBytes($typescriptArchive))) } finally { $sha512.Dispose() }
  if ($actualSri -cne $expectedSri) { throw 'TypeScript probe archive does not match the baseline lock integrity.' }
  Write-Output "TypeScript matches the baseline SRI: $actualSri"
} finally {
  try { [Environment]::SetEnvironmentVariable('NPM_CONFIG_CACHE', $cacheBefore, 'Process') } finally {
    Remove-Item -LiteralPath $probeRoot -Recurse -Force
    if (Test-Path -LiteralPath $probeRoot) { throw 'Registry probe cleanup failed.' }
    if (((Get-FileHash -LiteralPath $packageFiles -Algorithm SHA256).Hash -join ',') -cne $beforeHashes) { throw 'Registry probe changed the manifest or lock.' }
    Write-Output "Owned probe directory, cache and archives removed; unchanged manifest and lock SHA-256 in order: $beforeHashes"
  }
}
'@

function Invoke-AnalyticsNpmRestore([ValidatePattern('^T\d{3}$')][string]$Task, [scriptblock]$Restore) {
  $ErrorActionPreference = 'Stop'
  $profile = @{
    NPM_CONFIG_REGISTRY = 'https://registry.npmjs.org/'
    NPM_CONFIG_STRICT_SSL = 'true'
    NPM_CONFIG_FETCH_RETRIES = '5'
    NPM_CONFIG_FETCH_RETRY_MINTIMEOUT = '20000'
    NPM_CONFIG_FETCH_RETRY_MAXTIMEOUT = '120000'
    NPM_CONFIG_MAXSOCKETS = '4'
  }
  $previous = @{}
  foreach ($name in $profile.Keys) { $previous[$name] = [Environment]::GetEnvironmentVariable($name, 'Process') }
  try {
    foreach ($name in $profile.Keys) { [Environment]::SetEnvironmentVariable($name, $profile[$name], 'Process') }
    $encoded = [Convert]::ToBase64String([Text.Encoding]::Unicode.GetBytes("`$task = '$Task'`n$analyticsRegistryProbe"))
    Invoke-AnalyticsCheck $Task sanity @('-NoProfile','-NonInteractive','-EncodedCommand',$encoded) 'powershell.exe'
    & $Restore
  } finally {
    foreach ($name in $previous.Keys) { [Environment]::SetEnvironmentVariable($name, $previous[$name], 'Process') }
  }
}
```

Keep both sanity records on success or failure. Stop at the first required failure; no later install, restore or validation may proceed past a failed gate. After npm's bounded retries, route `ECONNRESET`, `ETIMEDOUT`, similar network errors, proxy failures and certificate-trust failures to **Human / Environment**, not Developer. Keep pin/lock or other implementation failures distinct. Do not retry whole blocks to mask a failure. After the runner owner corrects the environment, retry only from the earliest failed or invalidated gate, refreshing toolchain and readiness before the first npm restore of that retry session.

## Phase 1: Setup — exact SDK resolution

- [ ] T004 Add and reproduce the official dependency in `package.json` and `package-lock.json`.
  - **Requirements:** FR-016, FR-017; AC-018, AC-026 (dependency prerequisite).
  - **Architecture:** [Baseline and dependency closure](./plan.md#phase-0--baseline-and-dependency-closure), ADR-009.
  - **Depends On:** None; planning approval and the credential-free toolchain are required to execute.
  - **Existing State:** The app/npm lock v3 and postinstall `prisma generate` exist; neither manifest nor lock declares `@vercel/analytics`. No imports or harness are inputs.
  - **Reference Source:** [Official v2.0.1 release metadata](https://registry.npmjs.org/@vercel%2fanalytics/2.0.1) and the [App Router quickstart](https://vercel.com/docs/analytics/quickstart#enable-web-analytics-in-vercel) for package identity, not layout wiring or portal steps.
  - **Files:** `package.json`, `package-lock.json` only.
  - **Work:** First edit `package.json` **runtime `dependencies`** to add `"@vercel/analytics": "2.0.1"` (no range); preserve scripts, overrides and all other entries. After toolchain and registry readiness pass, run `npm install --save-exact @vercel/analytics@2.0.1` under the [local npm registry profile](#local-npm-registry-readiness) to sync resolution and lock. Compare the entire manifest and lock with the pinned baseline; permit only the direct dependency, its lock root entry and the official package entry. Reject unrelated changes, including version/peer/resolution churn; do not hand-edit integrity or accept a regenerated unrelated lock. Clean-restore the reviewed lock via normal `npm ci` in the same profile and resolve `./next`. Do not add any SDK import in this task.
  - **Production Safety Boundary:** Approved public npm registry only, in a clean checkout with no credentials, dotenv, user registry overrides or real service environment. Baseline postinstall generation only, no Prisma service or setup. Keep TLS and repository protections intact.
  - **Pattern Sweep Scope:** On a pin/lock discrepancy compare both manifests' dependency declarations and every pre-existing lock entry against the baseline. Resolve all related deltas before import work.
  - **Validation:** After reapproval and reconciliation, BUILD preflight from repo root runs the exact toolchain probe read-only (`& powershell.exe @analyticsToolchainArgv`); a nonzero exit blocks `Begin`. This is not Developer or Tester evidence. From the prepared checkout after the manifest edit, run the wrapped checks in order; failed toolchain or same-profile registry readiness sanity blocks installation. Inspect the raw diff for unrelated formatting churn as well. npm must identify the exact SDK and existing locked peers; `require.resolve` must point to the installed official Next export. The clean restore must use the lock and verify integrity without changing the checked manifest/lock; keep normal lifecycle scripts and verify the baseline `prisma generate` postinstall and generated declarations.

    ```powershell
    & {
        Confirm-AnalyticsToolchain T004
        Invoke-AnalyticsCheck T004 sanity @('-e',"require('node:assert/strict').equal(require('./package.json').dependencies['@vercel/analytics'],'2.0.1')")
        Invoke-AnalyticsNpmRestore T004 {
            Invoke-AnalyticsCheck T004 sanity @('/d','/c','npm.cmd','install','--save-exact','@vercel/analytics@2.0.1') 'cmd.exe'
            $delta = "const a=require('node:assert/strict'), git=require('node:child_process').execFileSync; const original=f=>JSON.parse(git('git',['--no-pager','show','9ac7ee8793aee21cc4a4b7cf481af0f9961387bf:'+f],{encoding:'utf8'})); const n='@vercel/analytics', k='node_modules/'+n, m=require('./package.json'), l=require('./package-lock.json'), r=l.packages[''].dependencies, e=l.packages[k]; a.equal(m.dependencies[n],'2.0.1'); a.equal(r[n],'2.0.1'); a.equal(e.version,'2.0.1'); a.equal(e.resolved,'https://registry.npmjs.org/@vercel/analytics/-/analytics-2.0.1.tgz'); a.match(e.integrity,/^sha512-[A-Za-z0-9+/]{86}==$/); delete m.dependencies[n]; delete r[n]; delete l.packages[k]; a.deepStrictEqual(m,original('package.json')); a.deepStrictEqual(l,original('package-lock.json')); console.log('Only official 2.0.1 dependency entries changed');"
            Invoke-AnalyticsCheck T004 sanity @('-e',$delta)
            Invoke-AnalyticsCheck T004 sanity @('--no-pager','diff','--check','9ac7ee8793aee21cc4a4b7cf481af0f9961387bf','--','package.json','package-lock.json') 'git'
            Invoke-AnalyticsCheck T004 sanity @('/d','/c','npm.cmd','ci') 'cmd.exe'
            Invoke-AnalyticsCheck T004 sanity @('-e',$delta)
        }
        Invoke-AnalyticsCheck T004 sanity @('/d','/c','npm.cmd','ls','--depth=0','@vercel/analytics','next','react','@playwright/test') 'cmd.exe'
        Invoke-AnalyticsCheck T004 sanity @('-p',"require.resolve('@vercel/analytics/next')")
    }
    ```

  - **Evidence Output:** `T004-sanity-NN` records for the exact local toolchain versions and resolved paths, install, lock/diff, clean restore with Prisma generation and SDK Next export resolution, with manifest/lock identity in the handoff. Link the two registry readiness sanity records (exact pack attempt and verification/cleanup) to that toolchain record. Readiness is not proof of clean restore; resolution is not proof of app wiring.
  - **Handoff Gate:** Only the exact two-file addition is present, all ordered checks pass, postinstall declarations are available, and no application import or other protected change exists. No app integration may start before this gate.

## Phase 2: Foundation — DB-free verification of unchanged stages

- [ ] T005 Create the scoped launcher and Playwright configuration in `tests/e2e/analytics/run.mjs` and `tests/e2e/analytics/playwright.config.ts`.
  - **Requirements:** FR-005, FR-017, FR-019, FR-020; AC-003, AC-022, AC-026 (safe check prerequisites).
  - **Architecture:** [Verification quickstart](./plan.md#verification-quickstart--planned-not-executed), ADR-009.
  - **Depends On:** T004.
  - **Existing State:** Reviewed dependency closure, locked runners, baseline app and wrapper exist. Root Playwright and Vitest configs use DB setup; no focused config or case exists. This task must pass without story/runtime files or case discovery.
  - **Files:** `tests/e2e/analytics/run.mjs`, `tests/e2e/analytics/playwright.config.ts` only.
  - **Work:**
    1. Stage the unchanged candidate or pinned baseline (`git archive` + `tar`) in a fresh owned temp directory with restored `node_modules` linked/junctioned. Allow only `src/`, `public/`, `package.json`, `package-lock.json`, `next.config.ts`, `tsconfig.json`, `tailwind.config.ts`, `postcss.config.js`, `eslint.config.mjs`, `next-env.d.ts`, and `types/`. Exclude dotenv, `.next`, tests and Git metadata; do not replace any route/slot or link the checkout itself. Record staged identity. Spawn with a sanitized allowlisted environment; disable Next telemetry and inherit no Vercel, auth/DB, proxy or Node options. Only for ops preservation, generate an ephemeral local Auth.js key shared in memory with the focused test process, not logged or passed in arguments.
    2. Implement `preflight` (baseline, versions/exact lock, generated declarations, owned temp/link/port, actual managed Chromium launch and bounded ordinary-stage readiness) and `scope` (pinned manifest/lock delta, exact source/test paths, single gated SDK import site; no eager imports/hints, private data inputs to analytics, app transport, runner substitution or changes to protected surfaces). Check present files without requiring successor outputs; keep authorized feature workflow artifacts and generated evidence outside the staged source. Reject unknown CLI profiles and unsafe paths/ports. Pass deliberately invalid **app** config in named negative profiles to the actual app so the launcher cannot make the app gate appear to pass.
    3. Wire `default` and `enabled <chromium|firefox|webkit>` to stage `node node_modules/next/dist/bin/next dev --hostname 127.0.0.1 --port 3919` and invoke `node node_modules/@playwright/test/cli.js test --config tests/e2e/analytics/playwright.config.ts` from repo root with selected projects/cases. Use `*.pw.ts` only, bounded waits, one worker, no retries, no default config/DB hooks or server reuse. Support the scoped `--grep` and headed accessibility repeat below. Use a fresh stage per build-input profile and explicit case selection: ordinary profiles set no app target (including synthetic portal-like config and preservation's off state); positive profiles use only `isolated@http://127.0.0.1:3919`, with test-owned public inputs for default, managed and invalid-config cases. Chromium covers the focused matrix; Firefox and mobile-emulated WebKit select the consent/lifecycle subset without depending on the preservation suite.
    4. Before navigation set up attempt recording ahead of request routing, block service workers, allow only named local app traffic (including owned dev HMR), hold/abort the real SDK's downstream script when requested by a case, and deny unexpected requests/redirects. Fulfill the existing font stylesheet locally or use documented identical fallback; no outbound font fetch. Fail on unexpected attempts even if blocked. Keep only synthetic inputs and sanitized summaries. Fail on occupied port, failed readiness or launch; clean up only owned processes, contexts, profiles and stages on success, failure and interruption.
  - **Human Prerequisite:** Runner owner's actual loopback/egress boundary before validation and independent reruns. If managed Chromium is missing, record `Confirm-AnalyticsToolchain T005` first and restore it with `& $analyticsNode node_modules/@playwright/test/cli.js install chromium` before closing egress; not a global install or a test.
  - **Production Safety Boundary:** No provider or DB service even when a test profile enables analytics. Tests observe the unchanged app; no local collector.
  - **Pattern Sweep Scope:** On a staging, network or scope failure inspect all launcher modes, path/environment allowlists, and browser request/cleanup branches. Correct equivalents in these two files and recheck; route out-of-scope defects to their owner.
  - **Validation:** After creating both files, run the common ordered checks. Require the exact Node/npm and executable sanity before invoking `preflight`. The launcher `preflight` must fail before staging if `process.version` is not `v26.13.1` or `process.platform`/`process.arch` are not `win32`/`x64`; record `process.execPath`, match it to the outer sanity record, and use it for the owned Node children. Verify the pinned baseline, locked dependencies and generated declarations before the temp/link/port, actual launch, staged `/` readiness and complete cleanup checks. `scope` must validate the current protected tree and accepted lock delta. Require zero lint warnings and no type errors.

    ```powershell
    Confirm-AnalyticsCode T005
    ```

  - **Evidence Output:** `T005-{sanity,lint,static,typecheck}-NN`, including the exact local toolchain record and matching launcher Node identity, and recorded isolation, stage identity and teardown. No SDK outcome is claimed yet.
  - **Handoff Gate:** Both scoped files complete; all ordered checks and any sweep pass, stages are unchanged and cleaned up, and no default workflow, protected file or live/DB resource was touched. Story tests can use these inputs without new setup.

## Phase 3: US-001 (P1) — homepage-only real SDK and canonical attribution

**Goal and independent test:** With and without explicit test enablement/opt-in, observe the actual SDK bootstrap/queue, route label, filter and intended view destination on the delivered `/`. AC-004's usable dashboard count remains a separate owner gate.

- [ ] T006 [US1] Implement the guarded integration in `src/app/page.tsx`, `src/components/analytics/HomepageAnalytics.tsx`, `src/lib/analytics/homepage-consent.ts` and `src/lib/analytics/homepage-analytics-policy.ts`, with SDK cases in `tests/e2e/analytics/homepage-analytics.pw.ts`.
  - **Requirements:** FR-001, FR-005, FR-006, FR-009, FR-010, FR-011, FR-016, FR-018, FR-019, FR-020, FR-021, FR-022; AC-001, AC-003, AC-011–AC-014, AC-018, AC-021–AC-024, AC-026 (T007–T009 complete preservation, fault, browser and artifact proof).
  - **Architecture:** [Enablement and destinations](./plan.md#enablement-and-permitted-destinations), [Phase 1 data flow and policy](./plan.md#phase-1--boundaries-enablement-and-data-flow), [UI](./plan.md#ui-and-reference-fidelity), ADR-009.
  - **Depends On:** T005.
  - **Existing State:** Official Next export resolves; guarded staging and local config exist. Baseline `/` renders `HeaderSection` then `HeroSection`; no analytics in any route/layout, no choice state or story cases.
  - **Reference Source:** Pinned homepage/001 spec for unchanged UX; current 002 spec and plan control names and the pinned SDK behavior. Only the space for the new inline UI may shift subsequent sections.
  - **Files:** `src/app/page.tsx`, `src/components/analytics/HomepageAnalytics.tsx`, `src/lib/analytics/homepage-consent.ts`, `src/lib/analytics/homepage-analytics-policy.ts`, `tests/e2e/analytics/homepage-analytics.pw.ts` only.
  - **Work:**
    1. Insert the client island immediately after `HeaderSection` on `/` only, with local Suspense (`null` fallback) around the Next search-param reader, not the page. Omit the island when build-off where possible. Render one normal-flow **Homepage analytics** region explaining optional measurement and unaffected site/pilot access. Provide equally prominent native `type="button"` **Accept analytics** / **Decline analytics**, no preselection, overlay, stickiness, animation, autofocus, scroll lock or trap. Valid saved choices get the small **Analytics choices** disclosure (`aria-expanded`/`aria-controls`, effective state, both actions). Provide visible focus, wrap/adequate hit areas, restore focus only if an explicit action removes the focused choice, and announce not-saved status politely with retry.
    2. Validate explicit build-time `NEXT_PUBLIC_OUEIN_HOMEPAGE_ANALYTICS_TARGET` and exact live `location.origin`: absent/`off`/invalid/mismatch stays off with no UI or observers. Only the prescribed isolated IPv4/port profile outside Vercel; preview/production require matching `NEXT_PUBLIC_VERCEL_ENV` and canonical exact public HTTPS origin with no userinfo, path, query, fragment, wildcard or nonstandard port. No inference from browser capability, portal, `NODE_ENV` or request state. Validate the SDK's literal public `NEXT_PUBLIC_VERCEL_OBSERVABILITY_CLIENT_CONFIG` and `NEXT_PUBLIC_VERCEL_OBSERVABILITY_BASEPATH` **before import**, and recheck origin at mount. Allow native default (absent/empty config or object without analytics), or the documented `analytics` tuple `scriptSrc`/`viewEndpoint`/`eventEndpoint` and optional typed `sessionEndpoint` with exact `script.js`/`view`/`event`/`session` suffixes and one common prefix (`/_vercel/insights` or one opaque noncolliding segment of letters/digits/`_`/`-`). Only absent/empty or literal `/_vercel` legacy base. Reject malformed or incomplete JSON/tuple, mixed endpoints, unknown keys/DSN/auto-track, absolute or protocol-relative URLs, traversal, encoded separators, backslash, whitespace, query/fragment and off-origin document base, with no logging or fallback. Pass `mode="production"` and no endpoint/DSN override; do not rewrite or proxy any provider path.
    3. Preference accepts exactly `localStorage["ouein.homepage-analytics.choice"]` `v1:accept` or `v1:decline` from explicit actions with readback. Treat any `ouein.homepage-analytics.revoked` value in local or tab storage, or unreadable choice/witness, as denial. On an explicit accept keep eligibility closed during save; verify readback and clearance of prior witnesses before opening, and invalidate an unverified positive write. Refuse/withdraw by first closing eligibility and revoking the active generation **synchronously**, including pending import and queued work; latch document refusal and try a tab denial witness. Verify saved decline; on failure try targeted removal of the old grant, then a local denial witness if removal is unconfirmed. Attempt available mutations even if readback fails, retain tab protection while unconfirmed, report the failed save truthfully, and do not clear unrelated storage. Recheck before import, mount and every filter decision; observe relevant `storage`/clear, focus/visibility and `pageshow`. Protect against resuming stale acceptance on recovered access; only fresh verified acceptance lifts known invalidation. A valid remembered choice otherwise works across reload, return and browser sessions.
    4. Use the committed Next route and live same-origin `/` plus a document visit record with a spent bit. A fresh document or real return after departing (including `pageshow.persisted`) is a new visit; hash/safe query, focus, renders, Strict Mode replay, form and review actions are not. Revoke on exit/cleanup, `pagehide` and relevant changes; recheck on `popstate`/`pageshow`. Before import, mount and admission, check ready hydrated Next and live search params: suppress only variants with an empty **effective last decoded value** that can cause v2 to emit `/[key]`. Keep UI/choice intact, allow an unspent view when safe again, never log query keys or change navigation.
    5. Only the eligible island may start `import("@vercel/analytics/next")` from an effect. No SSR SDK, preload/prefetch or eager runtime import. Revalidate the same generation after resolution; use the plan's narrow non-suspending `flushSync` of the resolved SDK child from async completion outside render/effects, so mount/injection cannot trail a revoked gate. Use a stable `beforeSend` per never-reused generation, registered by the real adapter before that generation's page view. Return `null` for stale, inactive, spent, ineligible, non-pageview, malformed, credentialed, off-origin or non-`/` URL inputs. Only admission spends the budget and returns a **new two-field event** `{ type: "pageview", url: <current-origin> + "/" }`. Never spread data from the SDK input or attach query/fragment, referrer, form, credential, identifier, or consent values. On exit/withdrawal cancel app work/listeners and expire callbacks permanently; leave SDK head/globals/queue alone. No application queue, polling, reinjection, retry, replay or telemetry error UI; a permitted request already initiated cannot be recalled.
    6. Add the `default` and `@sdk` Chromium cases against this app. With and without saved accept, absent/`off`/wrong/malformed target or environment (also portal-like inputs alone) and unsafe config must initiate **zero** SDK chunks, bootstrap/delivery, preconnect/preload/prefetch hints or queue commands. Cover malformed JSON, absolute/`//` paths, traversal/encoded separators, mixed or incomplete tuple, unknown keys/DSN/auto-track, disallowed legacy base and off-origin document base. An enabled homepage must also initiate none while choice is unset (including idle/scroll/anchor/form) or refused. Test `?key`, `?key=`, `?key=one&key=` and encoded keys; a change to an unsafe variant while the chunk is pending prevents late bootstrap. `?key=&key=one`, nonempty query and fragments still allow canonical `/` without navigation rewrite. Verify direct and genuine same-document client navigation to `/privacy`/404, footer navigation and Back/Forward, with no off-route controls/attempts; use pinned `window.next.router.push` only in tests, verify changed route content/document identity, not a spoofed URL.
    7. In fresh positive cases exercise real **Accept analytics** with distinct synthetic query/fragment/referrer/identifier inputs. Hold or abort the SDK-initiated same-origin bootstrap for native default `/_vercel/insights/{script.js,view,event}` and one synthetic managed tuple `/_ouein_analytics_test/{script.js,view,event}` via build inputs. Observe SDK identity/version, disabled auto-track, intended view destination via the dataset/default contract and the actual queued `pageview` (`route: "/"`, `path: "/"`) preceded by the filter. In separate fresh cases call SDK-registered filters in observed order with synthetic SDK-shaped events; prove canonical absolute root and `null` for malformed, credentialed, off-origin, non-root, non-pageview and duplicate events, with at most one admission despite dev effect replay. Reading the queue and probing filters are not a send; no replacement provider script, forged SDK global, queue write/clear, bot bypass or fabricated view POST/receipt. Make the ordinary-off and isolated eligible smoke cases selectable for T009's optimized runs.
  - **Human Prerequisite:** Confirmed offline runner for validation; no device, screen reader or platform project prerequisite for coding.
  - **Production Safety Boundary:** Exact allowlisted first-party SDK configuration only. Ordinary browser/SDK metadata is allowed on that path; no intentional extraction/forwarding, full-header capture, changes to auth/validation, credential suppression, or browser privacy bypass.
  - **Pattern Sweep Scope:** On a gate/data defect inspect all enablement, endpoint/path and effective-query cases, import/mount/filter branches, and preference mutation/lifecycle equivalents in these files. Correct all in-scope occurrences and add regressions for affected branches.
  - **Validation:** Use the common checks, then ordinary and `@sdk` proof. No cases from future tasks are needed; verify the planned profiles actually ran. Positive evidence requires the **real** script attempt, queue ordering/attribution, destination and filter result; negatives require zero initiated analytics work, not merely blocked traffic.

    ```powershell
    & {
        Confirm-AnalyticsCode T006
        Invoke-AnalyticsCheck T006 e2e @('tests/e2e/analytics/run.mjs','default')
        Invoke-AnalyticsCheck T006 e2e @('tests/e2e/analytics/run.mjs','enabled','chromium','--grep','@sdk')
    }
    ```

  - **Evidence Output:** `T006-{sanity,lint,static,typecheck,e2e}-NN`, linked to the exact local toolchain sanity, with sanitized target/config, attempt/hint, actual SDK queue/destination and filter results per case. A downstream script attempt and installed filter are not provider execution, delivery or reporting.
  - **Handoff Gate:** All five scoped files and ordered checks pass including both E2E invocations; safe/unsafe config, opt-in and route/data assertions pass with no external networking, no protected changes and complete cleanup. No unresolved pattern defect; independent proof expands the remaining matrix below.

## Phase 4: US-002 (P1) — preserve site, pilot and operations

**Goal and independent test:** Compare the pinned UI and genuine app behavior under off/unset/refused/accepted and slow/failed SDK conditions at both specified sizes; protect existing pilot and ops contracts.

- [ ] T007 [P] [US2] Add preservation and visual evidence in `tests/e2e/analytics/preservation.pw.ts` and the `visual` lane in `tests/e2e/analytics/run.mjs`.
  - **Requirements:** FR-005, FR-006, FR-009, FR-011, FR-018, FR-019, FR-021; AC-007, AC-008, AC-010, AC-011, AC-021, AC-022, AC-026.
  - **Architecture:** [UI/reference fidelity](./plan.md#ui-and-reference-fidelity), [focused evidence matrix](./plan.md#focused-browser-evidence-matrix).
  - **Depends On:** T006.
  - **Existing State:** Pinned public app/assets, unchanged pilot/ops contracts and typed `playwright-core/lib/utilsBundle` PNG helper exist. Guarded integration and launcher exist. No preservation cases or visual mode yet.
  - **Reference Source:** [001 spec and field contract](../001-ouein-marketing-website/spec.md#canonical-pilot-application-field-validation-contract), pinned home and `/privacy`, real form `src/components/form/PilotApplicationForm.tsx` and `src/components/form/usePilotSubmit.ts`, `src/middleware.ts` and `src/lib/auth/session-guards.ts`; PM-022/DEV-008 are historical context, not permission to change the baseline.
  - **Files:** `tests/e2e/analytics/preservation.pw.ts`, `tests/e2e/analytics/run.mjs` (visual lane) only.
  - **Work:**
    1. In `@preservation` cases compare baseline navigation/CTAs/anchors, FAQ, How It Works motion/audio and reduced motion, footer/unchanged `/privacy`, keyboard use and pilot UI across off, undecided, refused, accepted and blocked/slow failure. Hold/abort the real lazy chunk or script without blocking these actions; a later eligible document attempts its own view with no replay or same-visit retry. Check invalid required controls, field-level server feedback, `503` retry with retained fields and `201` success/reset with intercepted responses. Intercept every pilot POST; assert unchanged fields (`name`, `practice`, `email`, `location`, `role`, `volume`, `notes`, `website`, `startedAt`, `submittedAt`), and absent unsupported `phone`, `roleTitle`, consent/ack or analytics values. Exercise distinct synthetic query, fragment, contact/form/patient-like, referrer, credential and identifier markers; verify inputs actually used, no prohibited app-supplied values in SDK handoff/canonical URL, no extra view from pilot actions and no full header capture.
    2. Exercise real middleware on `/ops/applications` and `/api/ops/applications`: no session `401`, wrong synthetic role `403`, allowed synthetic local Auth.js session for the UI, never an auth bypass or app auth change. Forward the denied cases to the real guards; intercept only downstream retrieval and export for the authorized UI with synthetic baseline responses. Verify filters, retry, results and export controls/request contracts, zero analytics off `/`, no DB connection or writes and no claim about persistence/export bytes from stubs.
    3. Implement `visual` using the pinned baseline and unchanged candidate stages. At **1366×768** and **390×844**, capture baseline versus off, prompt open and review-only after each choice using the same engine, viewport/scale, settled fonts/assets, synchronized paused motion/audio and documented identical dev-overlay treatment. Produce full-page and section crops, side-by-sides, aligned PNG diffs, offsets and changed-pixel counts with the existing helper. Align only by measured inline insertion; no blanket mask or unexplained residuals. Verify copy, order, typography, colors, spacing/surfaces/assets, metadata/favicon, header/nav/CTA, responsive geometry, motion and form/error/retry states; no horizontal overflow/obstruction. Document each difference against the exact baseline. Matching offline fallback fonts prove relative preservation only.
    4. Name an enabled Chromium case **accessible choice**, included in `@preservation`. Cover accessible region/purpose, both button names/actions, disclosure role/state, not-saved status in the AX surface, visible focus, Tab/Shift+Tab and Enter/Space, no trap/automatic focus and refocus only on explicit action. Verify baseline tab order apart from added stops on desktop/mobile. Support the headed repeat in T009; AX/keyboard automation is not spoken evidence.
  - **Human Prerequisite:** Confirmed offline runner. Actual assistive technology observation belongs to source acceptance in T009, not this BUILD gate.
  - **Human Acceptance Gate:** Before live work/full release, OUEIN owner explicitly accepts compactness, clarity and unobtrusiveness for the observed revision after paired intended-font captures and AC-010/011 interaction evidence. Correct or separately approve other material differences; no agent or scope-decision substitute.
  - **Production Safety Boundary:** Only synthetic sessions and intercepted downstream pilot/ops data, no actual submissions, DB/export writes, private data collection or weakening of existing auth.
  - **Pattern Sweep Scope:** For a visual/accessibility/field defect compare all affected sections, comparable controls and equivalent fields/states at both sizes with the baseline. For ops verify equivalent access and data-boundary cases. Regress all affected checks; route source corrections back to the owning task.
  - **Validation:** After creating the selected cases and visual lane, run the ordered checks. E2E must cover `@preservation` without needing T008; visual must produce paired diff evidence at both sizes. Require keyboard/AX assertions via the focused cases.

    ```powershell
    & {
        Confirm-AnalyticsCode T007
        Invoke-AnalyticsCheck T007 e2e @('tests/e2e/analytics/run.mjs','enabled','chromium','--grep','@preservation')
        Invoke-AnalyticsCheck T007 visual @('tests/e2e/analytics/run.mjs','visual')
    }
    ```

  - **Evidence Output:** `T007-{sanity,lint,static,typecheck,e2e,visual}-NN`, linked to the exact local toolchain sanity, with per-field/path/access assertions, sanitized failure/recovery, keyboard/AX and per-state/viewport screenshots, differences and counts.
  - **Handoff Gate:** Both files in scope, all named cases and comparisons pass with no unexplained baseline drift, clean teardown and unchanged security/validation; any known deviation is routed for explicit disposition, not self-approved. No provider, real DB, screen-reader speech or owner visual claim.

## Phase 5: US-003 (P1) — remembered choice, refusal and stale-work protection

**Goal and independent test:** Ordinary isolated desktop and mobile browsers operate the real controls; saved choices survive normal reload/return, and neither preference faults nor delayed work can restart against a known refusal. Actual iPhone Safari evidence is completed in independent verification.

- [ ] T008 [P] [US3] Complete consent, lifecycle and browser regression cases in `tests/e2e/analytics/homepage-analytics.pw.ts`.
  - **Requirements:** FR-001, FR-006, FR-009, FR-010, FR-011, FR-021, FR-022; AC-001, AC-008, AC-012–AC-014, AC-024, AC-025, AC-026.
  - **Architecture:** [Phase 1 choice/visit contracts](./plan.md#phase-1--boundaries-enablement-and-data-flow), [focused browser evidence matrix](./plan.md#focused-browser-evidence-matrix), ADR-009.
  - **Depends On:** T006.
  - **Existing State:** Real SDK integration, `default`/`@sdk` cases and focused engine projects exist. No T007 output is needed; select only homepage SDK/choice cases.
  - **Files:** `tests/e2e/analytics/homepage-analytics.pw.ts` only.
  - **Work:**
    1. Add table-driven `@choice` coverage for real accept/decline and both review transitions; reload/return with valid remembered accept and refusal, no re-prompt, view only for acceptance. Across unset/accepted/refused, check direct and real client navigation to excluded routes and eligible return, footer navigation, live pathname before React cleanup, `pagehide`/history, two later eligible visits and no duplicates on hash/safe query/focus/rerender. Record actual BFCache only on observed `pageshow.persisted`; label fresh history loads separately.
    2. Fault only choice/witness browser storage primitives. Exercise absent/clear/malformed/unknown versions, getter/readback failure while eligible, failed write or witness-clear on accept, and recovery without silent rearming. After real saved acceptance, test successful withdrawal, failed decline write with removal available, then failed write/removal with a local denial witness available, then local mutation failure with tab witness available (same-tab reload). Prove old value actually remains where expected and cannot restart after restored access/reload/return. Also fail both stores: stay closed while observable, give not-saved feedback and retry; do not claim persistence after total witness loss. Only a fresh verified acceptance may lift known refusal; no spent-visit resend. Keep fault stimuli away from other storage, SDK and browser protections.
    3. Hold the real lazy chunk, withdraw or leave and release: no late bootstrap. Separately hold the real bootstrap after a real SDK queue exists, withdraw/exit, then reaccept/return in the same document. Read registered filters in queue order without modifying globals. While the newer generation is eligible, the **old** filter must reject a synthetic canonical candidate without spending the newer visit; only the current unspent generation can admit one. Cover slow/aborted dependency and later healthy eligible attempt without any retry or replay. Use bounded barriers, not guessed sleeps. Repeat the ordinary choice/persistence/lifecycle subset in Firefox and mobile-emulated WebKit; no browser-specific eligibility switch.
  - **Human Prerequisite:** Offline runner as above. Record `Confirm-AnalyticsToolchain T008` before any browser restore. Before closing egress restore only missing engines: `& $analyticsNode node_modules/@playwright/test/cli.js install firefox webkit` if both are missing, or that command with only `firefox` or `webkit` if one is missing. Require actual launches in the engine runs; WebKit is not iPhone Safari evidence.
  - **Production Safety Boundary:** Synthetic storage and event inputs only; no mock provider or replaced SDK queue, session credential, or capability-based eligibility.
  - **Pattern Sweep Scope:** On any consent/lifecycle defect inspect all applicable read, write, removal, witness, recovery, pending import, exit and history equivalents. Regress each affected case; route necessary app corrections to T006.
  - **Validation:** Pass the common checks then the selected Chromium suite and both required engine subsets. Require actual browser/version, nonempty named discovery, affirmative and negative assertions including each selective-failure path and old-generation rejection, plus clean teardown.

    ```powershell
    & {
        Confirm-AnalyticsCode T008
        Invoke-AnalyticsCheck T008 e2e @('tests/e2e/analytics/run.mjs','enabled','chromium','--grep','@sdk|@choice')
        Invoke-AnalyticsCheck T008 e2e @('tests/e2e/analytics/run.mjs','enabled','firefox')
        Invoke-AnalyticsCheck T008 e2e @('tests/e2e/analytics/run.mjs','enabled','webkit')
    }
    ```

  - **Evidence Output:** `T008-{sanity,lint,static,typecheck,e2e}-NN`, linked to the exact local toolchain sanity, with engine-scoped consent/visit/fault outcomes, stale-filter and restart counts with observed history type and the total-witness-loss limit.
  - **Handoff Gate:** Only the scoped test file changed; required cases pass in all three engines with correct fault outcomes, no fake positive/escaped requests, no protected changes and teardown. This supplies automated coverage, not physical Safari evidence.

## Phase 6: US-005 (P1) — optimized artifact proof and source handoff

**Goal and independent test:** Reproduce the pinned dependency and actual app evidence, compare default-off and deliberately enabled optimized runtime behavior, and identify exactly where source proof ends.

- [ ] T009 [US5] Complete the `build` and physical-device lanes in `tests/e2e/analytics/run.mjs` and verify the source milestone.
  - **Requirements:** FR-008, FR-016, FR-017, FR-018, FR-019, FR-020, FR-022; AC-003, AC-018, AC-023, AC-025, AC-026, AC-027 and their linked behavior checks.
  - **Architecture:** [Verification quickstart](./plan.md#verification-quickstart--planned-not-executed), [owner handoff and release gates](./plan.md#owner-handoff-rollback-and-release-gates), ADR-009.
  - **Depends On:** T007, T008.
  - **Existing State:** All source, isolated dev cases and paired visual checks exist; baseline and stage handling are available. No built/device lane output, actual iPhone/AT observations or live confirmation is an input to coding.
  - **Files:** `tests/e2e/analytics/run.mjs` (build and device lanes) only.
  - **Work:**
    1. `build` stages the unchanged candidate twice, ordinary with no app target and explicitly enabled at the isolated loopback target. Run `node node_modules/next/dist/bin/next build`, then `node node_modules/next/dist/bin/next start --hostname 127.0.0.1 --port 3919` in each fresh stage. For baseline Prisma initialization only inject a synthetic `DATABASE_URL` targeting a verified closed loopback port into the staged build/start process; no connection, DB service, seed or migration. Keep stages and browser sessions separate. Fail on unexpected DB dependency or egress.
    2. Inspect real HTML/RSC, manifest/eager graph and actual hints/requests. Ordinary output (including remembered acceptance) and enabled ineligible views initiate zero analytics resources/commands; an unfetched lazy chunk existing on disk is allowed. Reuse the focused eligible built smoke to assert one actual SDK page-view proposal, correct canonical filter/destination and no eager load or excluded-route traffic; inspect runtime, not only bundle strings or successful build.
    3. `device` accepts only a literal RFC1918 IPv4 on the approved no-uplink LAN, uses exact isolated origin/port `3919`, binds only that address (not wildcard/DNS), runs real staged Next with no provider, and has bounded ownership/readiness and teardown. Report expected local bootstrap 404, not intake. Preserve the headed **accessible choice** repeat on the isolated Chromium runner. In the handoff cite commands, current-revision evidence and limits, what remains **live unverified**, and the later owner gates below; do not create a competing approval or release record.
  - **Human Prerequisite:** Confirmed offline runner before machine validation. Only after the machine handoff, independent TEST needs an operator with actual iPhone Safari and Safari Web Inspector on the private no-uplink LAN (including no cellular path), and an operator with actual Windows Narrator in headed Chromium. Their absence blocks the affected source-evidence gate, not coding. A real failure is not an environment waiver.
  - **Production Safety Boundary:** Deliberate offline profiles only, no live target, secrets, provider receipt, DB connection or deployment. Do not use emulation, account access, or changed browser protections to claim missing device or delivery evidence.
  - **Pattern Sweep Scope:** On leakage inspect all stage profiles, HTML/RSC/preload and manifest entries, runtime allowlists, launch options and isolation checks; regress the affected commands, and route source/test fixes back to the owning task.
  - **Validation:** After these lanes exist, use the ordered current-revision chain below. Require full selected Chromium cases and the Firefox/WebKit subsets, visual comparisons, then both build/start profiles with actual off/eligible observations. Independent TEST adds interactive observations below; no early phone/AT requirement.

    ```powershell
    & {
        Confirm-AnalyticsCode T009
        Invoke-AnalyticsCheck T009 e2e @('tests/e2e/analytics/run.mjs','default')
        Invoke-AnalyticsCheck T009 e2e @('tests/e2e/analytics/run.mjs','enabled','chromium')
        Invoke-AnalyticsCheck T009 e2e @('tests/e2e/analytics/run.mjs','enabled','firefox')
        Invoke-AnalyticsCheck T009 e2e @('tests/e2e/analytics/run.mjs','enabled','webkit')
        Invoke-AnalyticsCheck T009 visual @('tests/e2e/analytics/run.mjs','visual')
        Invoke-AnalyticsCheck T009 build @('tests/e2e/analytics/run.mjs','build')
    }
    ```

    **Independent TEST, repo root, same reviewed revision:** Run `Confirm-AnalyticsToolchain T009` first in each interactive session, then use the recorded `$analyticsNode`. Run `& $analyticsNode tests/e2e/analytics/run.mjs device <literal-private-ip>` (substitute only the controlled LAN address). With a fresh iPhone Safari test profile/origin verify decline and accept, both remembered through normal reload/leave/return, review/change/withdraw with future analytics off, and an actual first-party script attempt/queue only when eligible. Record model, iOS/Safari/settings, exact observed states and expected local 404; never substitute Playwright WebKit. Run `& $analyticsNode tests/e2e/analytics/run.mjs enabled chromium --headed --grep "accessible choice"` for the keyboard and Narrator repeat; record actual purpose, choices, disclosure state, focus and not-saved announcements. Link both observations to the run/revision and its local toolchain sanity and clean up the owned stages; human observations are not deterministic `PASS` records.
  - **Evidence Output:** `T009-{sanity,lint,static,typecheck,e2e,visual,build}-NN`, linked to the exact local toolchain sanity, with sanitized bundle/runtime and SDK boundary artifacts, reproduction details, and linked independent device and speech observations before source acceptance. No dashboard or intake inference.
  - **Handoff Gate:** For BUILD → TEST, the scoped launcher works, the entire ordered machine chain passes on this implementation (including case discovery, clean build/start, real positive and zero-work negatives), protections remain intact and teardown is complete. For independent TEST and source acceptance require the linked actual iPhone and screen-reader observations, independent verification/review and the source gate below. A missing human observation does not invalidate a valid machine handoff, but cannot pass source acceptance.

## Phase 7: Cross-cutting acceptance and release gates

These are gate checks on the planned work, not additional local implementation tasks.

1. **Source acceptance — Orchestrator, independent Tester and Reviewer:** Require current T004–T009 evidence and independent testing/review, including actual iPhone Safari and spoken screen-reader evidence, under AC-018/026/027 and linked behavior checks. Record the pinned dependency, real bootstrap attempt, queue/filter and destination evidence, and no ineligible attempts. That proves the app path, **not** target script semantics, provider ingestion or native counts. The source remains off by default; no live authorization or `AWAITING_MERGE`.
2. **Before live work — OUEIN owner and platform owner:** Show the owner stabilized intended-font side-by-sides of the 001 baseline and prompt/review-only at **1366×768** and **390×844**, paired with AC-010/011. Require explicit acceptance of compactness, clarity and unobtrusiveness, and explicit approval of any other material deviation. Resolve privacy/legal/disclosures, provider handling of ordinary metadata/derived identifiers, access, costs and retention as applicable; no analytics policy copy edit in this scope. The platform owner alone creates the project, arranges least-privilege dashboard access, configures portal/deployment and, with the app **off**, checks the actual build's managed first-party tuple, route ownership and absence of unrelated redirects or secondary destinations, plus SDK bootstrap/queue/filter/no-auto-track semantics and FR-018/019 source evidence (SC-010). Incompatible or unverified configuration stays off. Portal enablement is not activation: only explicit authorization for the named project/environment/origin/revision allows the owner to set the build-frozen target and deploy that enabled artifact.
3. **Live proof and rollback — platform owner only:** On the separately authorized deployment, use controlled synthetic ordinary-browser visits: no-choice, refusal and `/privacy`/excluded routes initiate no analytics; eligible `/` uses only native first-party script/view with canonical app data; withdrawal stops further traffic. Observe sanitized destination/method/delivery and have the human confirm at least one attributable native homepage **Page View** visible to authorized staff in the intended dashboard, recording target/environment/revision/window (AC-004). No replay, custom event or bot evasion; for delayed reporting verify a later eligible visit. Preview/staging do not prove production. On unsafe config, unexpected destination, filter regression or incident, clear the target and rebuild/redeploy off; the owner can disable portal intake/retire enabled deployments to contain open clients. Verify off on reload and continuity of site/pilot/ops; no claim that an emitted view was recalled or deleted.
4. **Full release — Orchestrator:** All applicable tasks reviewed, current CI (approval gate, build/lint, audit and redacted secret scan), constitution DoD and human PR review, no unresolved material baseline deviation or data/security finding, explicit owner visual acceptance, resolved rollout prerequisites, authorized first-party target and AC-004 confirmed dashboard evidence. Keep pre-merge while any required gate is unmet. Honor PR/staging flow and separate production authorization/evidence. No live activity is assigned to repository agents by this list.

## Dependencies, strategy and traceability

**Execution graph:** `T004 → T005 → T006 → {T007, T008} → T009`. T004 is first after approval; T005 supplies the test infrastructure for T006's first real vertical slice. US-002 checks preservation independently of US-003's extended matrix. After T006, T007 can work on preservation/visual while T008 works on homepage cases (disjoint files and selected cases); use separate isolated checkouts/runners for concurrent proof or serialize the fixed-port runs. No same-worktree parallel execution or change to Orchestrator routing. US-001's implementation and US-005's integrated artifact verification stay sequential at their dependencies. The source MVP is the real guarded SDK slice plus all required continuity, choice and artifact/device evidence; it is not an offline mock or a live deployment.

| Requirement / acceptance | Task or gate and evidence | Disposition |
|---|---|---|
| FR-001, FR-010, FR-018, FR-019 / AC-001, AC-012, AC-013, AC-021, AC-022 | T006 actual bootstrap/queue/filter, canonical route and same-origin config; T007 synthetic pilot/app-data comparison; T008 off-route and stale-work tests; T009 optimized smoke | SC-009 app proof; SC-010 also requires owner target check |
| FR-020 / AC-003, AC-023 | T005 isolated stage/unchanged defaults; T006 wrong/absent/unsafe target and portal-like negatives; T009 default production output, owner gate 2 | No authorized target or live request from source evidence |
| FR-005, FR-006 / AC-007, AC-008, AC-010 | T007 baseline property comparison, real UI/access and intercepted pilot/ops, stalled/failed SDK and later eligible view; T008 no replay | SC-005, exact baseline apart from choice UI; owner gate 2 |
| FR-009, FR-011, FR-021 / AC-011, AC-014, AC-024 | T006 controls/preference implementation; T007 desktop/mobile, focus and AX; T008 storage/fault/reload and withdrawal; T009 spoken evidence | SC-004/005; no persistence claim after total loss of all witnesses |
| FR-022 / AC-025 | T008 Chromium/Firefox/WebKit subset evidence; T009 physical iPhone Safari on isolated LAN | SC-004; emulation alone cannot pass |
| FR-016, FR-017 / AC-018, AC-026, AC-027 | T004 exact restore/resolve; T005 scoped checks; T006–T008 real app matrix; T009 full unmodified artifact proof and reproducible handoff | SC-008; source gate 1, **live unverified** |
| FR-002, FR-008 / AC-004 | Gates 2–4: separately authorized first-party setup, native network observation and dashboard confirmation by owners | SC-003/010; not executable source tasks |

| Architecture element | Baseline / creation task | First consumer or proof |
|---|---|---|
| Git baseline, npm/Next/React, lint/types, Prisma declarations, wrapper | Existing; T004 clean restore | T004 sanity; T005 staged preflight/scope; no new infrastructure or migrations |
| Official `@vercel/analytics@2.0.1` and `./next` | T004, proposed ADR-009 | T006 guarded runtime import only; T009 emitted/runtime proof |
| Staging, separate Playwright projects, closed egress and evidence | T005; runner-owner boundary for execution | T005 readiness, then T006 cases; T008 restores missing browser binaries only |
| Build target/config policy, UI, preference and per-visit/filter lifecycle | T006; origin-local choice/witnesses, no server storage | T006 real SDK/app proof; T007/T008 independent matrices; T009 built/device checks |
| Exact public/ops/pilot baseline, PNG and auth contracts | Pinned tree / locked tooling, read-only | T007 comparisons, real guards and intercepted downstream data; T009 repeats |
| Build and device lane, actual device/AT evidence | T009 machine lane; independent TEST observation after handoff | Source acceptance gate 1 |
| Live first-party bootstrap/intake, access/reporting and rollback | Future human-owned, gates 2–3; no app analytics store | Gate 4; separately authorized project/environment/origin/revision |
