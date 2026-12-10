import { marcar } from "./nuvem-sync";
import { CHAVE_PRECOS } from "./orcamento.js";

export function lerPrecos() {
  try {
    const dados = JSON.parse(window.localStorage.getItem(CHAVE_PRECOS) || "{}");
    return dados && typeof dados === "object" && !Array.isArray(dados) ? dados : {};
  } catch { return {}; }
}
export function salvarPrecos(precos) {
  const valor = JSON.stringify(precos);
  try { window.localStorage.setItem(CHAVE_PRECOS, valor); }
  catch { throw new Error("Não foi possível salvar os preços neste aparelho. Libere espaço e tente novamente."); }
  marcar(CHAVE_PRECOS, valor);
}