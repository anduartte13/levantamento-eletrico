import { useState } from "react";
import { PackagePlus, RotateCcw, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { KITS_AMBIENTES, agruparMateriaisKit, prepararKit } from "@/lib/kits-ambientes";

const baseDoKit = (kit) => agruparMateriaisKit(kit.itens);

export default function KitsAmbientes({ onAdicionar }) {
  const [kitId, setKitId] = useState("banheiro");
  const [quantidade, setQuantidade] = useState("1");
  const [base, setBase] = useState(() => baseDoKit(KITS_AMBIENTES[0]));
  const [aviso, setAviso] = useState("");
  const kit = KITS_AMBIENTES.find((k) => k.id === kitId);
  let materiais = [];
  let erro = "";
  try { materiais = prepararKit(base, Number(quantidade)); }
  catch (e) { erro = e.message; }

  const trocar = (id) => {
    const escolhido = KITS_AMBIENTES.find((k) => k.id === id);
    if (!escolhido) return;
    setKitId(id); setBase(baseDoKit(escolhido)); setAviso("");
  };
  const adicionar = (event) => {
    event.preventDefault();
    if (erro || !materiais.length || !kit) return;
    try {
      onAdicionar(materiais);
      setAviso(`${quantidade} × ${kit.nome}: ${materiais.length} materiais incluídos no setor atual.`);
    } catch {
      setAviso("Não foi possível incluir o kit. Tente novamente.");
    }
  };

  return (
    <details className="modulo kits-ambientes mb-4">
      <summary>
        <div className="kits-titulo flex items-center gap-2 py-1">
          <PackagePlus className="size-5 shrink-0" aria-hidden="true" />
          <h2 className="text-base font-semibold">Kits rápidos por ambiente</h2>
        </div>
      </summary>
      <form onSubmit={adicionar} className="space-y-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className="campo">Ambiente
            <select value={kitId} onChange={(e) => trocar(e.target.value)}>
              {KITS_AMBIENTES.map((k) => <option key={k.id} value={k.id}>{k.nome}</option>)}
            </select>
          </label>
          <label className="campo">Quantidade de ambientes
            <input type="number" required min="1" step="1" value={quantidade} onChange={(e) => { setQuantidade(e.target.value); setAviso(""); }} />
          </label>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold">Materiais do ambiente</h3>
          <Button type="button" variant="ghost" onClick={() => { if (kit) setBase(baseDoKit(kit)); setAviso(""); }}>
            <RotateCcw aria-hidden="true" /> Restaurar padrão
          </Button>
        </div>
        <div className="kits-linha kits-colunas text-xs font-semibold" aria-hidden="true">
          <span>Material</span><span>Por ambiente</span><span>Total</span>
        </div>
        <div>
          {base.map((item, index) => (
            <div className="kits-linha" key={`${item.nome}||${item.unidade}`}>
              <div className="min-w-0 break-words text-sm">
                <span>{item.nome}</span>
                <div className="kits-legenda mt-1 text-xs">{item.categoria}</div>
              </div>
              <input className="w-full min-w-0" type="number" min="0" step={item.unidade === "m" || item.unidade === "kg" ? "0.01" : "1"}
                aria-label={`Quantidade por ambiente: ${item.nome}`} value={item.quantidade}
                onChange={(e) => { setBase((prev) => prev.map((i, n) => n === index ? { ...i, quantidade: e.target.value === "" ? "" : Number(e.target.value) } : i)); setAviso(""); }} />
              <span className="text-right text-sm tabular-nums">{erro ? "—" : `${Math.round(Number(item.quantidade) * Number(quantidade) * 100) / 100} ${item.unidade}`}</span>
            </div>
          ))}
        </div>
        {erro && <p role="alert" className="text-sm text-destructive">{erro}</p>}
        {!erro && !materiais.length && <p role="status" className="kits-legenda text-sm">Nenhum material selecionado.</p>}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="kits-legenda text-sm">{materiais.length} materiais · setor atual</span>
          <Button type="submit" disabled={!!erro || !materiais.length} className="min-h-11 whitespace-normal">
            <Plus aria-hidden="true" /> Adicionar kit ao setor
          </Button>
        </div>
        <p role="status" aria-live="polite" className="kits-titulo min-h-5 text-sm font-medium">{aviso}</p>
      </form>
    </details>
  );
}