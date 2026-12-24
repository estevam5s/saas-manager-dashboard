// Lê do Portal os sistemas da categoria SaaS. Não toca em credenciais. Com COM_IMAGEM=<ids> devolve prévia e ícone deles.
const { Client } = require("/app/node_modules/pg");
(async () => {
  const c = new Client({ connectionString: process.env.DATABASE_URL });
  await c.connect();
  const ids = (process.env.COM_IMAGEM || "").split(",").filter(Boolean);
  if (ids.length) {
    const r = await c.query(
      `select id::text, encode(preview,'base64') previa, preview_type, encode(icon,'base64') icone, icon_type from systems where category='SaaS' and id::text = any($1)`,
      [ids],
    );
    console.log(JSON.stringify(r.rows));
    return c.end();
  }
  const r =
    await c.query(`select s.id::text, s.name, s.url, s.environment, s.description, s.tags, s.host, s.favorite, s.check_enabled, s.saas->>'estagio' estagio, coalesce(s.saas->>'hospedagem', s.host) hospedagem,
    coalesce(extract(epoch from s.preview_at)::bigint,0)::text pv, coalesce(extract(epoch from s.icon_at)::bigint,0)::text iv, t.valid_to ssl, l.ok, l.latency_ms ms, l.at,
    (select round(100.0*avg(c.ok::int),1)::float from checks c where c.system_id=s.id and c.at>now()-interval '24 hours') up24,
    (select round(100.0*avg(c.ok::int),2)::float from checks c where c.system_id=s.id and c.at>now()-interval '7 days') up7,
    (select round(100.0*avg(c.ok::int),2)::float from checks c where c.system_id=s.id and c.at>now()-interval '30 days') up30,
    (select nota from diagnostics d where d.system_id=s.id order by at desc limit 1) nota,
    (select json_agg(json_build_array(ok::int, latency_ms) order by at) from (select ok,latency_ms,at from checks c where c.system_id=s.id order by at desc limit 24) x) barras,
    (select json_agg(json_build_array(dia, up, ms) order by dia) from (select to_char(at at time zone 'America/Sao_Paulo','YYYY-MM-DD') dia, round(100.0*avg(ok::int),1)::float up, round(avg(latency_ms) filter (where ok))::int ms from checks c where c.system_id=s.id and c.at>now()-interval '30 days' group by 1) y) dias
    from systems s left join tls_info t on t.system_id=s.id left join lateral (select ok,latency_ms,at from checks c where c.system_id=s.id order by at desc limit 1) l on true
    where s.category='SaaS' order by s.name`);
  console.log(JSON.stringify(r.rows));
  await c.end();
})().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
