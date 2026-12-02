$zip15Path = "c:\Users\Achariya\Desktop\div-15.zip"
if (Test-Path $zip15Path) { Remove-Item $zip15Path -Force }

Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem

$zip = [System.IO.Compression.ZipFile]::Open($zip15Path, [System.IO.Compression.ZipArchiveMode]::Create)

$sourceDir = "c:\Users\Achariya\Desktop\div-15\div-7"
$excludeDirs = @('node_modules', '.git', '.vscode', 'scratch', '.next')

# 1. Add root directory entry
$zip.CreateEntry("div-7/") | Out-Null

# 2. Add all subdirectories
$dirs = Get-ChildItem -Path $sourceDir -Recurse -Directory | Where-Object {
    $rel = $_.FullName.Substring($sourceDir.Length + 1)
    $parts = $rel.Split([System.IO.Path]::DirectorySeparatorChar)
    $skip = $false
    foreach ($ex in $excludeDirs) {
        if ($parts -contains $ex) { $skip = $true; break }
    }
    -not $skip
}

foreach ($d in $dirs) {
    $relPath = $d.FullName.Substring($sourceDir.Length + 1).Replace('\', '/')
    $zip.CreateEntry("div-7/$relPath/") | Out-Null
}

# 3. Add all files
$files = Get-ChildItem -Path $sourceDir -Recurse -File | Where-Object {
    $rel = $_.FullName.Substring($sourceDir.Length + 1)
    $parts = $rel.Split([System.IO.Path]::DirectorySeparatorChar)
    $skip = $false
    foreach ($ex in $excludeDirs) {
        if ($parts -contains $ex) { $skip = $true; break }
    }
    if ($_.Extension -eq '.zip' -or $_.Extension -eq '.log') { $skip = $true }
    -not $skip
}

foreach ($file in $files) {
    $relPath = $file.FullName.Substring($sourceDir.Length + 1).Replace('\', '/')
    $entryName = "div-7/$relPath"
    [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip, $file.FullName, $entryName, [System.IO.Compression.CompressionLevel]::Optimal) | Out-Null
}

$zip.Dispose()

$created = Get-Item $zip15Path
Write-Output "SUCCESS: Created $($created.FullName), size: $([math]::Round($created.Length / 1MB, 2)) MB"
