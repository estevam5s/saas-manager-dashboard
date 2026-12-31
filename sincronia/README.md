# Sincronia da vitrine

A cada 30 minutos a VPS lê o Portal (categoria SaaS) e o Trilho (Stripe, só leitura) e atualiza `saas_products`.

- `mapa.json`: nome no Portal, slug, área, frase, recursos e o projeto correspondente no Trilho. `convite` marca cadastro fechado; `sem_preco` esconde planos antigos.
- `instalar.sh`: leva os arquivos para `/opt/vitrine-sincronia` e roda uma vez. A chave do banco fica só no `.env` de lá.
- Sistema novo na categoria SaaS do Portal entra sozinho. Quem sai do Portal vira `arquivado` e some da vitrine e do painel.
- Ensaio, sem gravar: `python3 sincronizar.py --ensaio`. Último resultado: `/opt/vitrine-sincronia/ultima.log`.
- Auditoria: quem nunca foi auditado, ou passou de 30 dias, é auditado sozinho (três por rodada). `auditar.cjs` sai de `src/lib/auditoria.ts`: `esbuild sincronia/auditar.ts --bundle --platform=node --format=cjs --target=node20 --outfile=sincronia/auditar.cjs`.
