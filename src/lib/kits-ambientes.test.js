import { describe, expect, test } from 'bun:test';
import { KITS_AMBIENTES, agruparMateriaisKit, prepararKit, somarKitAoLevantamento } from './kits-ambientes.js';
const kit = (id) => KITS_AMBIENTES.find((k) => k.id === id).itens;
const qtd = (lista, nome) => lista.find((i) => i.nome === nome)?.quantidade;
describe('Kits rápidos por ambiente', () => {
  test('dois banheiros multiplicam iluminação, água, caixa sifonada e fixação', () => {
    const itens = prepararKit(kit('banheiro'), 2);
    expect(qtd(itens, 'Luminária LED de teto')).toBe(2);
    expect(qtd(itens, 'Joelho 90° 25mm (PVC soldável Tigre)')).toBe(6);
    expect(qtd(itens, 'Caixa sifonada Tigre 150x150x50mm')).toBe(2);
    expect(qtd(itens, 'Bucha S6 com parafuso Philips 4,5x40mm')).toBe(28);
  });
  test('três dormitórios incluem seis comandos paralelos e quinze caixas, sem linhas repetidas', () => {
    const itens = prepararKit(kit('dormitorio'), 3);
    expect(qtd(itens, 'Interruptor paralelo (three-way)')).toBe(6);
    expect(qtd(itens, 'Caixa de embutir 4x2')).toBe(21);
    expect(itens.filter((i) => i.nome === 'Caixa de embutir 4x2')).toHaveLength(1);
  });
  test('ajustes e quantidade zero são respeitados', () => {
    const itens = prepararKit([{ nome: 'Tomada', unidade: 'un', quantidade: 3 }, { nome: 'Chuveiro', unidade: 'un', quantidade: 0 }], 2);
    expect(itens).toEqual([{ nome: 'Tomada', unidade: 'un', quantidade: 6 }]);
  });
  test('não aceita multiplicadores fracionados ou inválidos', () => {
    for (const n of [0, -1, 1.5, NaN, Infinity]) expect(() => prepararKit(kit('sala'), n)).toThrow();
  });
  test('não aceita peças fracionadas nem valores inválidos', () => {
    for (const n of [-1, 0.5, NaN]) expect(() => prepararKit([{ nome: 'Caixa', unidade: 'un', quantidade: n }], 1)).toThrow();
  });
  test('somar novos kits preserva dados, soma nome/unidade e deixa a compra pendente', () => {
    const antigos = [{ id: 'a', nome: 'Caixa', unidade: 'un', quantidade: 4, adquirido: true }, { id: 'b', nome: 'Tubo', unidade: 'm', quantidade: 6 }];
    const resultado = somarKitAoLevantamento(antigos, [{ nome: 'Caixa', unidade: 'un', quantidade: 2 }], () => 'novo');
    expect(resultado).toHaveLength(2);
    expect(resultado[0]).toEqual({ id: 'a', nome: 'Caixa', unidade: 'un', quantidade: 6, adquirido: false });
    expect(antigos[0].quantidade).toBe(4);
    expect(resultado[1]).toEqual(antigos[1]);
  });
  test('preserva os materiais identificados por trecho', () => {
    const resultado = somarKitAoLevantamento([{ id: 'a', ramalId: 'r', nome: 'Caixa', unidade: 'un', quantidade: 1 }], [{ nome: 'Caixa', unidade: 'un', quantidade: 2 }], () => 'b');
    expect(resultado[0].quantidade).toBe(1);
    expect(resultado[1].quantidade).toBe(2);
  });
  test('todas as bases consolidam nomes e unidades e não incluem bitolas de circuitos inventadas', () => {
    for (const k of KITS_AMBIENTES) {
      const itens = agruparMateriaisKit(k.itens);
      expect(prepararKit(itens, 1)).toEqual(itens);
      expect(itens.some((i) => /Cabo flexível|Disjuntor/.test(i.nome))).toBe(false);
    }
  });
  test('lançar o mesmo banheiro duas vezes soma caixas e fixação sem novas linhas', () => {
    let id = 0;
    const criarId = () => String(++id);
    const materiais = prepararKit(kit('banheiro'), 2);
    const primeira = somarKitAoLevantamento([], materiais, criarId);
    const segunda = somarKitAoLevantamento(primeira, materiais, criarId);
    expect(segunda).toHaveLength(primeira.length);
    expect(qtd(segunda, 'Caixa sifonada Tigre 150x150x50mm')).toBe(4);
    expect(qtd(segunda, 'Bucha S6 com parafuso Philips 4,5x40mm')).toBe(56);
  });
});
