$zipPath = "c:\Users\Achariya\Desktop\div-7\divyayogam-deployment.zip"
if (Test-Path $zipPath) {
    Remove-Item $zipPath -Force
}

$exclude = @(
    'node_modules',
    '.next',
    '.git',
    '.vscode',
    'scratch',
    'divyayogam-deployment.zip',
    '*.log'
)

$items = Get-ChildItem -Path "c:\Users\Achariya\Desktop\div-7" | Where-Object {
    $exclude -notcontains $_.Name
}

Write-Host "Zipping $( $items.Count ) items to $zipPath..."
Compress-Archive -Path $items.FullName -DestinationPath $zipPath -CompressionLevel Optimal

if (Test-Path $zipPath) {
    $zipFile = Get-Item $zipPath
    Write-Host "SUCCESS! Deployment ZIP created."
    Write-Host "File: $($zipFile.FullName)"
    Write-Host "Size: $([math]::Round($zipFile.Length / 1MB, 2)) MB"
} else {
    Write-Error "Failed to create ZIP file."
}
