#!/usr/bin/env node
// Cifra (ou, com --desfazer, abre) os segredos do cofre que já estão no banco. Sem --gravar, só mostra quantos seriam.
// Precisa de NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE e COFRE_KEY no ambiente. Nunca imprime valores.
import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

const { NEXT_PUBLIC_SUPABASE_URL: URL_, SUPABASE_SERVICE_ROLE: SR, COFRE_KEY } = process.env;
const K = Buffer.from(COFRE_KEY ?? "", "base64");
if (!URL_ || !SR || K.length !== 32) throw new Error("Falta variável no ambiente.");
const [gravar, desfazer] = ["--gravar", "--desfazer"].map((a) => process.argv.includes(a));
const M = "enc:v1:";
const cifrar = (v) => {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", K, iv);
  const t = Buffer.concat([c.update(v, "utf8"), c.final()]);
  return M + [iv, c.getAuthTag(), t].map((b) => b.toString("base64url")).join(".");
};
const abrir = (v) => {
  const [iv, e, t] = v
    .slice(M.length)
    .split(".")
    .map((x) => Buffer.from(x, "base64url"));
  const d = createDecipheriv("aes-256-gcm", K, iv, { authTagLength: 16 });
  d.setAuthTag(e);
  return Buffer.concat([d.update(t), d.final()]).toString("utf8");
};
// Mesma regra de src/lib/cofre.ts: na dúvida, é segredo.
const PUBLICAS =
  /(^|_)(URL|REF|APP|LOGIN|CLIENT_ID|SITE_KEY|PUBLISHABLE_KEY|INBOX_IDENTIFIER|ANON_KEY)$|^NEXT_PUBLIC_|^VITE_|^REACT_APP_/;
const TABELAS = [
  ["saas_env_vars", "id,key,value,is_secret", (l) => !PUBLICAS.test(l.key)],
  ["vault_infra", "id,kind,value", (l) => l.kind === "secret"],
];
const pede = async (rota, init = {}) => {
  const r = await fetch(`${URL_}/rest/v1/${rota}`, {
    ...init,
    headers: { apikey: SR, Authorization: `Bearer ${SR}`, "Content-Type": "application/json", ...init.headers },
  });
  if (!r.ok) throw new Error(`${rota.split("?")[0]}: ${r.status}`);
  return r;
};
for (const [tabela, colunas, segredo] of TABELAS) {
  const linhas = [];
  for (let pos = 0; ; pos += 500) {
    const lote = await (await pede(`${tabela}?select=${colunas}&order=id&limit=500&offset=${pos}`)).json();
    linhas.push(...lote);
    if (lote.length < 500) break;
  }
  const alvo = linhas.filter(
    (l) => l.value && (desfazer ? l.value.startsWith(M) : segredo(l) && !l.value.startsWith(M)),
  );
  console.log(`${tabela}: ${linhas.length} linhas, ${alvo.length} para ${desfazer ? "abrir" : "cifrar"}`);
  let feitas = 0;
  if (gravar)
    for (const l of alvo) {
      const novo = desfazer ? abrir(l.value) : cifrar(l.value);
      if (!desfazer && abrir(novo) !== l.value) throw new Error("A conferência falhou: nada mais foi gravado.");
      await pede(`${tabela}?id=eq.${l.id}`, { method: "PATCH", body: JSON.stringify({ value: novo }) });
      const [volta] = await (await pede(`${tabela}?select=value&id=eq.${l.id}`)).json();
      if ((desfazer ? volta.value : abrir(volta.value)) !== (desfazer ? novo : l.value))
        throw new Error(`Linha ${l.id} não bate.`);
      feitas++;
    }
  if (gravar) console.log(`${tabela}: ${feitas} gravadas e conferidas`);
}
