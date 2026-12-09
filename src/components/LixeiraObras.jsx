import { useState } from "react";
import { RotateCcw, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { listarLixeira, restaurarDaLixeira, excluirDaLixeira } from "@/lib/local-storage-api";

export default function LixeiraObras({ onFechar, onRestaurar }) {
  const [registros, setRegistros] = useState(() => listarLixeira());
  const [mensagem, setMensagem] = useState("");
  const [erro, setErro] = useState("");
  const executar = (acao) => {
    setErro("");
    try { acao(); setRegistros(listarLixeira()); }
    catch (e) { setErro(e instanceof Error ? e.message : "Não foi possível concluir a operação."); }
  };
  return (
    <Dialog open onOpenChange={(aberto) => { if (!aberto) onFechar(); }}>
      <DialogContent className="max-h-[90dvh] w-[calc(100%-2rem)] overflow-y-auto rounded-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 tracking-normal"><Trash2 aria-hidden="true" /> Lixeira</DialogTitle>
          <DialogDescription>Obras e setores podem ser recuperados por 30 dias após a exclusão.</DialogDescription>
        </DialogHeader>
        {!registros.length && <p className="py-6 text-center text-sm text-muted-foreground">A Lixeira está vazia.</p>}
        <ul className="divide-y divide-border">
          {registros.map((r) => (
            <li key={r.id} className="grid gap-3 py-4">
              <div className="min-w-0">
                <p className="break-words font-medium">{r.nome || "Obra sem nome"}</p>
                <p className="text-sm text-muted-foreground">{r.obras[0]?.pai ? "Setor" : `Obra · ${r.obras.length - 1} setores`} · Excluído em {new Date(r.excluidoEm).toLocaleDateString("pt-BR")}</p>
                <p className="text-sm text-muted-foreground">{Math.ceil((r.excluidoEm + 30 * 86400000 - Date.now()) / 86400000)} dias restantes</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" className="min-h-11" onClick={() => executar(() => {
                  const id = restaurarDaLixeira(r.id); onRestaurar(id); setMensagem(`${r.nome || "Obra"} restaurado.`);
                })}><RotateCcw aria-hidden="true" /> Restaurar</Button>
                <Button variant="ghost" className="min-h-11 text-destructive" onClick={() => {
                  if (window.confirm(`Excluir definitivamente "${r.nome}"? Esta ação não pode ser desfeita.`)) executar(() => {
                    excluirDaLixeira(r.id); setMensagem("Item excluído definitivamente.");
                  });
                }}><Trash2 aria-hidden="true" /> Excluir definitivamente</Button>
              </div>
            </li>
          ))}
        </ul>
        {mensagem && <p role="status" className="text-sm">{mensagem}</p>}
        {erro && <p role="alert" className="text-sm text-destructive">{erro}</p>}
      </DialogContent>
    </Dialog>
  );
}