[CmdletBinding(SupportsShouldProcess = $true)]
param(
    [string]$DshHome = (Join-Path $env:USERPROFILE '.dsh'),
    [string]$ArchiveRoot = (Join-Path $env:USERPROFILE '.dsh-archive'),
    [int]$ShadowRetentionDays = 7,
    [int]$StorageRetentionDays = 30,
    [int]$LogRetentionDays = 7,
    [int]$SessionWarnMB = 40,
    [int]$ShadowWarnFiles = 5000,
    [switch]$Archive
)

$ErrorActionPreference = 'Stop'

function Get-DirStats([string]$Dir) {
    if (-not (Test-Path -LiteralPath $Dir)) {
        return [PSCustomObject]@{ Files = 0; MB = 0.0 }
    }
    $files = Get-ChildItem -LiteralPath $Dir -Recurse -File -ErrorAction SilentlyContinue
    $bytes = ($files | Measure-Object Length -Sum).Sum
    return [PSCustomObject]@{
        Files = $files.Count
        MB = [Math]::Round(($bytes / 1MB), 2)
    }
}

$dshVer = (& dsh --version 2>&1 | Out-String).Trim()
$nodeVer = (& node -v 2>&1 | Out-String).Trim()

$shadowStats = Get-DirStats (Join-Path $DshHome 'compaction-spine\shadow')
$sessStats = Get-DirStats (Join-Path $DshHome 'sessions')
$storStats = Get-DirStats (Join-Path $DshHome 'storages')
$logStats = Get-DirStats (Join-Path $DshHome 'logs')
$skillDirs = @(Get-ChildItem -LiteralPath (Join-Path $DshHome 'skills') -Directory -ErrorAction SilentlyContinue)

Write-Host "=== DSH Healthcheck ===" -ForegroundColor Cyan
Write-Host ("Runtime  : dsh {0} | node {1}" -f $dshVer, $nodeVer)
Write-Host ("Sessions : {0} files | {1} MB" -f $sessStats.Files, $sessStats.MB)
Write-Host ("Shadows  : {0} files | {1} MB" -f $shadowStats.Files, $shadowStats.MB)
Write-Host ("Storages : {0} files | {1} MB" -f $storStats.Files, $storStats.MB)
Write-Host ("Logs     : {0} files | {1} MB" -f $logStats.Files, $logStats.MB)
Write-Host ("Skills   : {0} active directories" -f $skillDirs.Count)

$warnings = @()
if ($shadowStats.Files -ge $ShadowWarnFiles) {
    $warnings += "compaction-spine/shadow has $($shadowStats.Files) files (>= $ShadowWarnFiles) — run with -Archive while DSH Web is stopped."
}
if ($sessStats.MB -ge $SessionWarnMB) {
    $warnings += "sessions/ is $($sessStats.MB) MB (>= $SessionWarnMB MB) — start clean per-stage sessions and archive cold ones."
}
if (Test-Path -LiteralPath (Join-Path $DshHome 'skills\.flow-backups')) {
    $warnings += "skills/.flow-backups exists inside active skills directory — move it to backups/."
}

$orphans = @()
Get-CimInstance Win32_Process -Filter "Name='node.exe'" -ErrorAction SilentlyContinue | ForEach-Object {
    $cmd = [string]$_.CommandLine
    if ($cmd -match 'engagements\\[^\\]+\\artifacts\\') {
        $orphans += "PID=$($_.ProcessId) :: $($cmd.Substring(0, [Math]::Min(140, $cmd.Length)))"
    }
}
if ($orphans.Count -gt 0) {
    $warnings += "Found $($orphans.Count) engagement helper node process(es) still running: $($orphans -join '; ')"
}

if ($warnings.Count -gt 0) {
    Write-Host ""
    Write-Host "Warnings:" -ForegroundColor Yellow
    foreach ($w in $warnings) { Write-Host "  - $w" -ForegroundColor Yellow }
} else {
    Write-Host ""
    Write-Host "Health: CLEAN (all thresholds within target bounds)." -ForegroundColor Green
}

if (-not $Archive) {
    exit 0
}

$dshRunning = @(Get-CimInstance Win32_Process -Filter "Name='node.exe'" -ErrorAction SilentlyContinue | Where-Object {
    [string]$_.CommandLine -match '@deepseek-ai\\dsh\\lib\\bin\.js\s+web'
})
if ($dshRunning.Count -gt 0) {
    throw "Refusing to rotate while DSH Web is running (PID=$($dshRunning[0].ProcessId)). Stop DSH Web first."
}

$stamp = Get-Date -Format 'yyyy-MM-dd-HHmmss'
$dest = Join-Path $ArchiveRoot "health-rotate-$stamp"
New-Item -ItemType Directory -Path "$dest\storages", "$dest\logs" -Force | Out-Null

$shadowDir = Join-Path $DshHome 'compaction-spine\shadow'
if ((Test-Path -LiteralPath $shadowDir) -and $shadowStats.Files -ge $ShadowWarnFiles) {
    if ($PSCmdlet.ShouldProcess($shadowDir, "Atomically archive compaction-spine/shadow ($($shadowStats.Files) files)")) {
        Move-Item -LiteralPath $shadowDir -Destination (Join-Path $dest 'compaction-spine-shadow') -Force
        New-Item -ItemType Directory -Path $shadowDir -Force | Out-Null
    }
}

$cutStor = (Get-Date).AddDays(-$StorageRetentionDays)
$storDir = Join-Path $DshHome 'storages'
if (Test-Path -LiteralPath $storDir) {
    Get-ChildItem -LiteralPath $storDir -Recurse -File -ErrorAction SilentlyContinue |
        Where-Object { $_.LastWriteTime -lt $cutStor } | ForEach-Object {
            $rel = $_.FullName.Substring($storDir.Length + 1)
            $outFile = Join-Path "$dest\storages" $rel
            $par = Split-Path -Parent $outFile
            if (-not (Test-Path -LiteralPath $par)) { New-Item -ItemType Directory -Path $par -Force | Out-Null }
            if ($PSCmdlet.ShouldProcess($_.FullName, "Archive old storage file")) {
                Move-Item -LiteralPath $_.FullName -Destination $outFile -Force
            }
        }
}

$cutLog = (Get-Date).AddDays(-$LogRetentionDays)
$logDir = Join-Path $DshHome 'logs'
if (Test-Path -LiteralPath $logDir) {
    Get-ChildItem -LiteralPath $logDir -File -ErrorAction SilentlyContinue |
        Where-Object { $_.LastWriteTime -lt $cutLog } | ForEach-Object {
            if ($PSCmdlet.ShouldProcess($_.FullName, "Archive old log file")) {
                Move-Item -LiteralPath $_.FullName -Destination "$dest\logs\" -Force
            }
        }
}

Write-Host "Archive rotation complete: $dest" -ForegroundColor Green
