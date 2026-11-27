# Barranquilla Smart 2034 - configuracion inicial en Windows (ejecutar UNA sola vez)
# Uso (desde la carpeta del proyecto):  powershell -ExecutionPolicy Bypass -File .\configurar.ps1
$ErrorActionPreference = 'Stop'
$root = $PSScriptRoot

function Assert-Ok($paso) {
    if ($LASTEXITCODE -ne 0) { Write-Host "Fallo en: $paso. Copia el error y enviaselo a Claude." -ForegroundColor Red; exit 1 }
}

Write-Host '== 1/4 Backend: instalando Python y librerias (puede tardar) ==' -ForegroundColor Cyan
Set-Location "$root\backend"
if (-not (Test-Path '.venv')) { python -m venv .venv; Assert-Ok 'crear entorno de Python' }
& .\.venv\Scripts\python.exe -m pip install --disable-pip-version-check -q -r requirements-dev.txt
Assert-Ok 'instalar librerias de Python'

Write-Host '== 2/4 Backend: datos secretos (.env) ==' -ForegroundColor Cyan
if (-not (Test-Path '.env')) { Copy-Item '.env.example' '.env' }
$lines = @(Get-Content '.env' -Encoding UTF8)
function Get-Val($name) { (($lines | Where-Object { $_ -like "$name=*" } | Select-Object -First 1) -replace "^$name=", '').Trim() }
function Set-Val($name, $value) { $script:lines = $script:lines | ForEach-Object { if ($_ -like "$name=*") { "$name=$value" } else { $_ } } }
if (-not (Get-Val 'DB_PASSWORD')) {
    $p = (Read-Host 'Escribe la contrasena de la base de datos de Supabase').Trim()
    Set-Val 'DB_PASSWORD' $p
} else { Write-Host 'DB_PASSWORD ya estaba guardada.' }
if (-not (Get-Val 'SUPABASE_SERVICE_KEY')) {
    $k = (Read-Host 'Pega la secret key de Supabase (empieza por sb_secret_)').Trim()
    Set-Val 'SUPABASE_SERVICE_KEY' $k
} else { Write-Host 'SUPABASE_SERVICE_KEY ya estaba guardada.' }
[IO.File]::WriteAllLines("$root\backend\.env", [string[]]$lines, (New-Object Text.UTF8Encoding $false))

Write-Host '== 3/4 Base de datos y pruebas ==' -ForegroundColor Cyan
& .\.venv\Scripts\python.exe -m flask --app wsgi db upgrade
Assert-Ok 'conectar con la base de datos (revisa la contrasena)'
& .\.venv\Scripts\python.exe -m pytest -q
Assert-Ok 'pruebas del backend'

Write-Host '== 4/4 Frontend: instalando librerias (puede tardar) ==' -ForegroundColor Cyan
Set-Location "$root\frontend"
if (-not (Test-Path '.env')) { Copy-Item '.env.example' '.env' }
npm install --no-fund --no-audit
Assert-Ok 'instalar librerias del frontend'

Set-Location $root
Write-Host ''
Write-Host 'LISTO. Para encender la plataforma ejecuta:' -ForegroundColor Green
Write-Host '   powershell -ExecutionPolicy Bypass -File .\iniciar.ps1' -ForegroundColor Green
