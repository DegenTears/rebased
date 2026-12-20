# legacy-limited

PowerShell runner for building and maintaining an audio library manifest.

## Prerequisites

- Windows PowerShell or PowerShell 7.
- Python available as `python` on `PATH`, or pass a different executable with `-PythonExe`.
- A `build_manifest.py` script. By default, the runner expects it at `<LibraryRoot>\build_manifest.py`; use `-ScriptPath` to override this.
- Audio files under `<LibraryRoot>\raw`.

The Python builder is not included in this repository because its source was not provided. It must accept the source directory and `-o <manifest path>` arguments, and write JSON fields `total_files`, `unique_hashes`, and `schema_version` for the summary logged by the runner.

## Run manually

```powershell
.\Invoke-AudioManifest.ps1 -LibraryRoot "D:\AudioLibrary"
```

Optional parameters:

```powershell
.\Invoke-AudioManifest.ps1 `
    -LibraryRoot "D:\AudioLibrary" `
    -PythonExe "C:\Python312\python.exe" `
    -ScriptPath "D:\Tools\build_manifest.py" `
    -RetentionDays 30
```

The manifest is written to `<LibraryRoot>\_catalog\manifest.json`; timestamped logs are stored in `<LibraryRoot>\_catalog\logs`. Set `-RetentionDays 0` to disable log pruning.

## Schedule daily at 02:00

Run in an elevated PowerShell session:

```powershell
$action = New-ScheduledTaskAction `
    -Execute "powershell.exe" `
    -Argument '-NoProfile -NonInteractive -ExecutionPolicy Bypass -File "C:\AudioLibrary\Invoke-AudioManifest.ps1" -LibraryRoot "C:\AudioLibrary"'

$trigger = New-ScheduledTaskTrigger -Daily -At 02:00AM

Register-ScheduledTask `
    -TaskName "AudioInventoryManifest" `
    -Action $action `
    -Trigger $trigger `
    -Description "Build daily audio catalog manifest"
```

## Review note

The runner currently treats a successful Python exit as success even when no manifest was produced. If an older `manifest.json` already exists, it can read and report that stale file as if it were the latest result. Consider making the builder write to a temporary output and promoting it only after successful validation, or adding explicit freshness validation.
