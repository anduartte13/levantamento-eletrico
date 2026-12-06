import { beforeEach, describe, expect, mock, test } from "bun:test";
import { randomUUID } from "node:crypto";

const marcar = mock(() => {});
mock.module("./nuvem-sync", () => ({ marcar }));
const { duplicarPavimentos, listarSetores, lerDoSetor, obraAtual, storage } = await import("./local-storage-api.js");

let dados;
beforeEach(() => {
  dados = new Map();
  globalThis.window = {
    crypto: { randomUUID },
    localStorage: {
      get length() { return dados.size; },
      key: (i) => [...dados.keys()][i] ?? null,
      getItem: (k) => dados.get(k) ?? null,
      setItem: (k, v) => dados.set(k, String(v)),
      removeItem: (k) => dados.delete(k),
    },
  };
  marcar.mockClear();
  dados.set("obras:lista", JSON.stringify([{ id: "padrao" }, { id: "tipo", pai: "padrao", setor: "Pavimento 1" }]));
  dados.set("obras:atual", "tipo");
  dados.set("levantamento:meta", JSON.stringify({ obra: "Prédio de 10 andares" }));
  dados.set("obra:tipo:levantamento:meta", JSON.stringify({ obra: "Prédio de 10 andares" }));
  dados.set("obra:tipo:levantamento:trechosCircuito", JSON.stringify([{ id: "c1", nome: "Apartamento", comprimento: 12 }]));
  dados.set("obra:tipo:levantamento:itens", JSON.stringify([
    { nome: "Parafuso", unidade: "un", quantidade: 8, adquirido: true },
    { nome: "Tubo Tigre", unidade: "un", quantidade: 3, ramalTipo: "hid" },
    { nome: "Bico Dry", unidade: "un", quantidade: 2, ramalTipo: "spk" },
    { nome: "Válvula de gás", unidade: "un", quantidade: 1, ramalTipo: "gas-ponto" },
  ]));
  dados.set("obra:tipo:levantamento:statusAdquiridoCalc", JSON.stringify({ cabo: true }));
});

const opcoes = { quantidade: 9, inicio: 2, prefixo: "Pavimento" };
describe("Duplicação de pavimentos", () => {
  test("replica um pavimento em nove cópias para completar dez andares, sem multiplicar o original", () => {
    const original = dados.get("obra:tipo:levantamento:itens");
    const novos = duplicarPavimentos("tipo", opcoes);
    expect(novos).toHaveLength(9);
    expect(listarSetores("tipo").filter((s) => s.pai)).toHaveLength(10);
    expect(novos.map((s) => s.setor)).toEqual(Array.from({ length: 9 }, (_, i) => `Pavimento ${i + 2}`));
    expect(new Set(novos.map((s) => s.id)).size).toBe(9);
    expect(dados.get("obra:tipo:levantamento:itens")).toBe(original);
    const setores = ["tipo", ...novos.map((s) => s.id)];
    expect(setores.reduce((total, id) => total + lerDoSetor(id, "levantamento:itens")[0].quantidade, 0)).toBe(80);
    expect(obraAtual()).toBe("tipo");
  });
  test("preserva trechos elétricos e materiais hidráulicos, de incêndio e gás", () => {
    const [novo] = duplicarPavimentos("tipo", { ...opcoes, quantidade: 1 });
    expect(lerDoSetor(novo.id, "levantamento:trechosCircuito")).toEqual([{ id: "c1", nome: "Apartamento", comprimento: 12 }]);
    expect(lerDoSetor(novo.id, "levantamento:itens").map((i) => i.quantidade)).toEqual([8, 3, 2, 1]);
    expect(novo.pai).toBe("padrao");
    expect(marcar).toHaveBeenCalledWith("obras:lista", dados.get("obras:lista"));
  });
  test("novas cópias começam pendentes por padrão", () => {
    const [novo] = duplicarPavimentos("tipo", { ...opcoes, quantidade: 1 });
    expect(lerDoSetor(novo.id, "levantamento:itens").every((i) => i.adquirido === false)).toBe(true);
    expect(lerDoSetor(novo.id, "levantamento:statusAdquiridoCalc")).toEqual({});
  });
  test("permite copiar marcações de compra explicitamente", () => {
    const [novo] = duplicarPavimentos("tipo", { ...opcoes, quantidade: 1, copiarAdquiridos: true });
    expect(lerDoSetor(novo.id, "levantamento:itens")[0].adquirido).toBe(true);
    expect(lerDoSetor(novo.id, "levantamento:statusAdquiridoCalc")).toEqual({ cabo: true });
  });
  test("edição de uma cópia não altera outra nem o original", async () => {
    const novos = duplicarPavimentos("tipo", opcoes);
    dados.set("obras:atual", novos[0].id);
    await storage.set("levantamento:trechosCircuito", "[]");
    expect(lerDoSetor(novos[0].id, "levantamento:trechosCircuito")).toEqual([]);
    expect(lerDoSetor(novos[1].id, "levantamento:trechosCircuito")).toHaveLength(1);
    expect(lerDoSetor("tipo", "levantamento:trechosCircuito")).toHaveLength(1);
  });
  test("também copia o levantamento principal dentro da mesma obra", () => {
    dados.set("levantamento:itens", JSON.stringify([{ nome: "Porca", quantidade: 5, unidade: "un" }]));
    const [novo] = duplicarPavimentos("padrao", { quantidade: 1, inicio: 1, prefixo: "Apartamento" });
    expect(novo.pai).toBe("padrao");
    expect(lerDoSetor(novo.id, "levantamento:itens")[0].quantidade).toBe(5);
  });
  test("recusa nomes existentes sem criar setores parciais", () => {
    const antes = new Map(dados);
    expect(() => duplicarPavimentos("tipo", { ...opcoes, inicio: 1 })).toThrow("Já existe");
    expect(dados).toEqual(antes);
    expect(marcar).not.toHaveBeenCalled();
  });
  test("recusa quantidades fora de 1 a 100 cópias inteiras", () => {
    for (const quantidade of [0, -1, 1.5, 101, NaN]) {
      expect(() => duplicarPavimentos("tipo", { ...opcoes, quantidade })).toThrow("1 a 100");
    }
  });
  test("desfaz gravações parciais quando falta espaço e não envia nada à nuvem", () => {
    const antes = new Map(dados);
    const gravar = window.localStorage.setItem;
    let gravacoes = 0;
    window.localStorage.setItem = (k, v) => {
      if (++gravacoes === 3) throw new Error("QuotaExceededError");
      return gravar(k, v);
    };
    expect(() => duplicarPavimentos("tipo", opcoes)).toThrow("Nenhum pavimento foi criado");
    expect(dados).toEqual(antes);
    expect(marcar).not.toHaveBeenCalled();
  });
});