import { marcar } from "./nuvem-sync";

export const CHAVE_EMPRESA = "empresa:config";
export const NOME_EMPRESA_PADRAO = "Eletron Watts Construções";
const CAMPOS = ["razaoSocial", "nomeFantasia", "cnpj", "telefone", "responsavel", "registro", "logo"];

export function normalizarEmpresa(dados = {}) {
  return Object.fromEntries(CAMPOS.map((campo) => [campo, typeof dados?.[campo] === "string" ? dados[campo].trim() : ""]));
}
export function nomeEmpresa(dados) {
  const e = normalizarEmpresa(dados);
  return e.nomeFantasia || e.razaoSocial || NOME_EMPRESA_PADRAO;
}
export function detalhesEmpresa(dados) {
  const e = normalizarEmpresa(dados);
  return [e.razaoSocial && e.razaoSocial !== nomeEmpresa(e) ? e.razaoSocial : "", e.cnpj ? `CNPJ: ${e.cnpj}` : "", e.telefone ? `Telefone: ${e.telefone}` : "", e.responsavel ? `Responsável técnico: ${e.responsavel}` : "", e.registro ? `CREA/CFT: ${e.registro}` : ""].filter(Boolean);
}
export function lerEmpresa() {
  try { return normalizarEmpresa(JSON.parse(window.localStorage.getItem(CHAVE_EMPRESA) || "{}")); }
  catch { return normalizarEmpresa(); }
}
export function salvarEmpresa(dados) {
  const empresa = normalizarEmpresa(dados);
  const valor = JSON.stringify(empresa);
  try { window.localStorage.setItem(CHAVE_EMPRESA, valor); }
  catch { throw new Error("Não foi possível salvar neste aparelho. Libere espaço e tente novamente."); }
  marcar(CHAVE_EMPRESA, valor);
  window.dispatchEvent(new Event("empresa-atualizada"));
  return empresa;
}