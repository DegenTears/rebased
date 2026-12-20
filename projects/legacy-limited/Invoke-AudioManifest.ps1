[CmdletBinding()]
param(
    [Parameter(Mandatory = $false)]
    [string]$LibraryRoot = "C:\AudioLibrary",

    [Parameter(Mandatory = $false)]
    [string]$PythonExe = "python",

    [Parameter(Mandatory = $false)]
    [string]$ScriptPath = "",

    [Parameter(Mandatory = $false)]
    [int]$RetentionDays = 30
)

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

if ([string]::IsNullOrWhiteSpace($ScriptPath)) {
    $ScriptPath = Join-Path $LibraryRoot "build_manifest.py"
}

$AudioDir     = Join-Path $LibraryRoot "raw"
$CatalogDir   = Join-Path $LibraryRoot "_catalog"
$ManifestPath = Join-Path $CatalogDir "manifest.json"
$LogDir       = Join-Path $CatalogDir "logs"
$Timestamp    = Get-Date -Format "yyyy-MM-dd_HH-mm-ss"
$LogPath      = Join-Path $LogDir "manifest_$Timestamp.log"

New-Item -ItemType Directory -Path $LogDir -Force | Out-Null

function Write-Log {
    param([string]$Message, [string]$Level = "INFO")
    $line = "[{0}] [{1}] {2}" -f (Get-Date -Format "yyyy-MM-dd HH:mm:ss"), $Level, $Message
    Add-Content -Path $LogPath -Value $line -Encoding UTF8
    Write-Output $line
}

$stopwatch = [System.Diagnostics.Stopwatch]::StartNew()
Write-Log "Starting audio inventory run."
Write-Log "AudioDir:     $AudioDir"
Write-Log "ManifestPath: $ManifestPath"

try {
    if (-not (Test-Path -LiteralPath $ScriptPath -PathType Leaf)) {
        throw "Script not found at '$ScriptPath'."
    }
    if (-not (Test-Path -LiteralPath $AudioDir -PathType Container)) {
        throw "Audio source directory not found at '$AudioDir'."
    }

    $outputLines = & $PythonExe $ScriptPath $AudioDir -o $ManifestPath 2>&1
    $exitCode = $LASTEXITCODE

    foreach ($entry in @($outputLines)) {
        Write-Log ($entry.ToString())
    }

    if ($exitCode -ne 0) {
        throw "build_manifest.py exited with code $exitCode."
    }

    if (Test-Path -LiteralPath $ManifestPath -PathType Leaf) {
        $manifest = Get-Content -LiteralPath $ManifestPath -Raw -Encoding UTF8 | ConvertFrom-Json
        Write-Log ("Summary: total_files={0}, unique_hashes={1}, schema_version={2}" -f `
            $manifest.total_files, $manifest.unique_hashes, $manifest.schema_version)
    }

    if ($RetentionDays -gt 0) {
        $cutoff = (Get-Date).AddDays(-$RetentionDays)
        $oldLogs = Get-ChildItem -LiteralPath $LogDir -Filter "manifest_*.log" -File -ErrorAction SilentlyContinue |
            Where-Object { $_.LastWriteTime -lt $cutoff }
        foreach ($old in $oldLogs) {
            Remove-Item -LiteralPath $old.FullName -Force
            Write-Log "Pruned old log: $($old.Name)"
        }
    }

    $stopwatch.Stop()
    Write-Log ("Completed successfully in {0:N2}s." -f $stopwatch.Elapsed.TotalSeconds)
    exit 0
}
catch {
    $stopwatch.Stop()
    Write-Log $_.Exception.Message "ERROR"
    Write-Log ("Failed after {0:N2}s." -f $stopwatch.Elapsed.TotalSeconds) "ERROR"
    exit 1
}
