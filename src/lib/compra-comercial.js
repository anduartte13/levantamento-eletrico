// Pure purchase conversion: stored quantities never change.
export function embalagemMaterial(item, caixaFixadores = 100) {
  const nome = item.nome || "";
  const unidade = item.unidade;
  const barra = nome.match(/\bbarra\s+(\d+(?:[.,]\d+)?)\s*m\b/i);
  const comprimento = barra ? Number(barra[1].replace(",", ".")) : null;
  if (comprimento) return { tamanho: comprimento, tipo: "barra", jaEmbalado: unidade !== "m" };
  if (unidade === "m") {
    const cabo = nome.match(/^(?:Cabo flexível|Fio flexível)\s+(\d+(?:[.,]\d+)?)\s*mm²/i);
    if (cabo) {
      const bitola = Number(cabo[1].replace(",", "."));
      if (bitola >= 1.5 && bitola <= 10) return { tamanho: 100, tipo: "rolo" };
    }
    if (/^(Eletroduto|Eletrocalha|Leito para cabos|Perfilado)\b/i.test(nome) && !/corrugado|flexível/i.test(nome)) return { tamanho: 3, tipo: "barra" };
    if (/^Tubo\b/i.test(nome)) {
      if (/cobre/i.test(nome)) return { tamanho: 5, tipo: "barra" };
      if (/Aquatherm|CPVC|PPR/i.test(nome)) return { tamanho: 3, tipo: "barra" };
      if (/PVC soldável|esgoto|ranhurado|groov|aço/i.test(nome)) return { tamanho: 6, tipo: "barra" };
    }
  }
  if (["un", "pç", "pc"].includes(unidade)) {
    if (/^(Parabolt|Chumbador)\b/i.test(nome)) return { tamanho: 50, tipo: "caixa" };
    if (/^(Parafuso|Porca|Arruela|Bucha)\b/i.test(nome)) return { tamanho: caixaFixadores === 50 ? 50 : 100, tipo: "caixa" };
    if (/^(Eletroduto|Eletrocalha|Leito para cabos|Perfilado)\b/i.test(nome) && !/corrugado|flexível/i.test(nome)) return { tamanho: 3, tipo: "barra", jaEmbalado: true };
  }
  return null;
}

export function calcularCompra(item, perda = 0, comercial = false, caixaFixadores = 100) {
  const medida = Number(item.quantidade);
  const necessaria = perda && item.unidade === "m" ? Math.ceil(medida * (1 + perda / 100)) : medida;
  if (!comercial) return { quantidade: necessaria, embalagem: "" };
  const regra = embalagemMaterial(item, caixaFixadores);
  if (!regra) return { quantidade: Math.ceil(necessaria), embalagem: "" };
  const pacotes = Math.ceil(necessaria / (regra.jaEmbalado ? 1 : regra.tamanho));
  const quantidade = regra.jaEmbalado ? pacotes : pacotes * regra.tamanho;
  const fmt = (n) => String(n).replace(".", ",");
  return {
    quantidade,
    embalagem: `${pacotes} ${regra.tipo}${pacotes === 1 ? "" : "s"} de ${fmt(regra.tamanho)} ${regra.tipo === "caixa" ? "un" : "m"}${regra.jaEmbalado ? ` (${fmt(pacotes * regra.tamanho)} m)` : ""}`,
  };
}

export function textoCompra(item, perda, comercial, caixaFixadores) {
  const compra = calcularCompra(item, perda, comercial, caixaFixadores);
  return `${String(compra.quantidade).replace(".", ",")} ${item.unidade}${compra.embalagem ? ` · ${compra.embalagem}` : ""}`;
}