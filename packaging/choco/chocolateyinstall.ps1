$ErrorActionPreference = 'Stop'
$dir = "$env:ChocolateyInstall\lib\saas-manager\tools"
Invoke-WebRequest -UseBasicParsing "https://manager.sysresearch.com.br/cli/saas.mjs" -OutFile "$dir\saas.mjs"
"@echo off`nnode `"%~dp0saas.mjs`" %*" | Set-Content -Encoding ASCII "$dir\saas.cmd"
