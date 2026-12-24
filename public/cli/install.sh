#!/bin/sh
# SaaS Manager CLI — instalador (macOS / Linux / WSL / apt / snap hosts)
#   curl -fsSL https://saas-manager-three.vercel.app/cli/install.sh | sh
# Opcional: SAAS_CLI_DIR=/usr/local/bin  (padrão: ~/.local/bin)
set -e

BASE="${SAAS_CLI_BASE:-https://saas-manager-three.vercel.app}"
DEST="${SAAS_CLI_DIR:-$HOME/.local/bin}"
BLUE="\033[34m"; GREEN="\033[32m"; RED="\033[31m"; DIM="\033[2m"; RESET="\033[0m"

printf "${BLUE}▸ SaaS Manager CLI — instalador${RESET}\n"

if ! command -v node >/dev/null 2>&1; then
  printf "${RED}✖ Node.js (>=18) não encontrado. Instale em https://nodejs.org e rode de novo.${RESET}\n"
  exit 1
fi

mkdir -p "$DEST"
printf "${DIM}  baixando saas.mjs…${RESET}\n"
if command -v curl >/dev/null 2>&1; then
  curl -fsSL "$BASE/cli/saas.mjs" -o "$DEST/saas.mjs"
else
  wget -qO "$DEST/saas.mjs" "$BASE/cli/saas.mjs"
fi

cat > "$DEST/saas" <<EOF
#!/bin/sh
exec node "$DEST/saas.mjs" "\$@"
EOF
chmod +x "$DEST/saas" "$DEST/saas.mjs"

printf "${GREEN}✔ Instalado:${RESET} %s/saas\n" "$DEST"
case ":$PATH:" in
  *":$DEST:"*) : ;;
  *) printf "${DIM}  Adicione ao PATH:  export PATH=\"%s:\$PATH\"${RESET}\n" "$DEST" ;;
esac
printf "${DIM}  Rode:  ${RESET}saas\n"
