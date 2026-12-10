// Ordenação, margem de perda e exportações (PDF / Excel)
import { calcularCompra } from "./compra-comercial.js";
import { calcularCusto, moeda, resumirOrcamento } from "./orcamento.js";
import { nomeEmpresa, detalhesEmpresa } from "./empresa.js";
import logoPadrao from "../assets/logo-watts.jpg.asset.json";

const RE_CABO = /^Cabo flexível\s+([\d.,]+)mm²\s+—\s+(.+)$/i;

export function compararItens(a, b) {
  const ca = a.nome.match(RE_CABO);
  const cb = b.nome.match(RE_CABO);
  if (ca && cb) {
    const ba = parseFloat(ca[1].replace(",", "."));
    const bb = parseFloat(cb[1].replace(",", "."));
    if (ba !== bb) return ba - bb;
    const pa = /^preto$/i.test(ca[2].trim()) ? 0 : 1;
    const pb = /^preto$/i.test(cb[2].trim()) ? 0 : 1;
    if (pa !== pb) return pa - pb;
    return ca[2].localeCompare(cb[2], "pt-BR");
  }
  const fa = chaveFixador(a.nome);
  const fb = chaveFixador(b.nome);
  if (fa && fb) {
    if (fa.familia !== fb.familia) return fa.familia.localeCompare(fb.familia, "pt-BR");
    return fa.ordem - fb.ordem;
  }
  return chaveOrdenacao(a.nome).localeCompare(chaveOrdenacao(b.nome), "pt-BR");
}

// Conjuntos de fixação: Barra roscada/Parafuso -> Porca -> Arruela, juntos por bitola
const RE_FIX = /^(Barra roscada|Parafuso|Porca|Arruela)\b(.*?)(\d+\/\d+"|M\d+)/i;
function chaveFixador(nome) {
  if (/^Parafuso com bucha \(abraçadeira/i.test(nome)) return null;
  const m = nome.match(RE_FIX);
  if (!m) return null;
  const tipo = m[1].toLowerCase();
  const rosca = /barra roscada/i.test(nome);
  const ordem = tipo === "barra roscada" ? 0 : tipo === "parafuso" ? 1 : tipo === "porca" ? 2 : 3;
  return { familia: `${rosca ? "Barra roscada" : "Parafuso"} ${m[3]}`, ordem };
}
// Itens fora de conjunto são posicionados junto ao nome da família (Parafuso...)
function chaveOrdenacao(nome) {
  const b = nome.match(/^Parafuso com bucha \(abraçadeira eletroduto (.+)\)$/i);
  if (b) return `Abraçadeira tipo D com cunha ${b[1]} ~`;
  const f = chaveFixador(nome);
  return f ? f.familia : nome;
}

export const OPCOES_PERDA = [0, 3, 5, 10];

// Perda aplica-se a itens medidos em metros (cabos, eletrodutos, calhas, tubos)
export function qtdCompra(item, perda) {
  return calcularCompra(item, perda).quantidade;
}

const fmt = (n) => String(n).replace(".", ",");
const nomeArquivo = (obra, ext) => `${(obra || "levantamento").replace(/[^\w\-]+/g, "-")}.${ext}`;

export async function gerarPDF({ obra, subtitulo, grupos, perda, comercial = false, caixaFixadores = 100, empresa = {}, orcamento = false, precos = {} }) {
  const { jsPDF } = await import("jspdf");
  const autoTable = (await import("jspdf-autotable")).default;
  const doc = new jsPDF();
  try {
    const imagem = new Image(); imagem.src = empresa.logo || logoPadrao.url; await imagem.decode();
    const escala = Math.min(24 / imagem.width, 24 / imagem.height);
    doc.addImage(imagem, empresa.logo ? "PNG" : "JPEG", 172, 12, imagem.width * escala, imagem.height * escala);
  } catch { /* O relatório continua disponível quando a imagem não puder ser carregada. */ }
  let y = 15;
  const escrever = (texto, tamanho, largura) => {
    doc.setFontSize(tamanho);
    const linhas = doc.splitTextToSize(texto, largura);
    doc.text(linhas, 14, y); y += linhas.length * tamanho * 0.42 + 2;
  };
  escrever(nomeEmpresa(empresa), 14, 150);
  for (const linha of detalhesEmpresa(empresa)) escrever(linha, 9, 150);
  y = Math.max(y, 39);
  escrever(obra || "Levantamento de materiais", 11, 180);
  escrever(`${subtitulo} · ${new Date().toLocaleDateString("pt-BR")}${perda ? ` · Perda ${perda}%` : ""}`, 9, 180);
  y += 3;
  for (const g of grupos) {
    autoTable(doc, {
      startY: y,
      head: [[{ content: g.titulo, colSpan: 5 + (comercial ? 1 : 0) + (orcamento ? 2 : 0) }], ["", "Descrição", "Qtd medida", "Qtd compra", "Un", ...(comercial ? ["Embalagem"] : []), ...(orcamento ? ["Preço unitário", "Subtotal"] : [])]],
      body: g.itens.map((i) => {
        const compra = calcularCompra(i, perda, comercial, caixaFixadores);
        const custo = calcularCusto(i, precos, perda, comercial, caixaFixadores);
        return [i.adquirido ? "OK" : "", i.nome, fmt(i.quantidade), fmt(compra.quantidade), i.unidade, ...(comercial ? [compra.embalagem] : []), ...(orcamento ? [custo.preco === null ? "Sem preço" : `${moeda(custo.preco)} / ${custo.unidadePreco}`, custo.subtotal === null ? "—" : moeda(custo.subtotal)] : [])];
      }),
      styles: { fontSize: 8 },
      headStyles: { fillColor: [28, 31, 34] },
      columnStyles: { 0: { cellWidth: 10 }, 2: { halign: "right" }, 3: { halign: "right" }, 4: { cellWidth: 12 } },
    });
    y = doc.lastAutoTable.finalY + 6;
  }
  if (!grupos.length) doc.text("Nenhum item.", 14, y + 4);
  if (orcamento) {
    const resumo = resumirOrcamento(grupos, precos, perda, comercial, caixaFixadores);
    autoTable(doc, { startY: y, body: [[`Total estimado${resumo.semPreco ? " (parcial)" : ""}`, moeda(resumo.total)], ...(resumo.semPreco ? [[`${resumo.semPreco} item(ns) sem preço`, ""]] : [])], styles: { fontSize: 10 } });
  }
  doc.save(nomeArquivo(obra, "pdf"));
}

export async function gerarExcel({ obra, subtitulo, grupos, perda, comercial = false, caixaFixadores = 100, empresa = {}, orcamento = false, precos = {} }) {
  const XLSX = await import("xlsx");
  const linhas = [
    [nomeEmpresa(empresa)],
    ...detalhesEmpresa(empresa).map((linha) => [linha]),
    [obra || "Levantamento de materiais"],
    [`${subtitulo} · ${new Date().toLocaleDateString("pt-BR")} · Perda ${perda}%`],
    [],
    ["Item", "Descrição", "Qtd medida", "Qtd compra", "Unidade", "Categoria", "Status", ...(comercial ? ["Embalagem"] : []), ...(orcamento ? ["Preço unitário (R$)", "Unidade do preço", "Subtotal (R$)"] : [])],
  ];
  let n = 1;
  for (const g of grupos)
    for (const i of g.itens) {
      const compra = calcularCompra(i, perda, comercial, caixaFixadores);
      const custo = calcularCusto(i, precos, perda, comercial, caixaFixadores);
      linhas.push([n++, i.nome, i.quantidade, compra.quantidade, i.unidade, g.titulo, i.adquirido ? "Comprado" : "Pendente", ...(comercial ? [compra.embalagem] : []), ...(orcamento ? [custo.preco, custo.unidadePreco, custo.subtotal] : [])]);
    }
  if (orcamento) {
    const resumo = resumirOrcamento(grupos, precos, perda, comercial, caixaFixadores);
    linhas.push([], ["Total estimado", resumo.total]);
    if (resumo.semPreco) linhas.push(["Itens sem preço (total parcial)", resumo.semPreco]);
  }
  const ws = XLSX.utils.aoa_to_sheet(linhas);
  ws["!cols"] = [{ wch: 6 }, { wch: 55 }, { wch: 11 }, { wch: 11 }, { wch: 8 }, { wch: 28 }, { wch: 10 }, ...(comercial ? [{ wch: 32 }] : []), ...(orcamento ? [{ wch: 18 }, { wch: 22 }, { wch: 18 }] : [])];
  if (orcamento) {
    const precoCol = comercial ? 8 : 7;
    for (let r = 0; r < linhas.length; r++) for (const c of [precoCol, precoCol + 2]) {
      const cell = ws[XLSX.utils.encode_cell({ r, c })];
      if (cell?.t === "n") cell.z = '"R$" #,##0.00';
    }
  }
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Levantamento");
  XLSX.writeFile(wb, nomeArquivo(obra, "xlsx"));
}
