import { expect, test } from "bun:test";
import { calcularCusto, chavePreco, resumirOrcamento } from "./orcamento.js";
const cabo = { nome: "Cabo flexível 2,5mm² — Preto", unidade: "m", quantidade: 145 };
test("preço por rolo usa dois rolos após perda e preserva medição", () => {
  const custo = calcularCusto(cabo, { [chavePreco(cabo)]: { valor: 250, base: "embalagem" } }, 10, true);
  expect(custo.quantidade).toBe(2); expect(custo.subtotal).toBe(500); expect(cabo.quantidade).toBe(145);
});
test("preço por metro usa metragem comercial de compra", () => {
  expect(calcularCusto(cabo, { [chavePreco(cabo)]: { valor: 2.5, base: "unidade" } }, 10, true).subtotal).toBe(500);
});
test("sem compra comercial o preço aplica-se à unidade medida", () => {
  expect(calcularCusto(cabo, { [chavePreco(cabo)]: { valor: 2, base: "embalagem" } }, 10, false).subtotal).toBe(320);
});
test("caixa de cem fixadores não é multiplicada por cem novamente", () => {
  const item = { nome: "Bucha S6", unidade: "un", quantidade: 150 };
  expect(calcularCusto(item, { [chavePreco(item)]: { valor: 30, base: "embalagem" } }, 0, true, 100).subtotal).toBe(60);
});
test("barras já contadas mantêm a quantidade", () => {
  const item = { nome: "Tubo aço barra 6,00m", unidade: "un", quantidade: 3 };
  expect(calcularCusto(item, { [chavePreco(item)]: { valor: 100, base: "embalagem" } }, 10, true).subtotal).toBe(300);
});
test("preço ausente não vira zero e total exclui pendências", () => {
  const outro = { nome: "Registro", unidade: "un", quantidade: 2 };
  expect(resumirOrcamento([{ itens: [cabo, outro] }], { [chavePreco(cabo)]: { valor: 0.1, base: "unidade" } }, 0, false)).toEqual({ total: 14.5, semPreco: 1 });
});
test("zero é preço válido e valores negativos não são", () => {
  expect(calcularCusto(cabo, { [chavePreco(cabo)]: { valor: 0 } }).subtotal).toBe(0);
  expect(calcularCusto(cabo, { [chavePreco(cabo)]: { valor: -1 } }).subtotal).toBeNull();
});