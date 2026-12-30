[CmdletBinding(SupportsShouldProcess = $true)]
param(
    [string]$DshHome = (Join-Path $env:USERPROFILE '.dsh'),
    [switch]$InstallAgentsMd,
    [switch]$SkipBackup
)

$ErrorActionPreference = 'Stop'

$repoRoot = Split-Path -Parent $PSScriptRoot
$skillsSource = Join-Path $repoRoot 'skills'
$binSource = Join-Path $repoRoot 'bin\firecrawl-local.cmd'
$agentsSource = Join-Path $repoRoot 'config\dsh-AGENTS.md'
$mcpPatchSource = Join-Path $repoRoot 'config\mcp-firecrawl-local.patch.yml'

if (-not (Test-Path -LiteralPath $skillsSource)) {
    throw "Skills directory not found at $skillsSource"
}

$skillsTarget = Join-Path $DshHome 'skills'
$binTargetDir = Join-Path $DshHome 'bin'
$timestamp = Get-Date -Format 'yyyyMMdd-HHmmss'
$backupRoot = Join-Path $skillsTarget ".flow-backups\pre-repo-install-$timestamp"

New-Item -ItemType Directory -Path $skillsTarget, $binTargetDir -Force | Out-Null

$skillDirs = Get-ChildItem -LiteralPath $skillsSource -Directory
foreach ($dir in $skillDirs) {
    $destSkill = Join-Path $skillsTarget $dir.Name
    if ((Test-Path -LiteralPath $destSkill) -and (-not $SkipBackup)) {
        New-Item -ItemType Directory -Path $backupRoot -Force | Out-Null
        $backupDest = Join-Path $backupRoot $dir.Name
        if ($PSCmdlet.ShouldProcess($backupDest, "Backup existing skill $($dir.Name)")) {
            Copy-Item -LiteralPath $destSkill -Destination $backupDest -Recurse -Force
        }
    }

    if ($PSCmdlet.ShouldProcess($destSkill, "Install skill $($dir.Name)")) {
        New-Item -ItemType Directory -Path $destSkill -Force | Out-Null
        Get-ChildItem -LiteralPath $dir.FullName -Recurse -File | ForEach-Object {
            $rel = $_.FullName.Substring($dir.FullName.Length + 1)
            $outFile = Join-Path $destSkill $rel
            $outParent = Split-Path -Parent $outFile
            if (-not (Test-Path -LiteralPath $outParent)) {
                New-Item -ItemType Directory -Path $outParent -Force | Out-Null
            }
            Copy-Item -LiteralPath $_.FullName -Destination $outFile -Force
        }
    }
}

if (Test-Path -LiteralPath $binSource) {
    $binDest = Join-Path $binTargetDir 'firecrawl-local.cmd'
    if ($PSCmdlet.ShouldProcess($binDest, 'Install firecrawl-local.cmd shim')) {
        Copy-Item -LiteralPath $binSource -Destination $binDest -Force
    }
}

if ($InstallAgentsMd -and (Test-Path -LiteralPath $agentsSource)) {
    $agentsDest = Join-Path $DshHome 'AGENTS.md'
    if ((Test-Path -LiteralPath $agentsDest) -and (-not $SkipBackup)) {
        Copy-Item -LiteralPath $agentsDest -Destination (Join-Path $DshHome "AGENTS.md.bak-$timestamp") -Force
    }
    if ($PSCmdlet.ShouldProcess($agentsDest, 'Install DSH AGENTS.md')) {
        Copy-Item -LiteralPath $agentsSource -Destination $agentsDest -Force
    }
}

Write-Host ''
Write-Host "Installed $($skillDirs.Count) DSH bug bounty skills into: $skillsTarget" -ForegroundColor Green
if (-not $SkipBackup -and (Test-Path -LiteralPath $backupRoot)) {
    Write-Host "Backups saved to: $backupRoot" -ForegroundColor DarkGray
}
Write-Host ''
Write-Host 'Next manual checks (kept non-destructive by default):' -ForegroundColor Cyan
Write-Host "  1. Review and append $mcpPatchSource into $DshHome\profiles\web\cordis.patch.yml if not already configured."
Write-Host "  2. Review $agentsSource and pass -InstallAgentsMd if you want to overwrite $DshHome\AGENTS.md."
Write-Host '  3. Ensure firecrawl-local binary exists inside WSL Ubuntu-24.04 at /home/yuri/.local/bin/firecrawl-local.'
Write-Host '  4. Run the standalone checks inside bugbounty-ops/ before starting a campaign.'
