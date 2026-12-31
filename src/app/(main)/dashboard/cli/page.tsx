"use client";

import { useEffect, useState } from "react";

import { Check, Copy, Download } from "lucide-react";
import { toast } from "sonner";

import { Abas, Bloco, Grade, Numero, Selo, type TomSelo, Topo } from "@/components/bento";
import { Button } from "@/components/ui/button";

const BASE = "https://manager.sysresearch.com.br";

function Comando({ rotulo, codigo }: { rotulo: string; codigo: string }) {
  const [ok, setOk] = useState(false);
  return (
    <div>
      <p className="mb-1.5 text-[13px] text-muted-foreground">{rotulo}</p>
      <div className="flex items-center gap-2 rounded-2xl bg-foreground py-2 pr-2 pl-4 text-background">
        <code className="min-w-0 flex-1 overflow-x-auto whitespace-pre py-1 font-mono text-[13px] [scrollbar-width:none]">
          {codigo}
        </code>
        <button
          type="button"
          aria-label={`Copiar: ${rotulo}`}
          className="grid size-9 shrink-0 place-items-center rounded-xl outline-hidden hover:bg-background/15 focus-visible:ring-2 focus-visible:ring-background"
          onClick={() =>
            navigator.clipboard.writeText(codigo).then(
              () => {
                setOk(true);
                setTimeout(() => setOk(false), 1500);
              },
              () => toast.error("O navegador não deixou copiar."),
            )
          }
        >
          {ok ? <Check className="size-4 text-[color:var(--bt-cor)]" /> : <Copy className="size-4" />}
        </button>
      </div>
    </div>
  );
}

const FORMAS = {
  mac: {
    texto: "Instala o comando saas em ~/.local/bin. Precisa do Node 18 ou mais novo.",
    comandos: [["macOS, Linux ou WSL, em uma linha", `curl -fsSL ${BASE}/cli/install.sh | sh`]],
  },
  windows: {
    texto: "Instala em %LOCALAPPDATA%\\saas-cli. Rode no PowerShell, com o Node 18 ou mais novo.",
    comandos: [["PowerShell, em uma linha", `irm ${BASE}/cli/install.ps1 | iex`]],
  },
  direto: {
    texto: "Um arquivo só, sem dependências. Dá para guardar onde quiser.",
    comandos: [
      ["Baixar e abrir", `curl -fsSL ${BASE}/cli/saas.mjs -o saas.mjs && node saas.mjs`],
      ["Ver a versão no ar", `curl -fsSL ${BASE}/cli/version.json`],
    ],
  },
} as const;

const FAZ = [
  ["Visão geral", "Receita, assinantes, sobra do mês e avisos de domínio e certificado."],
  ["Produtos", "Cada sistema com as métricas, o GitHub Actions e o pedido de nova publicação."],
  ["Código", "Clonar, baixar em zip, ver arquivos e abrir no VS Code."],
  ["Servidor", "Processador, memória, disco, contêineres e backups da VPS."],
  ["Variáveis", "Ver e exportar o .env de um sistema ou de todos."],
  ["Marketing e suporte", "Visitas, e-mails e chamados."],
];

const ROTAS: [string, TomSelo, string, string][] = [
  ["POST", "bom", "/api/admin/login", "Entrar"],
  ["GET", "lilas", "/api/admin/overview", "Números da carteira"],
  ["GET", "lilas", "/api/admin/saas", "Lista de sistemas"],
  ["GET", "lilas", "/api/admin/saas/:slug", "Um sistema"],
  ["PATCH", "atencao", "/api/admin/saas/:slug", "Mudar o cadastro"],
  ["GET", "lilas", "/api/admin/saas/:slug/source", "Código, em árvore, arquivo ou zip"],
  ["GET", "lilas", "/api/admin/infra", "VPS, contêineres e backups"],
  ["GET", "lilas", "/api/admin/logs", "Registro do que foi feito"],
];

export default function CliPage() {
  const [forma, setForma] = useState<keyof typeof FORMAS>("mac");
  const [versao, setVersao] = useState("lendo");
  useEffect(() => {
    if (/Win/.test(navigator.userAgent)) setForma("windows");
    fetch("/cli/version.json")
      .then((r) => r.json())
      .then((v) => setVersao(v.version))
      .catch(() => setVersao("sem dado"));
  }, []);
  const f = FORMAS[forma];
  return (
    <div className="flex flex-col gap-3">
      <Topo
        titulo="CLI saas"
        texto="O Saastra no terminal. Entra com o mesmo e-mail, a mesma senha e o código do Telegram."
      >
        <Button asChild>
          <a href="/cli/saas.mjs" download>
            <Download className="size-4" /> Baixar saas.mjs
          </a>
        </Button>
      </Topo>

      <Grade>
        <Numero tom="cor" rotulo="Versão no ar" valor={versao} nota="Node 18 ou mais novo" />
        <Bloco
          titulo="Instalar"
          className="sm:col-span-1 lg:col-span-3"
          acao={
            <Abas
              rotulo="Sistema"
              valor={forma}
              aoMudar={setForma}
              opcoes={[
                ["mac", "Mac e Linux"],
                ["windows", "Windows"],
                ["direto", "Só o arquivo"],
              ]}
            />
          }
        >
          <div className="flex flex-col gap-3">
            {f.comandos.map(([r, c]) => (
              <Comando key={r} rotulo={r} codigo={c} />
            ))}
            <p className="text-[13px] text-muted-foreground">{f.texto}</p>
          </div>
        </Bloco>

        <Bloco titulo="Usar" className="sm:col-span-2">
          <div className="flex flex-col gap-3">
            <Comando rotulo="Abrir o menu. Na primeira vez, pede para entrar" codigo="saas" />
            <Comando rotulo="Versão e ajuda" codigo="saas --version && saas --help" />
            <Comando rotulo="Falar com outro endereço do Saastra" codigo={`SAAS_API_BASE=${BASE} saas`} />
          </div>
        </Bloco>
        <Bloco titulo="O que dá para fazer" className="sm:col-span-2">
          <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
            {FAZ.map(([t, d]) => (
              <div key={t}>
                <dt className="font-medium text-sm">{t}</dt>
                <dd className="mt-0.5 text-[13px] text-muted-foreground">{d}</dd>
              </div>
            ))}
          </dl>
        </Bloco>
      </Grade>

      <Bloco titulo="Rotas que a CLI usa" nota="Todas pedem conta de administrador com o segundo fator em dia.">
        <ul className="divide-y">
          {ROTAS.map(([m, tom, r, d]) => (
            <li key={m + r} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2.5 text-sm">
              <span className="w-16">
                <Selo tom={tom}>{m}</Selo>
              </span>
              <code className="min-w-0 break-all font-mono text-[13px] sm:w-80">{r}</code>
              <span className="text-muted-foreground max-sm:w-full">{d}</span>
            </li>
          ))}
        </ul>
      </Bloco>
    </div>
  );
}
