import { useState } from "react";

const CAT_TUBO = "Tubos e conexões de gás";
const CAT_REG = "Reguladores, registros e centrais";
const COR = "#d4a017";

const btnAdd = { background: "var(--blue)", color: "white", border: "none", borderRadius: 3, padding: "9px 14px", fontSize: 13, fontWeight: 600 };
const grade = { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 10, marginBottom: 10 };

function Modulo({ titulo, sub, children }) {
  return (
    <details className="modulo" style={{ marginBottom: 16 }}>
      <summary>
        <div style={{ borderLeft: `4px solid ${COR}`, paddingLeft: 10, marginBottom: 10 }}>
          <h2 style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 16, fontWeight: 600, margin: 0 }}>{titulo}</h2>
          <p style={{ fontSize: 13, color: "var(--ink-soft)", margin: "2px 0 0" }}>{sub}</p>
        </div>
      </summary>
      {children}
    </details>
  );
}

const novoId = () => Math.random().toString(36).slice(2, 10);
const marcar = (lista, tipo, nome, resumo) => { const id = novoId(); return lista.map((i) => ({ ...i, ramalId: id, ramalTipo: tipo, ramal: nome, ramalResumo: resumo })); };

function Lista({ itens }) {
  if (!itens.length) return null;
  return <ul style={{ fontSize: 13, margin: "6px 0 10px", paddingLeft: 18 }}>{itens.map((i) => <li key={i.nome}>{i.quantidade} {i.unidade} — {i.nome}</li>)}</ul>;
}

function Salvos({ tipo, itens, onRemover, titulo }) {
  const grupos = new Map();
  for (const i of itens || []) if (i.ramalTipo === tipo && i.ramalId) {
    if (!grupos.has(i.ramalId)) grupos.set(i.ramalId, { nome: i.ramal, resumo: i.ramalResumo, n: 0 });
    grupos.get(i.ramalId).n++;
  }
  if (!grupos.size) return null;
  return (
    <div style={{ marginTop: 12 }}>
      <p style={{ fontSize: 12, fontWeight: 600, margin: "0 0 6px" }}>{titulo}</p>
      {[...grupos].map(([id, g]) => (
        <div key={id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, padding: "8px 0", borderBottom: "1px solid var(--rule)", fontSize: 14 }}>
          <div style={{ minWidth: 0 }}><strong>{g.nome}</strong><div style={{ fontSize: 12, color: "var(--ink-soft)" }}>{g.resumo} · {g.n} materiais</div></div>
          <button type="button" aria-label={`Excluir ${g.nome}`} onClick={() => onRemover(id)} style={{ background: "transparent", border: "1px solid var(--rule)", borderRadius: 3, padding: "6px 10px", fontSize: 12, flexShrink: 0 }}>Excluir</button>
        </div>
      ))}
    </div>
  );
}

// ---------- Tubulação ----------
export const MATERIAIS_GAS = {
  cobre: { nome: "Cobre Classe A (NBR 13206)", barra: 5, bitolas: ["15mm (1/2\")", "22mm (3/4\")", "28mm (1\")", "35mm (1.1/4\")"], tipo: "solda" },
  pex: { nome: "Multicamada PEX-Al-PEX gás", barra: 0, bitolas: ["16mm", "20mm", "26mm", "32mm"], tipo: "crimpar" },
  aco: { nome: "Aço carbono galvanizado SCH-40", barra: 6, bitolas: ["1/2\"", "3/4\"", "1\"", "1.1/4\"", "1.1/2\"", "2\""], tipo: "rosca" },
};

export function calcularGas({ material, bitola, metros, j90 = 0, j45 = 0, tes = 0, registros = 0 }) {
  const m = Number(metros) || 0;
  const M = MATERIAIS_GAS[material];
  if (!M || m <= 0) return [];
  const n90 = Number(j90) || 0, n45 = Number(j45) || 0, nte = Number(tes) || 0, nreg = Number(registros) || 0;
  const it = [];
  const push = (nome, quantidade, unidade, categoria = CAT_TUBO) => { if (quantidade > 0) it.push({ nome, quantidade, unidade, categoria }); };
  if (M.barra) {
    const barras = Math.ceil(m / M.barra);
    push(`Tubo ${M.nome} ${bitola} (barra ${M.barra.toFixed(2).replace(".", ",")}m)`, barras, "pç");
    push(`Luva ${M.tipo === "solda" ? "cobre soldável" : "galvanizada"} ${bitola}`, Math.max(barras - 1, 0), "un");
  } else {
    push(`Tubo ${M.nome} ${bitola}`, Math.ceil(m), "m");
  }
  const pref = M.tipo === "solda" ? "cobre soldável" : M.tipo === "crimpar" ? "PEX gás prensar" : "galvanizado";
  push(`Joelho 90° ${pref} ${bitola}`, n90, "un");
  push(`Joelho 45° ${pref} ${bitola}`, n45, "un");
  push(`Tê ${pref} ${bitola}`, nte, "un");
  push(`Registro esfera gás manopla amarela ${bitola}`, nreg, "un", CAT_REG);
  const juntas = (M.barra ? Math.max(Math.ceil(m / M.barra) - 1, 0) * 2 : 0) + (n90 + n45) * 2 + nte * 3 + nreg * 2;
  if (M.tipo === "solda" && juntas > 0) {
    push("Vareta de solda foscoper (prata 5%)", Math.ceil(juntas / 10), "un");
    push("Pasta de solda para cobre 110g", Math.ceil(juntas / 60), "un");
  }
  if (M.tipo === "rosca" && juntas > 0) push("Fita veda-rosca PTFE amarela para gás 18mm x 50m", Math.ceil(juntas / 25), "rl");
  const fix = Math.ceil(m / (material === "aco" ? 2 : 1.5));
  push(`Abraçadeira tipo D com cunha p/ ${bitola}`, fix, "un", CAT_TUBO);
  push("Parafuso com bucha S6", fix, "un", CAT_TUBO);
  return it;
}

function Tubulacao({ onAdicionar, itensSalvos, onRemover }) {
  const [nome, setNome] = useState("");
  const [material, setMaterial] = useState("cobre");
  const [bitola, setBitola] = useState(MATERIAIS_GAS.cobre.bitolas[0]);
  const [metros, setMetros] = useState("");
  const [j90, setJ90] = useState(""); const [j45, setJ45] = useState(""); const [tes, setTes] = useState(""); const [reg, setReg] = useState("");
  const itens = calcularGas({ material, bitola, metros, j90, j45, tes, registros: reg });
  const num = (rot, v, set) => <label className="campo">{rot}<input type="number" min="0" value={v} onChange={(e) => set(e.target.value)} /></label>;
  return (
    <Modulo titulo="Rede de gás por trecho" sub="Metros lineares → tubos, conexões, solda/veda-rosca e fixação a cada 1,5m.">
      <div style={grade}>
        <label className="campo">Nome do trecho<input type="text" placeholder="Ex.: Prumada GLP bloco A" value={nome} onChange={(e) => setNome(e.target.value)} /></label>
        <label className="campo">Material
          <select value={material} onChange={(e) => { setMaterial(e.target.value); setBitola(MATERIAIS_GAS[e.target.value].bitolas[0]); }}>
            {Object.entries(MATERIAIS_GAS).map(([k, v]) => <option key={k} value={k}>{v.nome}</option>)}
          </select>
        </label>
        <label className="campo">Bitola<select value={bitola} onChange={(e) => setBitola(e.target.value)}>{MATERIAIS_GAS[material].bitolas.map((b) => <option key={b}>{b}</option>)}</select></label>
        {num("Distância (m)", metros, setMetros)}
        {num("Joelhos 90°", j90, setJ90)}
        {num("Joelhos 45°", j45, setJ45)}
        {num("Tês", tes, setTes)}
        {num("Registros esfera", reg, setReg)}
      </div>
      <Lista itens={itens} />
      <button type="button" disabled={!itens.length} onClick={() => { const n = nome.trim() || `Trecho gás ${bitola}`; onAdicionar(marcar(itens, "gas", n, `${metros} m · ${bitola}`)); setNome(""); setMetros(""); setJ90(""); setJ45(""); setTes(""); setReg(""); }} style={btnAdd}>+ Calcular e adicionar</button>
      <Salvos tipo="gas" titulo="Trechos lançados" itens={itensSalvos} onRemover={onRemover} />
    </Modulo>
  );
}

// ---------- Pontos de consumo ----------
export const PONTOS_GAS = {
  fogao: { nome: "Fogão", itens: [["Registro esfera gás 1/2\" angular", 1, "un", CAT_REG], ["Flexível metálico gás (NBR 14177) 1/2\" x 1,00m", 1, "un", CAT_TUBO], ["Adaptador latão macho/fêmea 1/2\"", 1, "un", CAT_TUBO]] },
  cooktop: { nome: "Cooktop", itens: [["Registro esfera gás 1/2\" angular", 1, "un", CAT_REG], ["Flexível metálico gás (NBR 14177) 1/2\" x 1,20m", 1, "un", CAT_TUBO], ["Adaptador latão macho/fêmea 1/2\"", 1, "un", CAT_TUBO]] },
  aquecedor: { nome: "Aquecedor de passagem", itens: [["Registro esfera gás 3/4\"", 1, "un", CAT_REG], ["Flexível metálico gás 3/4\" x 0,50m", 1, "un", CAT_TUBO], ["Duto de exaustão alumínio flexível Ø100mm", 2, "m", CAT_TUBO], ["Terminal chapéu de exaustão Ø100mm", 1, "un", CAT_TUBO], ["Abraçadeira inox para duto Ø100mm", 2, "un", CAT_TUBO]] },
  churrasqueira: { nome: "Churrasqueira / forno", itens: [["Registro esfera gás 1/2\"", 1, "un", CAT_REG], ["Flexível metálico gás (NBR 14177) 1/2\" x 1,00m", 1, "un", CAT_TUBO]] },
  secadora: { nome: "Secadora", itens: [["Registro esfera gás 1/2\"", 1, "un", CAT_REG], ["Flexível metálico gás (NBR 14177) 1/2\" x 1,50m", 1, "un", CAT_TUBO]] },
};

export function calcularPontosGas(qtds, medidor = false) {
  const it = [];
  let total = 0;
  for (const [k, q] of Object.entries(qtds)) {
    const n = Number(q) || 0; if (!n || !PONTOS_GAS[k]) continue;
    total += n;
    for (const [nome, qt, un, cat] of PONTOS_GAS[k].itens) it.push({ nome, quantidade: qt * n, unidade: un, categoria: cat });
  }
  if (total && medidor) {
    it.push({ nome: "Regulador de 2º estágio 2,8 kPa", quantidade: 1, unidade: "un", categoria: CAT_REG });
    it.push({ nome: "Medidor de gás individual G1,0", quantidade: 1, unidade: "un", categoria: CAT_REG });
    it.push({ nome: "Caixa de proteção para medidor/regulador", quantidade: 1, unidade: "un", categoria: CAT_REG });
  }
  // consolida mesmo nome + unidade
  const mapa = new Map();
  for (const i of it) { const c = `${i.nome}|${i.unidade}`; if (mapa.has(c)) mapa.get(c).quantidade += i.quantidade; else mapa.set(c, { ...i }); }
  return [...mapa.values()];
}

function Pontos({ onAdicionar, itensSalvos, onRemover }) {
  const [nome, setNome] = useState("");
  const [qtds, setQtds] = useState({});
  const [medidor, setMedidor] = useState(true);
  const itens = calcularPontosGas(qtds, medidor);
  const total = Object.values(qtds).reduce((s, v) => s + (Number(v) || 0), 0);
  return (
    <Modulo titulo="Pontos de consumo" sub="Fogão, cooktop, aquecedor e outros: registro, flexível e acessórios por ponto.">
      <div style={grade}>
        <label className="campo">Nome do ambiente / unidade<input type="text" placeholder="Ex.: Apto 101 - Cozinha" value={nome} onChange={(e) => setNome(e.target.value)} /></label>
        {Object.entries(PONTOS_GAS).map(([k, p]) => (
          <label key={k} className="campo">{p.nome}<input type="number" min="0" value={qtds[k] || ""} onChange={(e) => setQtds((v) => ({ ...v, [k]: e.target.value }))} /></label>
        ))}
      </div>
      <label style={{ display: "flex", gap: 8, alignItems: "center", fontSize: 14, marginBottom: 8 }}>
        <input type="checkbox" checked={medidor} onChange={(e) => setMedidor(e.target.checked)} /> Incluir regulador de 2º estágio e medidor individual
      </label>
      <Lista itens={itens} />
      <button type="button" disabled={!itens.length} onClick={() => { const n = nome.trim() || `Unidade ${Date.now() % 1000}`; onAdicionar(marcar(itens, "gasp", n, `${total} pontos`)); setNome(""); setQtds({}); }} style={btnAdd}>+ Adicionar pontos</button>
      <Salvos tipo="gasp" titulo="Pontos lançados" itens={itensSalvos} onRemover={onRemover} />
    </Modulo>
  );
}

// ---------- Central de cilindros ----------
export function calcularCentralGas({ cilindro, servico, reserva }) {
  const s = Number(servico) || 0, r = Number(reserva) || 0, n = s + r;
  if (!n) return [];
  const it = [
    { nome: `Cilindro GLP ${cilindro}`, quantidade: n, unidade: "un", categoria: CAT_REG },
    { nome: "Chicote flexível (pig tail) alta pressão 1/4\" x 0,50m", quantidade: n, unidade: "un", categoria: CAT_REG },
    { nome: "Válvula de retenção para pig tail", quantidade: n, unidade: "un", categoria: CAT_REG },
    { nome: "Regulador de 1º estágio com manômetro", quantidade: 1, unidade: "un", categoria: CAT_REG },
    { nome: "Registro esfera gás 3/4\" (saída da central)", quantidade: 1, unidade: "un", categoria: CAT_REG },
  ];
  if (n > 1) it.push({ nome: `Coletor (manifold) para ${n} cilindros`, quantidade: 1, unidade: "un", categoria: CAT_REG });
  if (r > 0) it.push({ nome: "Válvula de inversão automática (serviço/reserva)", quantidade: 1, unidade: "un", categoria: CAT_REG });
  it.push({ nome: "Corrente de fixação para cilindro", quantidade: n, unidade: "un", categoria: CAT_REG });
  it.push({ nome: "Placa de sinalização \"Perigo - Inflamável / Proibido fumar\"", quantidade: 1, unidade: "un", categoria: CAT_REG });
  it.push({ nome: "Extintor Pó BC 6kg (abrigo de GLP)", quantidade: 1, unidade: "un", categoria: CAT_REG });
  return it;
}

function Central({ onAdicionar, itensSalvos, onRemover }) {
  const [nome, setNome] = useState("");
  const [cilindro, setCilindro] = useState("P-45");
  const [servico, setServico] = useState("2"); const [reserva, setReserva] = useState("2");
  const itens = calcularCentralGas({ cilindro, servico, reserva });
  return (
    <Modulo titulo="Central de GLP" sub="Cilindros em serviço + reserva, pig tails, coletor, reguladores e abrigo.">
      <div style={grade}>
        <label className="campo">Nome da central<input type="text" placeholder="Ex.: Central bloco A" value={nome} onChange={(e) => setNome(e.target.value)} /></label>
        <label className="campo">Cilindro<select value={cilindro} onChange={(e) => setCilindro(e.target.value)}>{["P-13", "P-45", "P-190"].map((c) => <option key={c}>{c}</option>)}</select></label>
        <label className="campo">Em serviço<input type="number" min="0" value={servico} onChange={(e) => setServico(e.target.value)} /></label>
        <label className="campo">Reserva<input type="number" min="0" value={reserva} onChange={(e) => setReserva(e.target.value)} /></label>
      </div>
      <Lista itens={itens} />
      <button type="button" disabled={!itens.length} onClick={() => { const n = nome.trim() || `Central ${cilindro}`; onAdicionar(marcar(itens, "gasc", n, `${servico}+${reserva} × ${cilindro}`)); setNome(""); }} style={btnAdd}>+ Adicionar central</button>
      <Salvos tipo="gasc" titulo="Centrais lançadas" itens={itensSalvos} onRemover={onRemover} />
    </Modulo>
  );
}

export default function CalcGas(props) {
  return <><Central {...props} /><Tubulacao {...props} /><Pontos {...props} /></>;
}
