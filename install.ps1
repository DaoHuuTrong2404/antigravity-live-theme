$ErrorActionPreference = 'Stop'

try {
    [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12 -bor [Net.SecurityProtocolType]::Tls13
} catch {
    [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
}

Write-Host "================================================================" -ForegroundColor Cyan
Write-Host "  ANTIGRAVITY LIVE THEME + 6-STAGE BOOT INTRO & SFX (1-COMMAND)" -ForegroundColor Cyan
Write-Host "================================================================" -ForegroundColor Cyan

$SkillDir = Join-Path $HOME '.gemini\config\skills\antigravity-custom-theme'
$PidFile = Join-Path $SkillDir 'daemon.pid'

if (Test-Path $PidFile) {
    $oldPidText = (Get-Content $PidFile -ErrorAction SilentlyContinue | Select-Object -First 1)
    $oldPid = 0
    if ([int]::TryParse(($oldPidText -as [string]), [ref]$oldPid) -and $oldPid -gt 0) {
        $proc = Get-Process -Id $oldPid -ErrorAction SilentlyContinue
        if ($proc -and $proc.ProcessName -eq 'node') {
            Write-Host "[1/4] Stopping previous theme daemon (PID $oldPid)..." -ForegroundColor Yellow
            Stop-Process -Id $oldPid -Force -ErrorAction SilentlyContinue
            Start-Sleep -Milliseconds 350
        }
    }
    Remove-Item $PidFile -Force -ErrorAction SilentlyContinue
}

$TempZip = Join-Path $env:TEMP ("agy_live_theme_" + [Guid]::NewGuid().ToString("N") + ".zip")
$TempExtract = Join-Path $env:TEMP ("agy_live_theme_ext_" + [Guid]::NewGuid().ToString("N"))

try {
    $ZipUrl = 'https://github.com/DaoHuuTrong2404/antigravity-live-theme/archive/refs/heads/main.zip'
    Write-Host "[2/4] Downloading Antigravity Live Theme + Intro & SFX..." -ForegroundColor Cyan
    Invoke-WebRequest -Uri $ZipUrl -OutFile $TempZip -UseBasicParsing

    Write-Host "[3/4] Installing into $SkillDir ..." -ForegroundColor Cyan
    Expand-Archive -Path $TempZip -DestinationPath $TempExtract -Force
    $RepoRoot = Get-ChildItem -Path $TempExtract -Directory | Select-Object -First 1
    if (-not $RepoRoot) {
        throw "Failed to locate extracted repository folder."
    }

    New-Item -ItemType Directory -Force -Path $SkillDir | Out-Null
    foreach ($sub in @('daemon', 'dist', 'engine', 'references', 'scripts', 'themes')) {
        $srcSub = Join-Path $RepoRoot.FullName $sub
        $dstSub = Join-Path $SkillDir $sub
        if (Test-Path $srcSub) {
            if (Test-Path $dstSub) { Remove-Item -Recurse -Force $dstSub }
            Copy-Item -Recurse -Force $srcSub $dstSub
        }
    }
    foreach ($file in @('SKILL.md', 'README.md', 'LICENSE', '.gitignore', 'CAI-DAT-1-CHAM.bat', 'GO-CAI-DAT.bat', 'install.ps1')) {
        $srcFile = Join-Path $RepoRoot.FullName $file
        if (Test-Path $srcFile) {
            Copy-Item -Force $srcFile (Join-Path $SkillDir $file)
        }
    }

    Write-Host "[4/4] Enabling Intro + SFX, patching shortcuts & relaunching Antigravity..." -ForegroundColor Cyan
    $InstallWin = Join-Path $SkillDir 'scripts\install-win.ps1'
    & powershell -NoProfile -ExecutionPolicy Bypass -File $InstallWin -Relaunch -EnableIntroSfx
    if ($LASTEXITCODE -ne 0) {
        throw "install-win.ps1 failed with exit code $LASTEXITCODE"
    }
} finally {
    Remove-Item $TempZip -Force -ErrorAction SilentlyContinue
    Remove-Item $TempExtract -Recurse -Force -ErrorAction SilentlyContinue
}
