param (
    [string]$TargetZip = "c:\Users\Achariya\Desktop\div-17.zip"
)

Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem

$sourceDir = "c:\Users\Achariya\Desktop\div-16\div-7"
$excludeDirs = @('node_modules', '.git', '.vscode', 'scratch', '.next')

function Create-ProjectZip([string]$outPath) {
    if (Test-Path $outPath) { 
        Remove-Item $outPath -Force 
    }

    Write-Output "Building ZIP: $outPath from $sourceDir..."
    $zip = [System.IO.Compression.ZipFile]::Open($outPath, [System.IO.Compression.ZipArchiveMode]::Create)

    # 1. Add root directory entry
    $zip.CreateEntry("div-7/") | Out-Null

    # 2. Add all subdirectories
    $dirs = Get-ChildItem -Path $sourceDir -Recurse -Directory -Force | Where-Object {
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

    # 3. Add all files (including .env and hidden files with -Force)
    $files = Get-ChildItem -Path $sourceDir -Recurse -File -Force | Where-Object {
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

    $created = Get-Item $outPath
    Write-Output "SUCCESS: Created $($created.FullName), size: $([math]::Round($created.Length / 1MB, 2)) MB"
}

# Create div-17.zip on Desktop
Create-ProjectZip "c:\Users\Achariya\Desktop\div-17.zip"

# Also copy into workspace
Copy-Item "c:\Users\Achariya\Desktop\div-17.zip" "c:\Users\Achariya\Desktop\div-16\div-17.zip" -Force
Write-Output "Copied to c:\Users\Achariya\Desktop\div-16\div-17.zip"

# Also update div-16.zip so both versions have the latest fixes
Create-ProjectZip "c:\Users\Achariya\Desktop\div-16.zip"
Copy-Item "c:\Users\Achariya\Desktop\div-16.zip" "c:\Users\Achariya\Desktop\div-16\div-16.zip" -Force
Write-Output "Updated div-16.zip on Desktop and in workspace"
