// Lê do Trilho só o que a vitrine precisa: planos, preços e totais por conta. Nenhuma chave, nome ou e-mail de cliente.
const { Client } = require("/app/node_modules/pg");
(async () => {
  const c = new Client({ connectionString: process.env.DATABASE_URL });
  await c.connect();
  const contas = (
    await c.query(`select a.id, a.display_name conta, p.slug, a.customers_total clientes, a.last_sync_at em,
    (select count(*)::int from subscriptions s where s.account_id=a.id and s.status in ('active','past_due')) ativas,
    (select count(*)::int from subscriptions s where s.account_id=a.id and s.status='past_due') atrasadas,
    (select count(*)::int from subscriptions s where s.account_id=a.id and s.status='canceled') canceladas,
    (select count(*)::int from subscriptions s where s.account_id=a.id and s.status='trialing') teste,
    (select coalesce(sum(mrr_cents),0)::int from subscriptions s where s.account_id=a.id and s.status in ('active','past_due')) mrr,
    (select coalesce(sum(amount-amount_refunded),0)::bigint from charges h where h.account_id=a.id) recebido
    from stripe_accounts a left join projects p on p.id=a.project_id`)
  ).rows;
  const precos = (
    await c.query(`select r.account_id, d.id produto, d.name nome, r.unit_amount valor, r.currency moeda, r.type tipo, r.recurring_interval cada, r.interval_count n, r.trial_days teste
    from prices r join products d on d.id=r.product_id where r.active and d.active and r.unit_amount is not null`)
  ).rows;
  console.log(JSON.stringify({ contas, precos }));
  await c.end();
})().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
