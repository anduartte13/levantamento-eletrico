import { embalagemMaterial } from "@/lib/compra-comercial";

export default function PrecoMaterial({ item, registro, comercial, caixaFixadores, onChange }) {
  const regra = embalagemMaterial(item, caixaFixadores);
  return <div className="flex min-w-40 flex-col gap-1 py-1">
    <input aria-label={`Preço de ${item.nome}`} type="number" min="0" step="0.01" placeholder="Sem preço" value={registro?.valor ?? ""}
      className="w-full rounded border border-input bg-background px-2 py-1 text-right text-foreground"
      onChange={(e) => onChange({ ...registro, valor: e.target.value })} />
    <select aria-label={`Unidade do preço de ${item.nome}`} value={comercial && regra ? registro?.base || "unidade" : "unidade"}
      className="w-full rounded border border-input bg-background px-1 py-1 text-xs text-foreground"
      onChange={(e) => onChange({ ...registro, base: e.target.value })}>
      <option value="unidade">R$ / {item.unidade}</option>
      {comercial && regra && <option value="embalagem">R$ / {regra.tipo} de {regra.tamanho} {regra.tipo === "caixa" ? "un" : "m"}</option>}
    </select>
  </div>;
}