# Auditoria Stripe — conta acct_1QIyurCB6Dz1wPei

Re-auditado ao vivo em 2026-07-10 · chave `rk_live_…uwP9aGno` (em `dashboard/cli/all-saas.env`).
Estado: **10 produtos ativos · 51 arquivados**.

## Conta compartilhada por vários SaaS (metadata.app identifica cada um)
Só **3 SaaS têm produtos ATIVOS** aqui: **VetCRM, Linkium (linkone), PyTrack**.
Todos os outros grupos estão **arquivados** — leftovers de quando cada SaaS usava esta
conta, antes de migrarem para contas Stripe próprias.

## 1) Produtos ATIVOS (10) — pertencem a outros SaaS?
Apps ativos: **vetcrm** (3), **linkone/Linkium** (3), **pytrack** (4). Todos legítimos e em
uso NESTA conta (compartilhada). Nenhum produto ativo está "fora do lugar".
- VetCRM: Enterprise, Pro, Starter
- Linkium: Business, Pro, Starter (mensal)
- PyTrack: Vitalício, Suprema, Completo, Learning Platform Pro

## 2) Arquivados a remover
Tentei DELETAR os 51 arquivados via API: **0 deletados, 51 bloqueados**.
Motivo (Stripe): *"This product cannot be deleted because it has one or more user-created
prices."* — **todos os 51 têm preços/histórico financeiro**, então a API do Stripe NÃO
permite apagá-los. Isso é comportamento permanente do Stripe (protege histórico).
→ Ficam **arquivados** (não aparecem para clientes; inofensivos). Para sumir de vez, é
preciso **apagar manualmente os preços no dashboard** e então deletar o produto — não há
caminho por API. Recomendação: deixá-los arquivados (custo zero) em vez de limpeza manual.

Os 51 pertencem a: clonify, tarefas, jurisia, synthax, securevault, kindel, saas-manager
(Saastra), gestaoze, zentrya, financeiro (FinAnalytics), concurso, scrum (TaskFlow),
duplicatas antigas do vetcrm, e 7 genéricos/legados sem `app` (crm lovable, CRM x2,
Calculadora Dev, Gerenciador Senhas, Plataforma de Ensino, Plataforma de Documentacao).

## 3) Removidos "sem querer"?
**Nenhum.** A única sobreposição ativo↔arquivado é `vetcrm`: o trio ATIVO
(VetCRM — Enterprise/Pro/Starter) está presente; os arquivados `vetcrm` são duplicatas
antigas (nomes simples "Enterprise/Pro/Starter") já substituídas. Linkium e PyTrack não
têm nenhum plano arquivado. → Nenhum SaaS ativo perdeu plano por engano.

## Ação tomada
Nenhuma deleção possível via API (todos protegidos por preços). Nada foi alterado nos
produtos ativos. Nenhuma remoção acidental detectada.
