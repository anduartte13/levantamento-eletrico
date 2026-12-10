import { beforeEach, expect, mock, test } from "bun:test";
const marcar = mock(() => {});
mock.module("./nuvem-sync", () => ({ marcar }));
const { nomeEmpresa, detalhesEmpresa, normalizarEmpresa, lerEmpresa, salvarEmpresa, CHAVE_EMPRESA } = await import("./empresa.js");
let dados;
beforeEach(() => {
  dados = new Map(); marcar.mockClear();
  globalThis.window = { localStorage: { getItem: (k) => dados.get(k) ?? null, setItem: (k, v) => dados.set(k, v) }, dispatchEvent: mock(() => {}) };
});
test("empresa vazia mantém Eletron Watts Construções", () => {
  expect(nomeEmpresa({})).toBe("Eletron Watts Construções");
  expect(nomeEmpresa({ razaoSocial: "  ", nomeFantasia: " " })).toBe("Eletron Watts Construções");
});
test("nome fantasia tem prioridade e razão social permanece nos detalhes", () => {
  const e = { nomeFantasia: " Watts Obras ", razaoSocial: "Watts Construções Ltda", cnpj: "12.345.678/0001-90", telefone: "(11) 99999-0000", responsavel: "Anderson", registro: "CFT 123" };
  expect(nomeEmpresa(e)).toBe("Watts Obras");
  expect(nomeEmpresa({ razaoSocial: "Watts Construções Ltda" })).toBe("Watts Construções Ltda");
  expect(detalhesEmpresa(e)).toEqual(["Watts Construções Ltda", "CNPJ: 12.345.678/0001-90", "Telefone: (11) 99999-0000", "Responsável técnico: Anderson", "CREA/CFT: CFT 123"]);
});
test("configuração global preserva dados e logotipo e enfileira sincronização", () => {
  const e = salvarEmpresa({ razaoSocial: "Minha empresa", logo: "data:image/png;base64,abc" });
  expect(lerEmpresa()).toEqual(e);
  expect(marcar).toHaveBeenCalledWith(CHAVE_EMPRESA, JSON.stringify(e));
  expect(e.logo).toBe("data:image/png;base64,abc");
});
test("falha local não enfileira uma configuração não salva", () => {
  window.localStorage.setItem = () => { throw new Error("quota"); };
  expect(() => salvarEmpresa({ razaoSocial: "Minha empresa" })).toThrow("Libere espaço");
  expect(marcar).not.toHaveBeenCalled();
});
test("dados inválidos não contaminam identidade", () => {
  dados.set(CHAVE_EMPRESA, "invalid");
  expect(nomeEmpresa(lerEmpresa())).toBe("Eletron Watts Construções");
  expect(normalizarEmpresa({ telefone: 123, inesperado: "x" }).telefone).toBe("");
});