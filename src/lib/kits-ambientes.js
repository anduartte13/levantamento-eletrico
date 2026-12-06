// Quantidades-base editáveis; não substituem dimensionamento do projeto.
const material = (nome, quantidade, categoria, unidade = 'un') => ({ nome, quantidade, categoria, unidade });
const luz = (q = 1) => [material('Luminária LED de teto', q, 'Luminárias e lâmpadas'), material('Caixa octogonal de embutir 4x4', q, 'Quadros e caixas')];
const tomadas = (q, amperagem) => [material(`Tomada 2P+T ${amperagem} Pial (embutir)`, q, 'Tomadas e interruptores'), material('Caixa de embutir 4x2', q, 'Quadros e caixas'), material('Placa com suporte para tomada 4x2', q, 'Tomadas e interruptores')];
const interruptor = (paralelo = false) => [material(paralelo ? 'Interruptor paralelo (three-way)' : 'Interruptor simples', paralelo ? 2 : 1, 'Tomadas e interruptores'), material('Caixa de embutir 4x2', paralelo ? 2 : 1, 'Quadros e caixas'), material('Placa com suporte para interruptor 4x2', paralelo ? 2 : 1, 'Tomadas e interruptores')];
const fixacao = (q) => [material('Bucha S6 com parafuso Philips 4,5x40mm', q, 'Fixação e parafusos')];
const agua = (pontos) => [material('Tubo PVC soldável Tigre 25mm (barra 6,00m)', 1, 'Água fria (PVC Tigre)', 'pç'), material('Joelho 90° 25mm (PVC soldável Tigre)', pontos, 'Água fria (PVC Tigre)'), material('Joelho 90° com bucha de latão 25mm x 1/2" (PVC soldável Tigre)', pontos, 'Água fria (PVC Tigre)'), material('Tê 90° 25mm (PVC soldável Tigre)', Math.max(pontos - 1, 0), 'Água fria (PVC Tigre)'), material('Abraçadeira para tubo 25mm', pontos * 2, 'Água fria (PVC Tigre)')];
const esgoto = (bitola) => [material(`Tubo esgoto Série Normal Tigre ${bitola} (barra 6,00m)`, 1, 'Esgoto e ventilação (Tigre)', 'pç'), material(`Joelho 45° esgoto ${bitola}`, 2, 'Esgoto e ventilação (Tigre)')];
const insumos = [material('Adesivo plástico para PVC Tigre 175g', 1, 'Água fria (PVC Tigre)'), material('Solução preparadora Tigre 200ml', 1, 'Água fria (PVC Tigre)'), material('Fita veda-rosca 18mm x 50m', 1, 'Registros, metais e caixas', 'rl')];
export const KITS_AMBIENTES = [
  { id: 'banheiro', nome: 'Banheiro padrão', itens: [...luz(), ...interruptor(), ...tomadas(1, '20A'), material('Conector para ligação de chuveiro elétrico', 1, 'Tomadas e interruptores'), ...agua(3), ...esgoto('40mm'), ...esgoto('100mm'), material('Junção simples 45° esgoto 100mm x 50mm', 1, 'Esgoto e ventilação (Tigre)'), material('Caixa sifonada Tigre 150x150x50mm', 1, 'Registros, metais e caixas'), material('Grelha e porta-grelha branca para caixa sifonada 150mm', 1, 'Registros, metais e caixas'), material('Registro de pressão bruto 1/2"', 1, 'Registros, metais e caixas'), ...insumos, ...fixacao(14)] },
  { id: 'cozinha', nome: 'Cozinha', itens: [...luz(), ...interruptor(), ...tomadas(4, '20A'), material('Conector para ligação de torneira elétrica', 1, 'Tomadas e interruptores'), ...agua(1), ...esgoto('50mm'), material('Sifão para pia de cozinha 1.1/2"', 1, 'Registros, metais e caixas'), ...insumos, ...fixacao(6)] },
  { id: 'dormitorio', nome: 'Dormitório / suíte', itens: [...luz(), ...interruptor(true), ...tomadas(4, '10A'), ...tomadas(1, '20A'), ...fixacao(2)] },
  { id: 'sala', nome: 'Sala de estar / jantar', itens: [...luz(2), ...interruptor(), ...tomadas(5, '10A'), ...fixacao(4)] },
  { id: 'servico', nome: 'Área de serviço', itens: [...luz(), ...interruptor(), ...tomadas(2, '20A'), ...agua(2), ...esgoto('50mm'), material('Sifão para tanque 1.1/4"', 1, 'Registros, metais e caixas'), ...insumos, ...fixacao(10)] },
];

export function agruparMateriaisKit(itens) {
  const mapa = new Map();
  for (const item of itens) {
    if (!item.quantidade) continue;
    const chave = `${item.nome.trim().toLocaleLowerCase('pt-BR')}||${item.unidade}`;
    const anterior = mapa.get(chave);
    mapa.set(chave, anterior ? { ...anterior, quantidade: anterior.quantidade + item.quantidade } : { ...item });
  }
  return [...mapa.values()];
}

export function prepararKit(itens, quantidade) {
  if (!Number.isSafeInteger(quantidade) || quantidade < 1) throw new Error('Informe uma quantidade inteira de ambientes maior que zero.');
  for (const item of itens) {
    const qtd = Number(item.quantidade);
    if (!Number.isFinite(qtd) || qtd < 0 || (item.unidade !== 'm' && item.unidade !== 'kg' && !Number.isSafeInteger(qtd)))
      throw new Error(`Confira a quantidade de ${item.nome}. Use unidades inteiras para peças e embalagens.`);
    if (!Number.isFinite(qtd * quantidade) || qtd * quantidade > Number.MAX_SAFE_INTEGER) throw new Error('A quantidade informada é muito grande.');
  }
  return agruparMateriaisKit(itens.map((i) => ({ ...i, quantidade: Math.round(Number(i.quantidade) * quantidade * 100) / 100 })));
}

// Preserva lançamentos por ramal para que a exclusão de um trecho continue independente.
export function somarKitAoLevantamento(anteriores, novos, criarId) {
  const resultado = anteriores.map((i) => ({ ...i }));
  for (const item of agruparMateriaisKit(novos)) {
    const existente = resultado.find((i) => !i.ramalId && i.nome.trim().toLocaleLowerCase('pt-BR') === item.nome.trim().toLocaleLowerCase('pt-BR') && i.unidade === item.unidade);
    if (existente) { existente.quantidade = Math.round((Number(existente.quantidade) + item.quantidade) * 100) / 100; existente.adquirido = false; }
    else resultado.push({ ...item, id: criarId(), adquirido: false });
  }
  return resultado;
}
