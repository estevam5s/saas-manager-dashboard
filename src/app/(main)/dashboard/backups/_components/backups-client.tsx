"use client";

import { useMemo, useState } from "react";

import { useRouter } from "next/navigation";

import { CircleCheck, Download, ExternalLink, Lock, RefreshCw, Search, TriangleAlert } from "lucide-react";

import { Abas, Bloco, Colunas, Grade, Numero, Topo } from "@/components/bento";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { Copias } from "@/lib/copias";

const tamanho = (b: number) =>
  b >= 1024 ** 3
    ? `${(b / 1024 ** 3).toLocaleString("pt-BR", { maximumFractionDigits: 2 })} GB`
    : b >= 1024 ** 2
      ? `${(b / 1024 ** 2).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} MB`
      : `${Math.max(1, Math.round(b / 1024)).toLocaleString("pt-BR")} KB`;
const dia = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString("pt-BR", { day: "numeric", month: "long" });
const quando = (iso: string | null) =>
  iso
    ? new Date(iso).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short", timeZone: "America/Sao_Paulo" })
    : "sem data";

// O nome do arquivo traz o contêiner e o banco: saas_n8n-db-saas.dump
const ORIGENS: [RegExp, string][] = [
  [/^supabase_supabase-db-1-/, "Supabase da VPS"],
  [/^saas_chatwoot-db-/, "Chatwoot"],
  [/^saas_n8n-db-/, "n8n"],
  [/^saas_evolution-api-db-/, "Evolution"],
  [/^tempero/, "Tempero PDV"],
];
function banco(arquivo: string) {
  const [re, origem] = ORIGENS.find(([r]) => r.test(arquivo)) ?? [/^/, "Outros"];
  const nome = arquivo.replace(re, "").replace(/\.(dump|sql\.gz|json\.gz)$/, "");
  return { origem, nome: nome === "papeis" ? "usuários e permissões" : nome };
}
const ERRO_LEGIVEL = (e: string) =>
  /tempero.*402/i.test(e)
    ? "Tempero PDV: o Supabase bloqueou a leitura por cota de tráfego (402). Só volta quando a cota for liberada em Billing."
    : e;

export function BackupsClient({ dados, erro, agora }: { dados: Copias | null; erro: string | null; agora: number }) {
  const router = useRouter();
  const [busca, setBusca] = useState("");
  const [aba, setAba] = useState<"codigo" | "bancos">("codigo");
  const bancos = dados?.bancos ?? null;
  const [diaVisto, setDiaVisto] = useState(bancos?.dias[0]?.dia ?? "");
  const horas = bancos ? Math.floor((agora - bancos.em * 1000) / 3_600_000) : null;
  const velho = horas != null && horas > 36;
  const codigo = useMemo(() => {
    const t = busca.trim().toLowerCase();
    return (dados?.sistemas ?? []).filter((s) => !t || `${s.id} ${s.descricao ?? ""}`.toLowerCase().includes(t));
  }, [dados, busca]);
  const totalCodigo = (dados?.sistemas ?? []).reduce((t, s) => t + s.bytes, 0);
  const visto = bancos?.dias.find((d) => d.dia === diaVisto) ?? bancos?.dias[0];
  const totalBancos = (bancos?.dias ?? []).reduce((t, d) => t + d.arquivos.reduce((a, b) => a + b.bytes, 0), 0);

  const topo = (
    <Topo titulo="Backups" texto="O código de cada sistema, pronto para baixar, e os bancos de dados de cada noite.">
      <Button variant="outline" onClick={() => router.refresh()}>
        <RefreshCw className="size-4" /> Atualizar
      </Button>
    </Topo>
  );

  if (!dados)
    return (
      <div className="flex flex-col gap-3">
        {topo}
        <div role="alert" className="flex items-start gap-3 rounded-[26px] border bg-card p-5 text-sm">
          <TriangleAlert className="mt-0.5 size-5 shrink-0 text-amber-600" aria-hidden />
          <div>
            <p className="font-medium">Não consegui ler as cópias</p>
            <p className="text-muted-foreground">{erro}</p>
          </div>
        </div>
      </div>
    );

  return (
    <div className="flex flex-col gap-3">
      {topo}

      <Grade>
        <Numero
          tom={velho || horas == null ? "escuro" : "cor"}
          rotulo="Última cópia dos bancos"
          valor={horas == null ? "sem dado" : horas < 1 ? "agora" : `há ${horas} h`}
          nota={bancos ? dia(bancos.dia) : undefined}
        />
        <Numero rotulo="Sistemas com código" valor={dados.sistemas.length} nota={tamanho(totalCodigo)} />
        <Bloco
          titulo="Tamanho por noite"
          nota={bancos ? `Guardadas por ${bancos.guarda_dias} dias` : undefined}
          className="sm:col-span-2 lg:row-span-2"
        >
          <Colunas
            formato="mb"
            dados={[...(bancos?.dias ?? [])].reverse().map((d) => ({
              nome: dia(d.dia),
              valor: d.arquivos.reduce((a, b) => a + b.bytes, 0) / 1024 ** 2,
            }))}
          />
        </Bloco>
        <Numero
          rotulo="Bancos na última noite"
          valor={bancos?.dias[0]?.arquivos.length ?? 0}
          nota={`${bancos?.dias.length ?? 0} noites, ${tamanho(totalBancos)}`}
        />
        <Bloco titulo="Resultado da última cópia">
          <div className="flex items-start gap-2 text-sm">
            {bancos?.ok && !velho ? (
              <CircleCheck className="mt-0.5 size-5 shrink-0 text-[color:var(--bt-tinta)]" aria-hidden />
            ) : (
              <TriangleAlert className="mt-0.5 size-5 shrink-0 text-amber-600" aria-hidden />
            )}
            <div className="min-w-0 space-y-1">
              <p className="font-medium">
                {!bancos
                  ? "Os bancos não foram lidos."
                  : velho
                    ? "Atrasada: a última tem mais de 36 horas."
                    : bancos.ok
                      ? "Terminou sem erro."
                      : `Terminou com ${bancos.erros.length === 1 ? "um aviso" : `${bancos.erros.length} avisos`}.`}
              </p>
              {bancos?.erros.map((e) => (
                <p key={e} className="break-words text-[13px] text-muted-foreground">
                  {ERRO_LEGIVEL(e)}
                </p>
              ))}
            </div>
          </div>
        </Bloco>
      </Grade>

      <section className="rounded-[26px] border bg-card p-5">
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <Abas
            rotulo="Tipo de cópia"
            valor={aba}
            aoMudar={setAba}
            opcoes={[
              ["codigo", "Código dos sistemas", dados.sistemas.length],
              ["bancos", "Bancos de dados", visto?.arquivos.length ?? 0],
            ]}
          />
          {aba === "codigo" ? (
            <div className="relative ml-auto w-full sm:w-72">
              <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
              <Input
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                aria-label="Buscar sistema"
                placeholder="Buscar sistema"
                className="pl-9"
              />
            </div>
          ) : (
            <select
              value={visto?.dia}
              onChange={(e) => setDiaVisto(e.target.value)}
              aria-label="Noite da cópia"
              className="ml-auto h-9 rounded-md border bg-background px-3 text-sm"
            >
              {(bancos?.dias ?? []).map((d) => (
                <option key={d.dia} value={d.dia}>
                  {dia(d.dia)}
                </option>
              ))}
            </select>
          )}
        </div>

        <div className="overflow-x-auto">
          {aba === "codigo" ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Sistema</TableHead>
                  <TableHead>Copiado em</TableHead>
                  <TableHead className="text-right">Arquivos</TableHead>
                  <TableHead className="text-right">Tamanho</TableHead>
                  <TableHead className="text-right">
                    <span className="sr-only">Baixar</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {codigo.map((s) => {
                  return (
                    <TableRow key={s.id}>
                      <TableCell className="max-w-[28rem]">
                        <p className="flex items-center gap-1.5 font-medium">
                          {s.nome}
                          {s.privado && (
                            <Lock className="size-3 text-muted-foreground" aria-label="Repositório privado" />
                          )}
                          {s.url && (
                            <a
                              href={s.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label={`Abrir ${s.nome} no GitHub`}
                            >
                              <ExternalLink className="size-3 text-muted-foreground" />
                            </a>
                          )}
                        </p>
                        <p className="truncate text-[13px] text-muted-foreground">
                          {s.conta}
                          {s.descricao && `, ${s.descricao}`}
                        </p>
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-[13px]">{quando(s.em)}</TableCell>
                      <TableCell className="text-right font-mono text-[13px] tabular-nums">
                        {s.arquivos.toLocaleString("pt-BR")}
                      </TableCell>
                      <TableCell className="text-right font-mono text-[13px] tabular-nums">
                        {tamanho(s.bytes)}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button asChild size="sm" variant="outline">
                          {/* Link comum: o navegador grava direto no disco, sem carregar o arquivo inteiro na memória. */}
                          <a
                            href={`/api/backups/download?id=${encodeURIComponent(s.id)}`}
                            download={`${s.nome}.tar.gz`}
                          >
                            <Download className="size-4" /> Baixar
                          </a>
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
                {codigo.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={5} className="py-8 text-center text-muted-foreground">
                      Nenhum sistema com esse nome.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Banco</TableHead>
                  <TableHead>Origem</TableHead>
                  <TableHead className="text-right">Tamanho</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(visto?.arquivos ?? []).map((a) => {
                  const b = banco(a.nome);
                  return (
                    <TableRow key={a.nome}>
                      <TableCell className="font-medium">{b.nome}</TableCell>
                      <TableCell className="text-muted-foreground">{b.origem}</TableCell>
                      <TableCell className="text-right font-mono text-[13px] tabular-nums">
                        {tamanho(a.bytes)}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </div>
        <p className="mt-4 text-[13px] text-muted-foreground">
          {aba === "codigo"
            ? "O código vem do GitHub, sem .env nem pastas de instalação. As chaves de cada sistema ficam no Cofre."
            : "Os bancos têm dados de clientes, então não saem pela internet: a cópia vai todo dia às 9h para o seu Mac, em ~/Backups/vps."}
        </p>
      </section>
    </div>
  );
}
