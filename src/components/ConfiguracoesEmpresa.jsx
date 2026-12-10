import { useState } from "react";
import { Building2, Save, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { lerEmpresa, salvarEmpresa, nomeEmpresa } from "@/lib/empresa";
import logoPadrao from "@/assets/logo-watts.jpg.asset.json";

export default function ConfiguracoesEmpresa({ onFechar, onSalvar }) {
  const [empresa, setEmpresa] = useState(lerEmpresa);
  const [erro, setErro] = useState("");
  const [carregando, setCarregando] = useState(false);
  const alterar = (campo, valor) => setEmpresa((e) => ({ ...e, [campo]: valor }));
  const carregarLogo = async (arquivo) => {
    if (!arquivo) return;
    setErro("");
    if (!["image/png", "image/jpeg", "image/webp"].includes(arquivo.type)) { setErro("Selecione uma imagem PNG, JPG ou WebP."); return; }
    setCarregando(true);
    const url = URL.createObjectURL(arquivo);
    try {
      const imagem = new Image(); imagem.src = url; await imagem.decode();
      const escala = Math.min(1, 512 / Math.max(imagem.width, imagem.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(imagem.width * escala)); canvas.height = Math.max(1, Math.round(imagem.height * escala));
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Imagem indisponível");
      ctx.drawImage(imagem, 0, 0, canvas.width, canvas.height);
      alterar("logo", canvas.toDataURL("image/png"));
    } catch { setErro("Não foi possível abrir a imagem. Escolha outro arquivo."); }
    finally { URL.revokeObjectURL(url); setCarregando(false); }
  };
  return <Dialog open onOpenChange={(aberto) => { if (!aberto) onFechar(); }}>
    <DialogContent className="max-h-[90dvh] overflow-y-auto rounded-md">
      <DialogHeader>
        <DialogTitle className="flex items-center gap-2 tracking-normal"><Building2 aria-hidden="true" /> Dados da empresa</DialogTitle>
        <DialogDescription>Identificação nos relatórios e no levantamento.</DialogDescription>
      </DialogHeader>
      <form className="grid gap-4" onSubmit={(e) => {
        e.preventDefault(); setErro("");
        try { salvarEmpresa(empresa); onSalvar(); onFechar(); }
        catch (falha) { setErro(falha.message); }
      }}>
        <div className="flex items-center gap-4">
          <img src={empresa.logo || logoPadrao.url} alt={`Logo ${nomeEmpresa(empresa)}`} className="h-20 w-20 shrink-0 rounded object-contain" />
          <div className="min-w-0 flex-1 space-y-2">
            <label className="grid gap-1 text-sm">Logotipo
              <input type="file" accept="image/png,image/jpeg,image/webp" disabled={carregando} onChange={(e) => carregarLogo(e.target.files?.[0])} className="w-full min-w-0 text-sm" />
            </label>
            {empresa.logo && <Button type="button" variant="ghost" size="sm" onClick={() => alterar("logo", "")}><Trash2 /> Remover logotipo</Button>}
          </div>
        </div>
        {[["razaoSocial", "Razão social"], ["nomeFantasia", "Nome fantasia"], ["cnpj", "CNPJ"], ["telefone", "Telefone / WhatsApp"], ["responsavel", "Responsável técnico"], ["registro", "Registro CREA / CFT"]].map(([campo, rotulo]) => <label key={campo} className="grid gap-1 text-sm font-medium">{rotulo}
          <input value={empresa[campo]} maxLength={160} type={campo === "telefone" ? "tel" : "text"} placeholder={campo === "razaoSocial" ? "Eletron Watts Construções" : ""} onChange={(e) => alterar(campo, e.target.value)} className="min-h-11 w-full rounded border border-input bg-background px-3 text-base text-foreground" />
        </label>)}
        {carregando && <p role="status" className="text-sm text-muted-foreground">Preparando logotipo…</p>}
        {erro && <p role="alert" className="text-sm text-destructive">{erro}</p>}
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onFechar}>Cancelar</Button>
          <Button type="submit" disabled={carregando}><Save /> Salvar empresa</Button>
        </div>
      </form>
    </DialogContent>
  </Dialog>;
}