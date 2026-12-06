import { useState } from "react";
import { Copy, Layers } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { duplicarPavimentos } from "@/lib/local-storage-api";

export default function DuplicadorPavimentos({ origem, onFechar, onConcluir }) {
  const [quantidade, setQuantidade] = useState("9");
  const [inicio, setInicio] = useState("2");
  const [prefixo, setPrefixo] = useState("Pavimento");
  const [copiarAdquiridos, setCopiarAdquiridos] = useState(false);
  const [erro, setErro] = useState("");
  const [salvando, setSalvando] = useState(false);
  const qtd = Number(quantidade);
  const primeiro = Number(inicio);
  const valido = prefixo.trim() && Number.isSafeInteger(qtd) && qtd >= 1 && qtd <= 100 && Number.isSafeInteger(primeiro) && primeiro >= 1;
  const campo = "mt-1 h-11 w-full rounded border border-input bg-background px-3 text-base text-foreground";
  const salvar = (event) => {
    event.preventDefault();
    if (salvando) return;
    setSalvando(true);
    try {
      const novos = duplicarPavimentos(origem.id, { quantidade: qtd, inicio: primeiro, prefixo, copiarAdquiridos });
      onConcluir(novos);
    } catch (error) {
      setErro(error instanceof Error ? error.message : "Não foi possível duplicar os pavimentos.");
      setSalvando(false);
    }
  };
  return (
    <Dialog open onOpenChange={(aberto) => { if (!aberto && !salvando) onFechar(); }}>
      <DialogContent className="max-h-[90dvh] w-[calc(100%-2rem)] overflow-y-auto rounded-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 tracking-normal"><Layers aria-hidden="true" /> Duplicar pavimento / setor</DialogTitle>
          <DialogDescription className="break-words">Origem: {origem.setor || "Principal"} · {origem.nome}</DialogDescription>
        </DialogHeader>
        <form onSubmit={salvar} className="grid gap-4">
          <label className="text-sm font-medium">Nome dos novos setores
            <input className={campo} required maxLength={80} value={prefixo} onChange={(e) => setPrefixo(e.target.value)} />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="text-sm font-medium">Quantidade de cópias
              <input className={campo} type="number" min="1" max="100" step="1" required value={quantidade} onChange={(e) => setQuantidade(e.target.value)} />
            </label>
            <label className="text-sm font-medium">Número inicial
              <input className={campo} type="number" min="1" step="1" required value={inicio} onChange={(e) => setInicio(e.target.value)} />
            </label>
          </div>
          {valido && <div className="border-l-2 border-primary bg-muted p-3 text-sm text-foreground break-words">
            <p className="font-medium">{prefixo.trim()} {primeiro}{qtd > 1 ? ` até ${prefixo.trim()} ${primeiro + qtd - 1}` : ""}</p>
            <p className="mt-1 text-muted-foreground">{qtd} {qtd === 1 ? "novo setor" : "novos setores"} · Original preservado</p>
          </div>}
          <label className="flex min-h-11 items-center gap-3 text-sm">
            <input type="checkbox" checked={copiarAdquiridos} onChange={(e) => setCopiarAdquiridos(e.target.checked)} />
            Copiar marcações de materiais adquiridos
          </label>
          {erro && <p role="alert" className="text-sm text-destructive">{erro}</p>}
          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" className="h-11" onClick={onFechar} disabled={salvando}>Cancelar</Button>
            <Button type="submit" className="h-11" disabled={!valido || salvando}><Copy aria-hidden="true" /> {salvando ? "Criando…" : "Criar pavimentos"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}