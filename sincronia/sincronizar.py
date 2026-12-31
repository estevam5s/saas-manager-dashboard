#!/usr/bin/env python3
"""Leva para o banco do Saas Manager o que o Portal (categoria SaaS) e o Trilho (Stripe) já sabem.

Roda na VPS, a cada 30 minutos. Só lê o Portal e o Trilho; só escreve em saas_products e nos dois depósitos de imagem.
  python3 sincronizar.py             atualiza
  python3 sincronizar.py --ensaio    mostra o que faria, sem escrever
Sistema novo na categoria SaaS do Portal entra sozinho. Quem sai do Portal some da vitrine (status "arquivado"), nada é apagado.
"""
import base64, json, os, re, subprocess, sys, unicodedata, urllib.request
from datetime import datetime, timedelta, timezone

AQUI = os.path.dirname(os.path.abspath(__file__))
ENSAIO = "--ensaio" in sys.argv
if os.path.exists(f"{AQUI}/.env"):
    for linha in open(f"{AQUI}/.env"):
        if "=" in linha and not linha.startswith("#"):
            k, v = linha.strip().split("=", 1); os.environ.setdefault(k, v)
BASE, CHAVE = os.environ["SUPABASE_URL"].rstrip("/"), os.environ["SUPABASE_SERVICE_ROLE"]


def node(conteiner, arquivo, **env):
    cmd = ["docker", "exec", "-i"] + [x for k, v in env.items() for x in ("-e", f"{k}={v}")] + [conteiner, "node", "-"]
    r = subprocess.run(cmd, input=open(f"{AQUI}/{arquivo}").read(), capture_output=True, text=True, timeout=120)
    if r.returncode: raise SystemExit(f"{conteiner}: {r.stderr.strip()[-300:]}")
    return json.loads(r.stdout)


def api(metodo, caminho, corpo=None, tipo="application/json", **cab):
    dados = corpo if isinstance(corpo, (bytes, type(None))) else json.dumps(corpo).encode()
    p = urllib.request.Request(BASE + caminho, method=metodo, data=dados,
        headers={"apikey": CHAVE, "Authorization": f"Bearer {CHAVE}", "Content-Type": tipo, **{k.replace("_", "-"): v for k, v in cab.items()}})
    with urllib.request.urlopen(p, timeout=60) as r: t = r.read()
    return json.loads(t) if t else None


def apelido(nome):
    s = unicodedata.normalize("NFD", nome).encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z0-9]+", "-", s).strip("-")


def planos_de(conta, precos, nome):
    """Junta os preços do mesmo plano. Fica de fora o que não é plano (os equipamentos do Tempero)."""
    por = {}
    for p in precos:
        if p["account_id"] != conta["id"] or p["moeda"] != "brl" or re.match(r"equipamento", p["nome"], re.I): continue
        rot = re.sub(r"\s*\((anual|mensal|vital[ií]cio)\)\s*$", "", p["nome"], flags=re.I)
        rot = re.sub(rf"^({re.escape(nome)}|{re.escape(conta['conta'])}|concursos)\s*[—–:·-]?\s*", "", rot, flags=re.I).strip() or rot
        rot = {"Interprize": "Enterprise"}.get(rot, rot)
        d = por.setdefault(rot, {"nome": rot})
        c = "vitalicio" if p["tipo"] == "one_time" else {"month": "mensal", "year": "anual"}.get(p["cada"]) if p["n"] in (1, None) else None
        if c: d[c] = min(d.get(c, 9e12), int(p["valor"]) / 100)
        if p.get("teste"): d["teste"] = p["teste"]
    return sorted((d for d in por.values() if len(d) > 1), key=lambda d: (d.get("mensal", 9e9), d.get("vitalicio", 0)))


def auditar(linhas, por_vez=3, validade=30):
    """Audita quem nunca foi auditado e refaz quem passou de 30 dias, poucos por rodada."""
    limite = (datetime.now(timezone.utc) - timedelta(days=validade)).isoformat()
    em = lambda x: ((x["social"].get("security") or {}).get("audited") and x["social"]["security"].get("audited_at")) or ""
    feitos = []
    for x in sorted((x for x in linhas if x["vercel_url"] and em(x) < limite), key=em)[:por_vez]:
        try: laudo = node("trilho", "auditar.cjs", ALVO=x["vercel_url"])
        except (SystemExit, subprocess.TimeoutExpired, ValueError) as e: print("auditoria de", x["slug"], "falhou:", str(e)[-200:]); continue
        # Relê antes de gravar: o painel pode ter mudado o cadastro nesse meio tempo.
        social = (api("GET", f"/rest/v1/saas_products?slug=eq.{x['slug']}&select=social") or [{}])[0].get("social") or x["social"]
        api("PATCH", f"/rest/v1/saas_products?slug=eq.{x['slug']}", {"social": {**social, "security": laudo}}, Prefer="return=minimal")
        feitos.append(f"{x['slug']}:{laudo.get('grade')}")
    return feitos


def main():
    mapa = json.load(open(f"{AQUI}/mapa.json"))
    sis, tri = node("portal-sistemas", "portal.cjs"), node("trilho", "trilho.cjs")
    if len(sis) < 5: raise SystemExit("O Portal devolveu poucos sistemas: nada foi alterado.")
    atuais = {p["slug"]: p for p in api("GET", "/rest/v1/saas_products?select=id,slug,owner_id,social,image_url,status&limit=1000")}
    dono = next((p["owner_id"] for p in atuais.values() if p["owner_id"]), None)
    agora = datetime.now(timezone.utc).isoformat()
    ordem = {n: i for i, n in enumerate(mapa["ordem"])}
    linhas, imagens = [], []
    for s in sis:
        m = mapa["sistemas"].get(s["name"], {}); slug = m.get("slug") or apelido(s["name"])
        velho = (atuais.get(slug) or {}).get("social") or {}
        conta = next((c for c in tri["contas"] if (m.get("stripe") and c["slug"] == m["stripe"]) or (m.get("conta") and c["conta"] == m["conta"])), None)
        planos = planos_de(conta, tri["precos"], s["name"]) if conta and not m.get("sem_preco") else []  # sem_preco: o site não cobra hoje
        men = [p["mensal"] for p in planos if p.get("mensal")]; prim = next((p for p in planos if p.get("mensal")), {})
        guarda = {k: velho[k] for k in ("seo", "security", "supabase", "local_dir", "performance") if k in velho}
        social = {**guarda, "origem": "portal", "sincronizado_em": agora, "features": m.get("recursos", []), "vitrine_tagline": m.get("frase"),
            "vitrine_description": m.get("descricao") or s["description"], "vitrine_featured": bool(s["favorite"]) or s["name"] in mapa["ordem"][:3],
            "convite": bool(m.get("convite")), "planos": planos, "shot_url": velho.get("shot_url"), "imagens_v": velho.get("imagens_v"),
            "portal": {"ambiente": s["environment"], "estagio": s["estagio"], "hospedagem": s["hospedagem"], "online": s["ok"] if s["check_enabled"] else None, "ms": s["ms"],
                "em": s["at"], "up24": s["up24"], "up7": s["up7"], "up30": s["up30"], "ssl": s["ssl"], "nota": s["nota"], "barras": s["barras"] or [], "dias": s["dias"] or []},
            "stripe": conta and {"conta": conta["conta"], "id": conta["id"], "clientes": conta["clientes"] or 0, "ativas": conta["ativas"], "teste": conta["teste"], "atrasadas": conta["atrasadas"], "canceladas": conta["canceladas"],
                "mrr": conta["mrr"] / 100, "recebido": int(conta["recebido"]) / 100, "lido_em": conta["em"]}}
        linhas.append({"slug": slug, "name": s["name"], "description": m.get("descricao") or s["description"], "category": m.get("area") or "Outros", "status": "ativo",
            "domain": re.sub(r"^https?://|/$", "", s["url"]), "vercel_url": s["url"], "monthly_price": min(men) if men else 0, "yearly_price": prim.get("anual", 0),
            "lifetime_price": min([p["vitalicio"] for p in planos if p.get("vitalicio")] or [0]), "clients": conta["ativas"] if conta else 0,
            "monthly_revenue": conta["mrr"] / 100 if conta else 0, "stripe_account": conta["id"] if conta else None, "sort_order": ordem.get(s["name"], 100),
            "image_url": (atuais.get(slug) or {}).get("image_url"), "owner_id": (atuais.get(slug) or {}).get("owner_id") or dono, "social": social})
        v = f"{s['pv']}-{s['iv']}"
        if social["imagens_v"] != v: imagens.append((s["id"], v, linhas[-1]))
    fora = [k for k, p in atuais.items() if k not in {x["slug"] for x in linhas} and (p["social"] or {}).get("origem") == "portal" and p["status"] == "ativo"]
    if ENSAIO:
        for x in linhas: print(x["slug"], "|", x["category"], "|", x["monthly_price"], "|", [p["nome"] for p in x["social"]["planos"]], "| nota", x["social"]["portal"]["nota"])
        print("imagens:", len(imagens), "| saem:", fora); return
    for i in range(0, len(imagens), 5):
        lote = imagens[i:i + 5]
        for r in node("portal-sistemas", "portal.cjs", COM_IMAGEM=",".join(x[0] for x in lote)):
            _, v, linha = next(x for x in lote if x[0] == r["id"])
            for campo, tipo, balde in (("previa", "preview_type", "site-shots"), ("icone", "icon_type", "product-logos")):
                if not r[campo]: continue
                nome = f"portal/{linha['slug']}"
                api("POST", f"/storage/v1/object/{balde}/{nome}", base64.b64decode(r[campo]), r[tipo], x_upsert="true", cache_control="max-age=86400")
                url = f"{BASE}/storage/v1/object/public/{balde}/{nome}?v={v}"
                if campo == "previa": linha["social"]["shot_url"] = url
                else: linha["image_url"] = url
            linha["social"]["imagens_v"] = v
    api("POST", "/rest/v1/saas_products?on_conflict=slug", linhas, Prefer="resolution=merge-duplicates,return=minimal")
    for k in fora: api("PATCH", f"/rest/v1/saas_products?slug=eq.{k}", {"status": "arquivado"}, Prefer="return=minimal")
    auditados = auditar(linhas)
    print(agora[:16], len(linhas), "sistemas,", len(imagens), "imagens novas,", len(fora), "arquivados,", len(auditados), "auditados", " ".join(auditados))


main()
