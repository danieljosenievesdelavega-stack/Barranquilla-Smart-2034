# Barranquilla Smart 2034 - enciende backend + pagina y abre el navegador
# Uso (desde la carpeta del proyecto):  powershell -ExecutionPolicy Bypass -File .\iniciar.ps1
$root = $PSScriptRoot
if (-not (Test-Path "$root\backend\.venv") -or -not (Test-Path "$root\frontend\node_modules")) {
    Write-Host 'Primero ejecuta configurar.ps1' -ForegroundColor Red; exit 1
}
# Agrega a los .env las variables nuevas de cada version (sin tocar las que ya tienes)
foreach ($dir in @("$root\backend", "$root\frontend")) {
    $envFile = Join-Path $dir '.env'; $example = Join-Path $dir '.env.example'
    if ((Test-Path $envFile) -and (Test-Path $example)) {
        $have = @(Get-Content $envFile -Encoding UTF8 | Where-Object { $_ -match '^[A-Z_]+=' } | ForEach-Object { ($_ -split '=', 2)[0] })
        $new = @(Get-Content $example -Encoding UTF8 | Where-Object { $_ -match '^[A-Z_]+=' -and $have -notcontains (($_ -split '=', 2)[0]) })
        if ($new.Count -gt 0) {
            $all = @(Get-Content $envFile -Encoding UTF8) + $new
            [IO.File]::WriteAllLines($envFile, [string[]]$all, (New-Object Text.UTF8Encoding $false))
            Write-Host ("Variables nuevas en " + $envFile + ": " + (($new | ForEach-Object { ($_ -split '=', 2)[0] }) -join ', ')) -ForegroundColor Yellow
        }
    }
}
Write-Host 'Instalando dependencias nuevas (si hay)...' -ForegroundColor Cyan
& "$root\backend\.venv\Scripts\python.exe" -m pip install -q --disable-pip-version-check -r "$root\backend\requirements.txt"
Push-Location "$root\frontend"; npm install --silent; Pop-Location
Write-Host 'Actualizando la base de datos (migraciones)...' -ForegroundColor Cyan
Push-Location "$root\backend"
& .\.venv\Scripts\python.exe -m flask --app wsgi db upgrade
Pop-Location
Start-Process powershell -ArgumentList '-NoExit', '-ExecutionPolicy', 'Bypass', '-Command', "`$host.UI.RawUI.WindowTitle='BACKEND - no cerrar'; Set-Location '$root\backend'; .\.venv\Scripts\python.exe -m flask --app wsgi run --port 5000"
Start-Process powershell -ArgumentList '-NoExit', '-ExecutionPolicy', 'Bypass', '-Command', "`$host.UI.RawUI.WindowTitle='PAGINA - no cerrar'; Set-Location '$root\frontend'; npm run dev"
Write-Host 'Encendiendo... se abren 2 ventanas (BACKEND y PAGINA). No las cierres mientras uses la plataforma.' -ForegroundColor Cyan
Start-Sleep -Seconds 8
Start-Process 'http://localhost:5173'
