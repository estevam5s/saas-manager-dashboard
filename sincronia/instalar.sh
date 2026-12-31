#!/bin/bash
# Leva a sincronia para a VPS e deixa rodando a cada 30 minutos. O .env (chave do banco) já mora lá e não sai daqui.
set -euo pipefail
cd "$(dirname "$0")"
V="ssh -i $HOME/.ssh/nexodesk-vps -o BatchMode=yes root@77.216.203.35"
COPYFILE_DISABLE=1 tar cf - --no-xattrs sincronizar.py portal.cjs trilho.cjs auditar.cjs mapa.json | $V 'mkdir -p /opt/vitrine-sincronia && cd /opt/vitrine-sincronia && rm -f portal.js trilho.js && tar xf - --no-same-owner && chown root:root * && test -f .env && chmod 600 .env
printf "%s\n" "7,37 * * * * root cd /opt/vitrine-sincronia && /usr/bin/flock -n /run/vitrine.lock /usr/bin/python3 sincronizar.py > ultima.log 2>&1" > /etc/cron.d/vitrine-sincronia && chmod 644 /etc/cron.d/vitrine-sincronia
python3 sincronizar.py'
