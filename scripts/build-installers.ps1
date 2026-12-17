<#
.SYNOPSIS
  Genera los instalables oficiales de Cuen-tita para Android (.apk) e iPhone (.ipa / TestFlight)
  usando Expo Application Services (EAS Build) desde Windows.
#>
param(
  [ValidateSet('android', 'ios', 'all')]
  [string]$Platform = 'all'
)

$ErrorActionPreference = 'Stop'
$MobileDir = Join-Path $PSScriptRoot '..\apps\mobile'
Set-Location $MobileDir

Write-Host '=== Cuen-tita · Generador de Instalables (Android APK & iPhone IPA) ===' -ForegroundColor Cyan

# Verificar sesion de Expo
$whoami = & npx.cmd --yes eas-cli whoami 2>&1
if ($LASTEXITCODE -ne 0) {
  Write-Host 'No has iniciado sesion en Expo. Iniciando sesion ahora...' -ForegroundColor Yellow
  & npx.cmd --yes eas-cli login
  if ($LASTEXITCODE -ne 0) { exit 1 }
} else {
  Write-Host "Sesion Expo activa: $whoami" -ForegroundColor Green
}

if ($Platform -eq 'android' -or $Platform -eq 'all') {
  Write-Host ''
  Write-Host '>>> Generando instalable Android (.apk) en la nube de Expo (gratis)...' -ForegroundColor Yellow
  & npx.cmd --yes eas-cli build --platform android --profile preview
}

if ($Platform -eq 'ios' -or $Platform -eq 'all') {
  Write-Host ''
  Write-Host '>>> Generando instalable iPhone (.ipa / TestFlight) en la nube de Expo...' -ForegroundColor Yellow
  Write-Host '    (Nota: Apple solicita una cuenta Apple Developer para firmar el .ipa).' -ForegroundColor DarkGray
  & npx.cmd --yes eas-cli build --platform ios --profile production
}
