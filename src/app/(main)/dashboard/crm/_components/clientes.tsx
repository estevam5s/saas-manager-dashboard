"use client";

import { useState } from "react";

import { Search } from "lucide-react";

import { Bloco, Selo } from "@/components/bento";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { dataBR } from "@/lib/formatos";

type Cliente = { id: string; nome: string; email: string | null; plano: string; situacao: string; desde: string };
const tom = (s: string) => (s === "Pagando" ? "bom" : s === "Em teste" ? "lilas" : s === "Atrasada" || s === "Não paga" ? "atencao" : "neutro");

export function ClientesCrm({ clientes }: { clientes: Cliente[] }) {
  const [busca, setBusca] = useState("");
  const [quantos, setQuantos] = useState(8);
  const t = busca.trim().toLowerCase();
  const lista = clientes.filter((c) => !t || `${c.nome} ${c.email ?? ""} ${c.plano}`.toLowerCase().includes(t));
  return (
    <Bloco
      titulo="Clientes"
      acao={
        <div className="relative w-full sm:w-56">
          <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <Input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Nome, e-mail ou plano" aria-label="Buscar cliente" className="pl-9" />
        </div>
      }
    >
      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Cliente</TableHead>
              <TableHead>Plano</TableHead>
              <TableHead>Assinatura</TableHead>
              <TableHead>Desde</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {lista.slice(0, quantos).map((c) => (
              <TableRow key={c.id}>
                <TableCell>
                  <div className="font-medium">{c.nome}</div>
                  {c.email && c.email !== c.nome && <div className="text-[13px] text-muted-foreground">{c.email}</div>}
                </TableCell>
                <TableCell>{c.plano}</TableCell>
                <TableCell>
                  <Selo tom={tom(c.situacao)}>{c.situacao}</Selo>
                </TableCell>
                <TableCell className="text-muted-foreground">{dataBR(c.desde)}</TableCell>
              </TableRow>
            ))}
            {!lista.length && (
              <TableRow>
                <TableCell colSpan={4} className="py-10 text-center text-muted-foreground">
                  {clientes.length ? "Ninguém com esse nome." : "Nenhum cliente ainda."}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
      {lista.length > quantos && (
        <Button variant="outline" className="mt-4 self-center" onClick={() => setQuantos(quantos + 12)}>
          Mostrar mais
        </Button>
      )}
    </Bloco>
  );
}
