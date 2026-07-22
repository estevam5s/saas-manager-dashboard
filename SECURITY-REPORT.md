# Relatório de Segurança da Informação — Saastra (saas-manager-three)

**Data:** 2026-07-02 18:09 · **Score:** 73/100 (nota **C**) · **Findings:** 16

| Severidade | Qtd |
|---|---|
| critical | 0 |
| high | 0 |
| medium | 3 |
| low | 6 |
| info | 7 |

## Sumário executivo

Nenhuma vulnerabilidade crítica detectada pelos scanners automáticos. Revisar findings de severidade Alta.

## Findings

### [MEDIUM] Deps moderate: 2
- **OWASP:** A06 Vulnerable & Outdated Components
- **Nota/Correção:** npm audit fix

### [MEDIUM] CSP ausente
- **OWASP:** A03 Injection
- **Nota/Correção:** definir Content-Security-Policy (mitiga XSS)

### [MEDIUM] Clickjacking
- **OWASP:** A05 Security Misconfiguration
- **Nota/Correção:** sem X-Frame-Options nem frame-ancestors

### [LOW] X-Content-Type-Options
- **OWASP:** A05 Security Misconfiguration
- **Nota/Correção:** definir nosniff

### [LOW] CORS aberto
- **OWASP:** A05 Security Misconfiguration
- **Nota/Correção:** ACAO=* 

### [LOW] Supabase service_role JWT
- **OWASP:** A01 Broken Access Control
- **Local:** `.env.local:4`
- **Evidência:** `eyJhbGciOiJI…(219 chars)`
- **Nota/Correção:** gitignored (não vai ao repo) — mitigado; ainda assim mover p/ env/secret manager e verificar histórico git

### [LOW] Supabase service_role JWT
- **OWASP:** A01 Broken Access Control
- **Local:** `.env.local:18`
- **Evidência:** `eyJhbGciOiJI…(219 chars)`
- **Nota/Correção:** gitignored (não vai ao repo) — mitigado; ainda assim mover p/ env/secret manager e verificar histórico git

### [LOW] Stripe secret key
- **OWASP:** A02/A07 Cryptographic Failures / Secrets
- **Local:** `.env.local:6`
- **Evidência:** `sk_live_51Tn…(107 chars)`
- **Nota/Correção:** gitignored (não vai ao repo) — mitigado; ainda assim mover p/ env/secret manager e verificar histórico git

### [LOW] Stripe webhook secret
- **OWASP:** A02/A07 Cryptographic Failures / Secrets
- **Local:** `.env.local:7`
- **Evidência:** `whsec_DS7mjD…(38 chars)`
- **Nota/Correção:** gitignored (não vai ao repo) — mitigado; ainda assim mover p/ env/secret manager e verificar histórico git

### [INFO] Webhook valida assinatura: /api/webhook
- **OWASP:** A08 Software & Data Integrity
- **Nota/Correção:** rejeita sem assinatura (400) — OK

### [INFO] Referrer-Policy ausente
- **OWASP:** A05 Security Misconfiguration
- **Nota/Correção:** definir no-referrer/strict-origin

### [INFO] Permissions-Policy ausente
- **OWASP:** A05 Security Misconfiguration
- **Nota/Correção:** restringir APIs do browser

### [INFO] Tabela acessível (0 linhas): profiles
- **OWASP:** A01 Broken Access Control
- **Nota/Correção:** 200 sem linhas — RLS provavelmente OK (ou vazia)

### [INFO] Tabela acessível (0 linhas): subscriptions
- **OWASP:** A01 Broken Access Control
- **Nota/Correção:** 200 sem linhas — RLS provavelmente OK (ou vazia)

### [INFO] Tabela acessível (0 linhas): invoices
- **OWASP:** A01 Broken Access Control
- **Nota/Correção:** 200 sem linhas — RLS provavelmente OK (ou vazia)

### [INFO] Resumo Supabase
- **OWASP:** A01 Broken Access Control
- **Nota/Correção:** 3 tabelas candidatas acessíveis, 0 com LEITURA anônima de dados

## Plano de correção (prioridade)

1. **Crítico** — rotacionar segredos vazados + remover do código/histórico; fechar acesso anônimo (RLS).
2. **Alto** — cookies Secure/HttpOnly/SameSite, auth em rotas, XSS/redirect, webhook Stripe, deps CVE.
3. **Médio** — headers (HSTS/CSP/X-Frame), CORS restrito, rate limiting.
4. **Baixo/Info** — hardening incremental, remover headers de versão, Permissions-Policy.

> Após corrigir, reexecute os scanners (retest) para validar. Alinhado a OWASP Top 10 2021 / NIST CSF.
