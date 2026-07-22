# `saas` — CLI de gerenciamento do ecossistema SaaS

CLI colorida e interativa para gerenciar **todos os seus SaaS pelo terminal**: login com e-mail e senha, visão geral com métricas, listagem, detalhe completo (env vars, métricas, finanças, ofertas, logs) e **acesso ao código-fonte completo** (árvore de arquivos, ver arquivo, baixar ZIP). Zero dependências — só Node.js ≥ 18.

## Instalação

```bash
cd cli
npm link          # cria o comando global "saas"
# (ou rode direto: node saas.mjs)
```

## Uso

```bash
saas              # abre o menu; pede e-mail e senha na 1ª vez
```

Aponte para outra instância da API (padrão: `https://saas-manager-three.vercel.app`):

```bash
SAAS_API_BASE=https://seu-dominio saas
```

A sessão (token) fica salva em `~/.saas-cli.json` (permissão 600).

## Menu

| Opção | Função |
|-------|--------|
| 📊 Visão geral | totais de SaaS, clientes, MRR, receita, custo e lucro |
| 🗂 Listar SaaS | tabela colorida de todos os SaaS com status e MRR |
| 🔎 Abrir SaaS | detalhe completo → **[c]ódigo, [e]nv, [g]erenciar, [a]brir** |
| 📦 Código-fonte | árvore de arquivos, ver conteúdo de um arquivo, baixar `.zip` |
| 🕑 Logs | atividade recente de todo o sistema |
| ⚙️ Configurações | trocar API base, usar chave de máquina, logout |

## Autenticação

- **Login (email+senha)** → valida no Supabase, exige papel `admin`, guarda o token.
- **Chave de máquina** (CI/automação): configure `ADMIN_CLI_KEY` no servidor e use a opção *Configurações → chave de máquina* (envia `x-admin-key`).

## API consumida (`/api/admin/*`)

- `POST /login` · `GET /overview` · `GET /saas` · `GET /saas/:slug`
- `GET /saas/:slug/source?format=tree|file&path=…|zip`
- `GET /logs` · `PATCH /saas/:slug` (gestão)

Todas exigem admin (token de sessão, cookie do painel, ou `ADMIN_CLI_KEY`).
