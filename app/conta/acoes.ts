"use server";

import QRCode from "qrcode";
import { atualizarPaginas } from "@/lib/atualizar";
import {
  conferirSegundoFator,
  conferirSenha,
  confirmarTotp,
  descartarTotpPendente,
  exigirUsuario,
  prepararTotp,
  regenerarCodigos,
  trocarSenha,
  validarSenha,
  type Usuario,
} from "@/lib/auth";
import {
  FOTO_MAX_BYTES,
  atualizarNome,
  encerrarOutrasSessoes,
  encerrarSessaoPorId,
  removerFoto,
  salvarFoto,
  tipoPelosBytes,
} from "@/lib/conta";
import { lerSessao } from "@/lib/sessao";
import { redirect } from "next/navigation";

export interface EstadoConta {
  erro?: string;
  ok?: string;
  /** Códigos de recuperação novos, mostrados uma única vez. */
  codigos?: string[];
  /** Etapa 2 da troca do app autenticador. */
  qrSvg?: string;
  chave?: string;
}

function texto(dados: FormData, campo: string) {
  return String(dados.get(campo) ?? "").trim();
}

async function sessaoAtual() {
  const usuario = await exigirUsuario();
  const sessao = await lerSessao();
  if (!sessao) redirect("/entrar");
  return { usuario, sessao };
}

/** Confere a senha de quem já está logado, contando as tentativas erradas para o bloqueio. */
async function confirmarSenha(usuario: Usuario, senha: string): Promise<string | null> {
  if (!senha) return "Digite a sua senha atual.";
  const r = await conferirSenha(usuario.email, senha);
  if (r.ok) return null;
  if (r.motivo === "bloqueado") return `Muitas tentativas. Tente de novo em ${r.minutos} min.`;
  if (r.motivo === "ocupado") return "O servidor está ocupado agora. Tente de novo em alguns segundos.";
  return "A senha atual não confere.";
}

/* ---------- Dados ---------- */

export async function salvarDados(_: EstadoConta, dados: FormData): Promise<EstadoConta> {
  const { usuario } = await sessaoAtual();
  const nome = texto(dados, "nome").replace(/\s+/g, " ");
  if (nome.length < 2 || nome.length > 80) return { erro: "O nome precisa ter entre 2 e 80 caracteres." };
  if (nome === usuario.nome) return { ok: "Nada mudou." };
  await atualizarNome(usuario.id, nome);
  atualizarPaginas();
  return { ok: "Nome salvo." };
}

/* ---------- Foto ---------- */

export async function enviarFoto(_: EstadoConta, dados: FormData): Promise<EstadoConta> {
  const { usuario } = await sessaoAtual();
  const arquivo = dados.get("foto");
  if (!(arquivo instanceof File) || arquivo.size === 0) return { erro: "Escolha uma imagem." };
  if (arquivo.size > FOTO_MAX_BYTES) return { erro: "A imagem ficou grande demais. Tente outra." };

  const bytes = Buffer.from(await arquivo.arrayBuffer());
  const tipo = tipoPelosBytes(bytes);
  if (!tipo) return { erro: "Use uma imagem PNG, JPEG ou WebP." };

  await salvarFoto(usuario.id, bytes, tipo);
  atualizarPaginas();
  return { ok: "Foto atualizada." };
}

export async function apagarFoto(): Promise<EstadoConta> {
  const { usuario } = await sessaoAtual();
  await removerFoto(usuario.id);
  atualizarPaginas();
  return { ok: "Foto removida." };
}

/* ---------- Senha ---------- */

export async function mudarSenha(_: EstadoConta, dados: FormData): Promise<EstadoConta> {
  const { usuario, sessao } = await sessaoAtual();
  const atual = String(dados.get("atual") ?? "");
  const nova = String(dados.get("senha") ?? "");
  const confirmacao = String(dados.get("confirmacao") ?? "");

  const problema = validarSenha(nova);
  if (problema) return { erro: problema };
  if (nova !== confirmacao) return { erro: "A confirmação não é igual à nova senha." };
  const falhaSenha = await confirmarSenha(usuario, atual);
  if (falhaSenha) return { erro: falhaSenha };
  if (nova === atual) return { erro: "Escolha uma senha diferente da atual." };

  await trocarSenha(usuario, sessao.tokenHash, nova);
  atualizarPaginas();
  return { ok: "Senha trocada. As outras sessões foram encerradas." };
}

/* ---------- Códigos de recuperação ---------- */

export async function novosCodigos(_: EstadoConta, dados: FormData): Promise<EstadoConta> {
  const { usuario } = await sessaoAtual();
  const r = await conferirSegundoFator(usuario, texto(dados, "codigo"));
  if (!r.ok) {
    if (r.minutos) return { erro: `Muitas tentativas. Tente de novo em ${r.minutos} min.` };
    return { erro: "Código inválido ou já usado." };
  }
  const codigos = await regenerarCodigos(usuario.id);
  atualizarPaginas();
  return { codigos };
}

/* ---------- Troca do app autenticador ---------- */

export async function iniciarTrocaApp(_: EstadoConta, dados: FormData): Promise<EstadoConta> {
  const { usuario } = await sessaoAtual();
  const falhaSenha = await confirmarSenha(usuario, String(dados.get("senha") ?? ""));
  if (falhaSenha) return { erro: falhaSenha };

  // Começa sempre com um segredo novo: nunca reaproveita um pendente antigo.
  await descartarTotpPendente(usuario.id);
  return qrDoPendente(usuario);
}

/** QR code e chave do segredo pendente, sempre gerados no servidor. */
async function qrDoPendente(usuario: Usuario): Promise<EstadoConta> {
  const { uri, chave } = await prepararTotp(usuario);
  const qrSvg = await QRCode.toString(uri, {
    type: "svg",
    margin: 1,
    errorCorrectionLevel: "M",
    color: { dark: "#110f18", light: "#ffffff" },
  });
  return { qrSvg, chave };
}

export async function confirmarTrocaApp(_: EstadoConta, dados: FormData): Promise<EstadoConta> {
  const { usuario } = await sessaoAtual();
  const r = await confirmarTotp(usuario, texto(dados, "codigo"));
  if (!r.ok) {
    // Não devolve o estado que veio do navegador: refaz o QR a partir do segredo pendente guardado.
    const erro = r.minutos
      ? `Muitas tentativas. Tente de novo em ${r.minutos} min.`
      : "Código inválido. Use o código que aparece no app novo.";
    return { ...(await qrDoPendente(usuario)), erro };
  }
  atualizarPaginas();
  return { codigos: r.codigos, ok: "App autenticador trocado. O app antigo não funciona mais." };
}

export async function cancelarTrocaApp(): Promise<EstadoConta> {
  const { usuario } = await sessaoAtual();
  await descartarTotpPendente(usuario.id);
  return {};
}

/* ---------- Sessões ---------- */

export async function encerrarSessao(_: EstadoConta, dados: FormData): Promise<EstadoConta> {
  const { usuario, sessao } = await sessaoAtual();
  const ok = await encerrarSessaoPorId(usuario.id, texto(dados, "sessao"), sessao.tokenHash);
  atualizarPaginas();
  return ok ? { ok: "Sessão encerrada." } : { erro: "Essa sessão já tinha sido encerrada." };
}

export async function encerrarOutras(): Promise<EstadoConta> {
  const { usuario, sessao } = await sessaoAtual();
  const n = await encerrarOutrasSessoes(usuario.id, sessao.tokenHash);
  atualizarPaginas();
  return { ok: n === 0 ? "Não havia outras sessões." : n === 1 ? "1 sessão encerrada." : `${n} sessões encerradas.` };
}
