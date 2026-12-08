import { describe, expect, test } from "bun:test";
import { calcularCompra } from "./compra-comercial.js";

const item = (nome, quantidade, unidade = "m") => ({ nome, quantidade, unidade });
describe("Compra comercial", () => {
  test("145m de cabo com 10% viram 2 rolos e 200m sem alterar a medida", () => {
    const cabo = item("Cabo flexível 2,5mm² — Preto", 145);
    expect(calcularCompra(cabo, 10, true)).toEqual({ quantidade: 200, embalagem: "2 rolos de 100 m" });
    expect(cabo.quantidade).toBe(145);
  });
  test("136 fixadores em caixas de 100 resultam em 200 unidades", () => {
    for (const nome of ["Parafuso lentilha", "Porca sextavada", "Arruela lisa", "Bucha S6"]) {
      expect(calcularCompra(item(nome, 136, "un"), 10, true).quantidade).toBe(200);
    }
  });
  test("caixa de 50 é configurável e parabolts usam 50", () => {
    expect(calcularCompra(item("Parafuso comum", 136, "un"), 0, true, 50).quantidade).toBe(150);
    expect(calcularCompra(item("Parabolt 3/8", 51, "un"), 0, true).quantidade).toBe(100);
  });
  test("cabos de 16mm² e multipolares permanecem por metro", () => {
    expect(calcularCompra(item("Cabo flexível 16mm² — Preto", 145), 10, true).quantidade).toBe(160);
    expect(calcularCompra(item("Cabo PP 3x2,5mm²", 145), 0, true).quantidade).toBe(145);
  });
  test("barras elétricas de 3m e tubos de 6m", () => {
    expect(calcularCompra(item("Eletrocalha perfurada 100x50", 10), 0, true).quantidade).toBe(12);
    expect(calcularCompra(item("Tubo PVC soldável Tigre 25mm", 14), 0, true).quantidade).toBe(18);
  });
  test("comprimentos de CPVC, PPR e cobre respeitam seus sistemas", () => {
    expect(calcularCompra(item("Tubo Aquatherm CPVC Tigre", 7), 0, true).quantidade).toBe(9);
    expect(calcularCompra(item("Tubo PPR PN25 Tigre", 7), 0, true).quantidade).toBe(9);
    expect(calcularCompra(item("Tubo cobre gás", 12), 0, true).quantidade).toBe(15);
  });
  test("barras já calculadas não são divididas nem recebem perda novamente", () => {
    expect(calcularCompra(item("Tubo PVC soldável Tigre 25mm (barra 6,00m)", 3, "pç"), 10, true)).toEqual({ quantidade: 3, embalagem: "3 barras de 6 m (18 m)" });
  });
  test("rolos e frascos fracionários viram unidades inteiras", () => {
    expect(calcularCompra(item("Fita dupla face 19mm x 20m", 0.1, "rl"), 0, true).quantidade).toBe(1);
    expect(calcularCompra(item("Adesivo PVC 175g", 1.2, "un"), 0, true).quantidade).toBe(2);
  });
  test("desligado preserva cálculo anterior e zero não gera pacote", () => {
    expect(calcularCompra(item("Parafuso", 136, "un"), 0, false).quantidade).toBe(136);
    expect(calcularCompra(item("Fita", 0.1, "rl"), 0, false).quantidade).toBe(0.1);
    expect(calcularCompra(item("Cabo flexível 2,5mm² — Preto", 0), 0, true).quantidade).toBe(0);
  });
});