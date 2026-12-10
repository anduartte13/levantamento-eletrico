import { calcularCompra, embalagemMaterial } from "./compra-comercial.js";

export const CHAVE_PRECOS = "orcamento:precos";
export const moeda = (valor) => Number(valor).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
export const chavePreco = (item) => JSON.stringify([item.nome.trim().toLowerCase(), item.unidade]);

export function calcularCusto(item, precos, perda = 0, comercial = false, caixaFixadores = 100) {
  const compra = calcularCompra(item, perda, comercial, caixaFixadores);
  const regra = embalagemMaterial(item, caixaFixadores);
  const registro = precos[chavePreco(item)];
  const informado = registro?.valor !== "" && registro?.valor != null && Number.isFinite(Number(registro.valor)) && Number(registro.valor) >= 0;
  const porPacote = comercial && regra && registro?.base === "embalagem";
  const quantidade = porPacote ? compra.quantidade / (regra.jaEmbalado ? 1 : regra.tamanho) : compra.quantidade;
  const unidadePreco = porPacote ? `${regra.tipo} de ${regra.tamanho} ${regra.tipo === "caixa" ? "un" : "m"}` : item.unidade;
  const preco = informado ? Math.round(Number(registro.valor) * 100) / 100 : null;
  return { quantidade, unidadePreco, preco, subtotal: informado ? Math.round(quantidade * preco * 100) / 100 : null };
}

export function resumirOrcamento(grupos, precos, perda, comercial, caixaFixadores) {
  let centavos = 0, semPreco = 0;
  for (const grupo of grupos) for (const item of grupo.itens) {
    const custo = calcularCusto(item, precos, perda, comercial, caixaFixadores);
    if (custo.subtotal === null) semPreco++;
    else centavos += Math.round(custo.subtotal * 100);
  }
  return { total: centavos / 100, semPreco };
}