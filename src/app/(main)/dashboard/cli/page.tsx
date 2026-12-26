"use client";

import { useState } from "react";

import {
  Apple,
  Boxes,
  Check,
  Cloud,
  Code2,
  Container,
  Copy,
  Download,
  KeyRound,
  Package,
  Server,
  Sparkles,
  Terminal,
} from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const BASE = "https://manager.sysresearch.com.br";

function Copyable({ code, label }: { code: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="group relative">
      {label && <p className="text-muted-foreground mb-1 text-xs font-medium">{label}</p>}
      <pre className="bg-zinc-950 text-zinc-100 overflow-x-auto rounded-lg border border-zinc-800 p-3 pr-10 font-mono text-xs leading-relaxed">
        {code}
      </pre>
      <button
        type="button"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(code);
            setCopied(true);
            toast.success("Copiado");
            setTimeout(() => setCopied(false), 1500);
          } catch {
            toast.error("Falha ao copiar");
          }
        }}
        className="absolute right-2 top-2 rounded-md p-1.5 text-zinc-400 transition hover:text-zinc-100 group-hover:opacity-100 md:opacity-0"
        title="Copiar"
      >
        {copied ? <Check className="size-4 text-emerald-400" /> : <Copy className="size-4" />}
      </button>
    </div>
  );
}

const methods = [
  { id: "curl", label: "curl", icon: Terminal },
  { id: "npm", label: "npm", icon: Package },
  { id: "docker", label: "Docker", icon: Container },
  { id: "brew", label: "Homebrew", icon: Apple },
  { id: "scoop", label: "Scoop", icon: Boxes },
  { id: "choco", label: "Chocolatey", icon: Boxes },
  { id: "winget", label: "winget", icon: Boxes },
  { id: "linux", label: "apt / snap", icon: Server },
  { id: "yay", label: "yay (AUR)", icon: Server },
  { id: "api", label: "API / Manual", icon: Cloud },
];

const features = [
  { icon: Sparkles, title: "Dashboard Global", desc: "MRR, ARR, LTV, churn, meta do mês e alertas de domínio/SSL." },
  {
    icon: Boxes,
    title: "Meus Produtos + CI/CD",
    desc: "SaaS + métricas Stripe/Supabase, GitHub Actions e forçar deploy.",
  },
  { icon: Code2, title: "Código-fonte", desc: "git clone, baixar .zip, ver árvore/arquivo e abrir no VS Code." },
  { icon: Server, title: "Infra & Deploy", desc: "Estabilidade da VPS (CPU/RAM/disco), containers Docker e backups." },
  {
    icon: KeyRound,
    title: "Todas as variáveis .env",
    desc: "Ver e exportar as env vars de UM ou de TODOS os SaaS de uma vez.",
  },
  {
    icon: Cloud,
    title: "Dados + Marketing/Suporte",
    desc: "Pipelines/Spark/SQL e visão de tráfego, e-mails e tickets.",
  },
];

export default function CliPage() {
  return (
    <div className="flex flex-col gap-6 p-4 md:p-6">
      {/* Hero */}
      <div className="relative overflow-hidden rounded-2xl border border-violet-500/30 bg-gradient-to-br from-violet-500/[0.08] via-transparent to-transparent p-6 md:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-4">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-violet-500/15 text-violet-500">
              <Terminal className="size-6" />
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-bold tracking-tight">
                  CLI <code className="text-violet-500">saas</code>
                </h1>
                <Badge variant="secondary">v3.0 · Node ≥ 18 · sem dependências</Badge>
              </div>
              <p className="text-muted-foreground mt-1 max-w-2xl text-sm">
                Gerencie todo o seu ecossistema pelo terminal — hub de engenharia e negócios com dashboard global,
                produtos, código-fonte e infraestrutura. Login com e-mail e senha.
              </p>
            </div>
          </div>
          <a
            href="/cli/saas.mjs"
            download
            className="inline-flex items-center gap-2 rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-violet-700"
          >
            <Download className="size-4" /> Baixar saas.mjs
          </a>
        </div>
      </div>

      {/* Features */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {features.map((f) => (
          <Card key={f.title}>
            <CardContent className="flex items-start gap-3 p-5">
              <span className="text-violet-500">
                <f.icon className="size-5" />
              </span>
              <div>
                <p className="font-semibold">{f.title}</p>
                <p className="text-muted-foreground mt-0.5 text-sm">{f.desc}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Instalação — abas por método */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <Download className="size-4 text-violet-500" /> Instalação — escolha seu método
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="curl">
            <div className="overflow-x-auto pb-2">
              <TabsList className="flex-wrap">
                {methods.map((m) => (
                  <TabsTrigger key={m.id} value={m.id} className="gap-1.5">
                    <m.icon className="size-3.5" /> {m.label}
                  </TabsTrigger>
                ))}
              </TabsList>
            </div>

            <TabsContent value="curl" className="space-y-3">
              <Copyable label="macOS / Linux / WSL (uma linha)" code={`curl -fsSL ${BASE}/cli/install.sh | sh`} />
              <Copyable label="Windows (PowerShell)" code={`irm ${BASE}/cli/install.ps1 | iex`} />
              <p className="text-muted-foreground text-xs">
                Instala o comando <code>saas</code> em ~/.local/bin (ou %LOCALAPPDATA%\\saas-cli).
              </p>
            </TabsContent>

            <TabsContent value="npm" className="space-y-3">
              <Copyable label="Global via npm" code={`npm install -g saas-manager-cli`} />
              <Copyable label="Executar sem instalar (npx)" code={`npx saas-manager-cli`} />
              <Copyable label="Do repositório (dev)" code={`cd cli && npm link   # cria o comando "saas"`} />
            </TabsContent>

            <TabsContent value="docker" className="space-y-3">
              <Copyable
                label="Rodar direto"
                code={`docker run -it --rm \\
  -v "$HOME/.config/saas-manager:/root/.config/saas-manager" \\
  ghcr.io/estevam5s/saas-manager-cli`}
              />
              <Copyable
                label="Build local"
                code={`docker build -t saas-cli packaging/docker && docker run -it --rm saas-cli`}
              />
            </TabsContent>

            <TabsContent value="brew" className="space-y-3">
              <Copyable label="Homebrew (macOS / Linux)" code={`brew install estevam5s/tap/saas-manager`} />
              <p className="text-muted-foreground text-xs">
                Formula em <code>packaging/brew/saas-manager.rb</code>.
              </p>
            </TabsContent>

            <TabsContent value="scoop" className="space-y-3">
              <Copyable
                label="Scoop (Windows)"
                code={`scoop bucket add estevam5s https://github.com/estevam5s/scoop-bucket
scoop install saas`}
              />
              <p className="text-muted-foreground text-xs">
                Manifest em <code>packaging/scoop/saas.json</code>.
              </p>
            </TabsContent>

            <TabsContent value="choco" className="space-y-3">
              <Copyable label="Chocolatey (Windows, admin)" code={`choco install saas-manager`} />
              <p className="text-muted-foreground text-xs">
                Pacote em <code>packaging/choco/</code>.
              </p>
            </TabsContent>

            <TabsContent value="winget" className="space-y-3">
              <Copyable label="winget (Windows)" code={`winget install estevam5s.SaaSManager`} />
              <p className="text-muted-foreground text-xs">
                Manifest em <code>packaging/winget/</code>.
              </p>
            </TabsContent>

            <TabsContent value="linux" className="space-y-3">
              <Copyable
                label="apt (Debian/Ubuntu) — via instalador"
                code={`sudo apt-get install -y nodejs && curl -fsSL ${BASE}/cli/install.sh | sh`}
              />
              <Copyable label="snap" code={`sudo snap install saas-manager --classic`} />
              <p className="text-muted-foreground text-xs">
                snapcraft em <code>packaging/snap/snapcraft.yaml</code>.
              </p>
            </TabsContent>

            <TabsContent value="yay" className="space-y-3">
              <Copyable label="Arch Linux (yay / paru)" code={`yay -S saas-manager-cli`} />
              <p className="text-muted-foreground text-xs">
                PKGBUILD em <code>packaging/aur/PKGBUILD</code>.
              </p>
            </TabsContent>

            <TabsContent value="api" className="space-y-3">
              <Copyable
                label="Baixar o binário/script diretamente"
                code={`curl -fsSL ${BASE}/cli/saas.mjs -o saas.mjs && node saas.mjs`}
              />
              <Copyable label="Metadados (versão/links) via API" code={`curl -fsSL ${BASE}/cli/version.json`} />
              <p className="text-muted-foreground text-xs">Ou use o botão “Baixar saas.mjs” no topo desta página.</p>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Uso */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <Terminal className="size-4 text-violet-500" /> Uso
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <Copyable label="Abrir o menu (login na 1ª vez)" code={`saas`} />
            <Copyable label="Apontar para outra API" code={`SAAS_API_BASE=${BASE} saas`} />
            <Copyable label="Versão / ajuda" code={`saas --version   #  saas --help`} />
          </CardContent>
        </Card>

        {/* Endpoints */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <Code2 className="size-4 text-violet-500" /> API consumida
            </CardTitle>
          </CardHeader>
          <CardContent className="text-muted-foreground space-y-1 font-mono text-xs">
            <p>
              <span className="text-emerald-500">POST</span> /api/admin/login
            </p>
            <p>
              <span className="text-sky-500">GET</span> /api/admin/overview — MRR/ARR/alertas
            </p>
            <p>
              <span className="text-sky-500">GET</span> /api/admin/saas · /saas/:slug
            </p>
            <p>
              <span className="text-sky-500">GET</span> /api/admin/saas/:slug/source?format=tree|file|zip
            </p>
            <p>
              <span className="text-sky-500">GET</span> /api/admin/infra — VPS · Docker · Backups
            </p>
            <p>
              <span className="text-amber-500">PATCH</span> /api/admin/saas/:slug — gestão
            </p>
            <p>
              <span className="text-sky-500">GET</span> /api/admin/logs
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Preview do menu (blueprint) */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Prévia do menu (hub)</CardTitle>
        </CardHeader>
        <CardContent>
          <pre className="overflow-x-auto rounded-lg bg-zinc-950 p-4 font-mono text-[11px] leading-relaxed text-zinc-100">
            {`  ███████╗ █████╗  █████╗ ███████╗   ███╗   ███╗ ██████╗  ██████╗
  ██╔════╝██╔══██╗██╔══██╗██╔════╝   ████╗ ████║██╔════╝ ██╔════╝
  ███████╗███████║███████║███████╗   ██╔████╔██║██║  ███╗██║
  ╚════██║██╔══██║██╔══██║╚════██║   ██║╚██╔╝██║██║   ██║██║
  ███████║██║  ██║██║  ██║███████║   ██║ ╚═╝ ██║╚██████╔╝╚██████╗
  ╚══════╝╚═╝  ╚═╝╚═╝  ╚═╝╚══════╝   ╚═╝     ╚═╝ ╚═════╝  ╚═════╝
`}
            <span className="text-violet-400"> SaaS Manager CLI</span>
            <span className="text-zinc-500"> · gerencie todo o seu ecossistema</span>
            {`

  +----------------------------------------------------------------+
  | 👋 Olá, Desenvolvedor                                          |
  +----------------------------------------------------------------+
  |  `}
            <span className="text-cyan-400">[1]</span>
            {` 📊 Dashboard Global      (Métricas Consolidadas)      |
  |  `}
            <span className="text-cyan-400">[2]</span>
            {` 📦 Meus Produtos         (SaaS, Repositórios & Código) |
  |  `}
            <span className="text-cyan-400">[3]</span>
            {` ☁️  Infraestrutura        (VPS, Docker & Backups)      |
  |  `}
            <span className="text-cyan-400">[4]</span>
            {` ⚙️  Configurações         (Tokens e Chaves API)        |
  |  `}
            <span className="text-red-400">[0]</span>
            {` 🚪 Sair                                              |
  +----------------------------------------------------------------+`}
          </pre>
        </CardContent>
      </Card>
    </div>
  );
}
