"use server";

import { redirect } from "next/navigation";
import {
  conferirSegundoFator,
  conferirSenha,
  confirmarTotp,
  criarPrimeiroAdministrador,
  conferirSenhaAtual,
  exigirUsuario,
  trocarSenha,
  exigirSessaoPendente,
  existeUsuario,
  validarSenha,
} from "@/lib/auth";
import {
  criarSessao,
  encerrarSessao,
  lerSessao,
  limparSessoesExpiradas,
  marcarMfaConcluido,
  promoverSessao,
} from "@/lib/sessao";
import { limparLimitesVencidos } from "@/lib/limites";

export interface EstadoFormulario {
  erro?: string;
  campos?: Record<string, string>;
  codigosRecuperacao?: string[];
}

function texto(dados: FormData, campo: string) {
  return String(dados.get(campo) ?? "").trim();
}

const EMAIL_VALIDO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function cadastrar(_: EstadoFormulario, dados: FormData): Promise<EstadoFormulario> {
  const nome = texto(dados, "nome");
  const email = texto(dados, "email").toLowerCase();
  const senha = String(dados.get("senha") ?? "");
  const confirmacao = String(dados.get("confirmacao") ?? "");
  const campos = { nome, email };

  if (await existeUsuario()) {
    return { erro: "O cadastro está fechado. Peça a um administrador para criar sua conta." };
  }
  if (nome.length < 2) return { erro: "Informe seu nome.", campos };
  if (!EMAIL_VALIDO.test(email)) return { erro: "Informe um e-mail válido.", campos };
  const problemaSenha = validarSenha(senha);
  if (problemaSenha) return { erro: problemaSenha, campos };
  if (senha !== confirmacao) return { erro: "As senhas não conferem.", campos };

  const id = await criarPrimeiroAdministrador(nome, email, senha);
  if (!id) {
    return { erro: "Outra pessoa concluiu o primeiro cadastro agora. Entre com sua conta." };
  }
  await criarSessao(id, false);
  redirect("/configurar-mfa");
}

export async function entrar(_: EstadoFormulario, dados: FormData): Promise<EstadoFormulario> {
  const email = texto(dados, "email");
  const senha = String(dados.get("senha") ?? "");
  if (!email || !senha) return { erro: "Informe e-mail e senha.", campos: { email } };

  const resultado = await conferirSenha(email, senha);
  if (!resultado.ok) {
    if (resultado.motivo === "bloqueado") {
      return {
        erro: `Muitas tentativas. Tente de novo em ${resultado.minutos} min.`,
        campos: { email },
      };
    }
    if (resultado.motivo === "ocupado") {
      return { erro: "O servidor está ocupado agora. Tente de novo em alguns segundos.", campos: { email } };
    }
    return { erro: "E-mail ou senha incorretos.", campos: { email } };
  }

  await Promise.all([limparSessoesExpiradas(), limparLimitesVencidos()]);
  await criarSessao(resultado.usuarioId, false);
  redirect("/entrar/verificacao");
}

export async function ativarMfa(_: EstadoFormulario, dados: FormData): Promise<EstadoFormulario> {
  const { sessao, usuario, totpAtivo } = await exigirSessaoPendente();
  if (totpAtivo) redirect("/entrar/verificacao");

  const r = await confirmarTotp(usuario, texto(dados, "codigo"));
  if (!r.ok) {
    if (r.minutos) return { erro: `Muitas tentativas. Tente de novo em ${r.minutos} min.` };
    return { erro: "Código inválido. Confira o horário do celular e digite o código atual do app." };
  }
  const codigos = r.codigos;
  // O cookie só é trocado em concluirAtivacao, depois que a pessoa guardar os códigos.
  await marcarMfaConcluido(sessao);
  return { codigosRecuperacao: codigos };
}

export async function concluirAtivacao(): Promise<void> {
  const sessao = await lerSessao();
  if (!sessao?.mfaOk) redirect("/entrar");
  await promoverSessao(sessao);
  redirect("/");
}

export async function verificar(_: EstadoFormulario, dados: FormData): Promise<EstadoFormulario> {
  const { sessao, usuario, totpAtivo } = await exigirSessaoPendente();
  if (!totpAtivo) redirect("/configurar-mfa");

  const r = await conferirSegundoFator(usuario, texto(dados, "codigo"));
  if (!r.ok) {
    if (r.minutos) return { erro: `Muitas tentativas. Tente de novo em ${r.minutos} min.` };
    return { erro: "Código inválido ou já usado." };
  }
  await promoverSessao(sessao);
  redirect("/");
}

export async function sair(): Promise<void> {
  await encerrarSessao();
  redirect("/entrar");
}

export async function trocarMinhaSenha(_: EstadoFormulario, dados: FormData): Promise<EstadoFormulario> {
  const usuario = await exigirUsuario({ permitirSenhaTemporaria: true });
  const sessao = await lerSessao();
  if (!sessao) redirect("/entrar");

  const atual = String(dados.get("atual") ?? "");
  const nova = String(dados.get("senha") ?? "");
  const confirmacao = String(dados.get("confirmacao") ?? "");

  if (!usuario.senhaTemporaria && !(await conferirSenhaAtual(usuario.id, atual))) {
    return { erro: "A senha atual não confere." };
  }
  const problema = validarSenha(nova);
  if (problema) return { erro: problema };
  if (nova !== confirmacao) return { erro: "As senhas não conferem." };
  if (await conferirSenhaAtual(usuario.id, nova)) {
    return { erro: "Escolha uma senha diferente da atual." };
  }

  await trocarSenha(usuario, sessao.tokenHash, nova);
  redirect("/");
}
