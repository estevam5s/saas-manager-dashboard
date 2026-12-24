# SaaS Manager CLI — instalador Windows (PowerShell)
#   irm https://saas-manager-three.vercel.app/cli/install.ps1 | iex
$ErrorActionPreference = "Stop"
$Base = if ($env:SAAS_CLI_BASE) { $env:SAAS_CLI_BASE } else { "https://saas-manager-three.vercel.app" }
$Dest = if ($env:SAAS_CLI_DIR) { $env:SAAS_CLI_DIR } else { "$env:LOCALAPPDATA\saas-cli" }

Write-Host "▸ SaaS Manager CLI — instalador" -ForegroundColor Blue

if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
  Write-Host "✖ Node.js (>=18) não encontrado. Instale em https://nodejs.org" -ForegroundColor Red
  exit 1
}

New-Item -ItemType Directory -Force -Path $Dest | Out-Null
Write-Host "  baixando saas.mjs…" -ForegroundColor DarkGray
Invoke-WebRequest -UseBasicParsing "$Base/cli/saas.mjs" -OutFile "$Dest\saas.mjs"

# wrapper .cmd
@"
@echo off
node "%~dp0saas.mjs" %*
"@ | Set-Content -Encoding ASCII "$Dest\saas.cmd"

# adiciona ao PATH do usuário se necessário
$userPath = [Environment]::GetEnvironmentVariable("Path", "User")
if ($userPath -notlike "*$Dest*") {
  [Environment]::SetEnvironmentVariable("Path", "$userPath;$Dest", "User")
  Write-Host "  PATH atualizado (reabra o terminal)." -ForegroundColor DarkGray
}

Write-Host "✔ Instalado: $Dest\saas.cmd" -ForegroundColor Green
Write-Host "  Rode:  saas"
