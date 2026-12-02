Add-Type -AssemblyName System.IO.Compression.FileSystem
$z = [System.IO.Compression.ZipFile]::OpenRead('c:\Users\Achariya\Desktop\div-14.zip')
$matches = $z.Entries | Where-Object { $_.FullName -like '*env*' }
foreach ($m in $matches) {
    Write-Output $m.FullName
}
$z.Dispose()
