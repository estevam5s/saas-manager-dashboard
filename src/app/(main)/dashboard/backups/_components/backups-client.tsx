"use client";

import { useState } from "react";
import { HardDriveDownload, KeyRound, Package, Loader2, GitBranch } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

type SystemRow = {
  id: string; name: string; rel: string; group: string; package: string | null;
  has_credentials: boolean; size_bytes: number; category?: string | null;
  repo_url?: string | null; product_name?: string | null;
};

const mb = (b: number) => `${(b / 1024 / 1024).toFixed(1)} MB`;

export function BackupsClient({ systems }: { systems: SystemRow[] }) {
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState<string | null>(null);

  const filtered = systems.filter((s) =>
    !q || s.name.toLowerCase().includes(q.toLowerCase()) || (s.product_name ?? "").toLowerCase().includes(q.toLowerCase()) || (s.category ?? "").toLowerCase().includes(q.toLowerCase())
  );

  async function download(s: SystemRow) {
    setBusy(s.id);
    try {
      const r = await fetch(`/api/backups/download?id=${encodeURIComponent(s.id)}`);
      if (!r.ok) { alert("Falha no download"); return; }
      const blob = await r.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url; a.download = `${s.name}.tar.gz`; a.click();
      URL.revokeObjectURL(url);
    } finally { setBusy(null); }
  }

  return (
    <div className="flex flex-col gap-3">
      <Input placeholder="Filtrar por nome, produto ou categoria…" value={q} onChange={(e) => setQ(e.target.value)} className="max-w-sm" />
      <div className="rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Sistema</TableHead>
              <TableHead>Grupo</TableHead>
              <TableHead>Categoria</TableHead>
              <TableHead className="text-right">Tamanho</TableHead>
              <TableHead>Credenciais</TableHead>
              <TableHead className="text-right">Download</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.map((s) => (
              <TableRow key={s.id}>
                <TableCell>
                  <p className="font-medium">{s.product_name || s.name}</p>
                  <p className="text-muted-foreground flex items-center gap-1 text-xs">
                    {s.package && <><Package className="size-3" /> {s.package}</>}
                    {s.repo_url && <a href={s.repo_url} target="_blank" rel="noopener noreferrer" className="ml-1 inline-flex items-center gap-0.5 hover:underline"><GitBranch className="size-3" /> repo</a>}
                  </p>
                  <code className="text-muted-foreground text-[10px]">{s.rel}</code>
                </TableCell>
                <TableCell><Badge variant="outline">{s.group}</Badge></TableCell>
                <TableCell className="text-muted-foreground">{s.category ?? "—"}</TableCell>
                <TableCell className="text-right tabular-nums">{mb(s.size_bytes)}</TableCell>
                <TableCell>
                  {s.has_credentials ? (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600"><KeyRound className="size-3.5" /> incluídas</span>
                  ) : (
                    <span className="text-muted-foreground text-xs">—</span>
                  )}
                </TableCell>
                <TableCell className="text-right">
                  <Button size="sm" variant="outline" onClick={() => download(s)} disabled={busy === s.id}>
                    {busy === s.id ? <Loader2 className="size-4 animate-spin" /> : <><HardDriveDownload className="mr-1 size-4" /> .tar.gz</>}
                  </Button>
                </TableCell>
              </TableRow>
            ))}
            {filtered.length === 0 && (
              <TableRow><TableCell colSpan={6} className="text-muted-foreground py-8 text-center">Nenhum sistema.</TableCell></TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
