import "server-only";
import { redirect } from "next/navigation";
import { hash, verify } from "@node-rs/argon2";
import * as OTPAuth from "otpauth";
import { randomInt } from "node:crypto";
import type postgres from "postgres";
import { sql } from "./db";
import { cifrar, decifrar, sha256 } from "./cripto";
import { lerSessao, type Sessao } from "./sessao";
import { comVaga, ipCliente, liberarTentativas, reservarTentativa, ServidorOcupado, type Limite } from "./limites";

export const SENHA_MINIMO = 12;
/** Erros seguidos (por e-mail e IP no login; por conta no segundo fator) antes de esperar. */
export const MAX_FALHAS = 5;
/** Tentativas por conta, somando todos os IPs: só um ataque espalhado chega lá. */
export const MAX_TENTATIVAS_CONTA = 100;
const MAX_TENTATIVAS_IP = 30;
const JANELA_MINUTOS = 15;
const EMISSOR = "DEVHub";

export interface Usuario {
  id: string;
  nome: string;
  email: string;
  perfilId: number;
  perfil: string;
  administrador: boolean;
  senhaTemporaria: boolean;
  /** Muda a cada nova foto (usado na URL, para o navegador não mostrar a antiga). Null sem foto. */
  fotoVersao: number | null;
}

interface LinhaUsuario {
  id: string;
  nome: string;
  email: string;
  senha_hash: string;
  totp_ativo: boolean;
  falhas_login: number;
  bloqueado_ate: Date | null;
  senha_temporaria: boolean;
  perfil_id: number;
  perfil: string;
  administrador: boolean;
  foto_versao: number | null;
}

/* ---------- Leitura ---------- */

export async function existeUsuario(): Promise<boolean> {
  const [{ existe }] = await sql<{ existe: boolean }[]>`SELECT EXISTS (SELECT 1 FROM usuarios) AS existe`;
  return existe;
}

async function buscarPorId(id: string): Promise<LinhaUsuario | undefined> {
  const [u] = await sql<LinhaUsuario[]>`
    SELECT u.id, u.nome, u.email, u.senha_hash, u.totp_ativo, u.falhas_login, u.bloqueado_ate,
           u.senha_temporaria, u.perfil_id, p.nome AS perfil, p.administrador,
           floor(extract(epoch FROM f.atualizada_em))::int AS foto_versao
    FROM usuarios u
    JOIN perfis p ON p.id = u.perfil_id
    LEFT JOIN fotos_usuario f ON f.usuario_id = u.id
    WHERE u.id = ${id} AND u.ativo
  `;
  return u;
}

function publico(u: LinhaUsuario): Usuario {
  return {
    id: u.id,
    nome: u.nome,
    email: u.email,
    perfilId: u.perfil_id,
    perfil: u.perfil,
    administrador: u.administrador,
    senhaTemporaria: u.senha_temporaria,
    fotoVersao: u.foto_versao,
  };
}

/**
 * Exige um usuário com login completo (senha + MFA). Redireciona para a etapa que falta.
 * Use em toda página e Server Action protegida.
 */
export async function exigirUsuario(opcoes: { permitirSenhaTemporaria?: boolean } = {}): Promise<Usuario> {
  const sessao = await lerSessao();
  if (!sessao) {
    redirect((await existeUsuario()) ? "/entrar" : "/cadastro");
  }
  const u = await buscarPorId(sessao.usuarioId);
  if (!u) redirect("/entrar");
  if (!sessao.mfaOk) {
    redirect(u.totp_ativo ? "/entrar/verificacao" : "/configurar-mfa");
  }
  if (u.senha_temporaria && !opcoes.permitirSenhaTemporaria) redirect("/trocar-senha");
  return publico(u);
}

/** Usuário com login completo, ou null para visitantes (usado em páginas públicas). */
export async function usuarioOpcional(): Promise<Usuario | null> {
  const sessao = await lerSessao();
  if (!sessao?.mfaOk) return null;
  const u = await buscarPorId(sessao.usuarioId);
  if (!u || u.senha_temporaria) return null;
  return publico(u);
}

export async function exigirAdministrador(): Promise<Usuario> {
  const u = await exigirUsuario();
  if (!u.administrador) redirect("/sem-acesso");
  return u;
}

/** Troca a senha do próprio usuário e encerra as outras sessões dele. */
export async function trocarSenha(usuario: Usuario, sessaoAtual: string, nova: string): Promise<void> {
  const senhaHash = await hash(nova);
  await sql.begin(async (tx) => {
    await tx`UPDATE usuarios SET senha_hash = ${senhaHash}, senha_temporaria = false, atualizado_em = now()
             WHERE id = ${usuario.id}`;
    await tx`DELETE FROM sessoes WHERE usuario_id = ${usuario.id} AND token_hash <> ${sessaoAtual}`;
  });
}

export async function conferirSenhaAtual(usuarioId: string, senha: string): Promise<boolean> {
  const [u] = await sql<{ senha_hash: string }[]>`SELECT senha_hash FROM usuarios WHERE id = ${usuarioId}`;
  return !!u && (await verify(u.senha_hash, senha));
}

export async function hashSenha(senha: string): Promise<string> {
  return hash(senha);
}

/** Exige uma sessão que ainda está na etapa de MFA (senha já conferida). */
export async function exigirSessaoPendente(): Promise<{ sessao: Sessao; usuario: Usuario; totpAtivo: boolean }> {
  const sessao = await lerSessao();
  if (!sessao) redirect("/entrar");
  const u = await buscarPorId(sessao.usuarioId);
  if (!u) redirect("/entrar");
  if (sessao.mfaOk) redirect("/");
  return { sessao, usuario: publico(u), totpAtivo: u.totp_ativo };
}

/* ---------- Senha ---------- */

export function validarSenha(senha: string): string | null {
  if (senha.length < SENHA_MINIMO) return `A senha precisa ter pelo menos ${SENHA_MINIMO} caracteres.`;
  if (senha.length > 128) return "A senha pode ter no máximo 128 caracteres.";
  return null;
}

export async function criarPrimeiroAdministrador(nome: string, email: string, senha: string): Promise<string | null> {
  const senhaHash = await hash(senha);
  // A checagem e a inserção acontecem na mesma transação, com bloqueio, para
  // que dois cadastros simultâneos não criem dois administradores.
  return sql.begin(async (tx) => {
    await tx`LOCK TABLE usuarios IN EXCLUSIVE MODE`;
    const [{ total }] = await tx<{ total: number }[]>`SELECT count(*)::int AS total FROM usuarios`;
    if (total > 0) return null;
    const [u] = await tx<{ id: string }[]>`
      INSERT INTO usuarios (nome, email, senha_hash, perfil_id)
      VALUES (${nome}, ${email}, ${senhaHash}, (SELECT id FROM perfis WHERE nome = 'Administrador'))
      RETURNING id
    `;
    return u.id;
  });
}

// Hash fixo para gastar o mesmo tempo quando o e-mail não existe.
let hashFalso: Promise<string> | null = null;
function obterHashFalso() {
  hashFalso ??= hash("devhub-senha-inexistente");
  return hashFalso;
}

export type ResultadoLogin =
  | { ok: true; usuarioId: string }
  | { ok: false; motivo: "credenciais" | "bloqueado" | "ocupado"; minutos?: number };

/**
 * Limites do login. As chaves não dependem de o e-mail existir, então a resposta "muitas tentativas"
 * não revela quem tem conta. Quem erra a senha trava o próprio IP para aquele e-mail, não a conta
 * inteira; a chave da conta só pega ataques espalhados por muitos IPs.
 */
function limitesLogin(email: string, ip: string): Limite[] {
  return [
    { chave: `ip:${ip}`, maximo: MAX_TENTATIVAS_IP, minutos: JANELA_MINUTOS },
    { chave: `email-ip:${email}|${ip}`, maximo: MAX_FALHAS, minutos: JANELA_MINUTOS },
    { chave: `conta:${email}`, maximo: MAX_TENTATIVAS_CONTA, minutos: JANELA_MINUTOS },
  ];
}

export async function conferirSenha(emailInformado: string, senha: string): Promise<ResultadoLogin> {
  const email = emailInformado.trim().toLowerCase().slice(0, 320);
  const ip = await ipCliente();
  // A tentativa é contada antes da conferência: requisições simultâneas não passam do limite.
  const minutos = await reservarTentativa(limitesLogin(email, ip));
  if (minutos) return { ok: false, motivo: "bloqueado", minutos };

  const [u] = await sql<{ id: string; senha_hash: string }[]>`
    SELECT id, senha_hash FROM usuarios WHERE lower(email) = ${email} AND ativo
  `;
  let certa: boolean;
  try {
    // E-mail inexistente também gasta uma verificação, para levar o mesmo tempo.
    certa = await comVaga(async () => verify(u ? u.senha_hash : await obterHashFalso(), senha.slice(0, 1024)));
  } catch (e) {
    if (e instanceof ServidorOcupado) return { ok: false, motivo: "ocupado" };
    throw e;
  }
  if (!u || !certa) return { ok: false, motivo: "credenciais" };

  // Acertar a senha não zera o contador do segundo fator, que é separado.
  await liberarTentativas([`email-ip:${email}|${ip}`, `conta:${email}`]);
  return { ok: true, usuarioId: u.id };
}

/** Conta uma tentativa de segundo fator. Devolve os minutos de espera, se passou do limite. */
function reservarSegundoFator(usuarioId: string): Promise<number | null> {
  return reservarTentativa([{ chave: `mfa:${usuarioId}`, maximo: MAX_FALHAS, minutos: JANELA_MINUTOS }]);
}

export type ResultadoFator = { ok: true } | { ok: false; minutos?: number };

/* ---------- MFA (TOTP) ---------- */

function totp(email: string, segredoBase32: string) {
  return new OTPAuth.TOTP({
    issuer: EMISSOR,
    label: email,
    algorithm: "SHA1",
    digits: 6,
    period: 30,
    secret: OTPAuth.Secret.fromBase32(segredoBase32),
  });
}

/** Gera (ou reaproveita) o segredo pendente e devolve a URI otpauth:// e a chave para digitação manual. */
export async function prepararTotp(usuario: Usuario): Promise<{ uri: string; chave: string }> {
  const [linha] = await sql<{ totp_segredo_pendente: string | null }[]>`
    SELECT totp_segredo_pendente FROM usuarios WHERE id = ${usuario.id}
  `;
  let base32: string;
  if (linha?.totp_segredo_pendente) {
    base32 = decifrar(linha.totp_segredo_pendente);
  } else {
    base32 = new OTPAuth.Secret({ size: 20 }).base32;
    await sql`UPDATE usuarios SET totp_segredo_pendente = ${cifrar(base32)} WHERE id = ${usuario.id}`;
  }
  return { uri: totp(usuario.email, base32).toString(), chave: base32.match(/.{1,4}/g)!.join(" ") };
}

function normalizarCodigo(codigo: string) {
  return codigo.replace(/\s+/g, "");
}

/** Valida o código contra um segredo e devolve o passo de tempo usado, ou null. */
function passoValido(email: string, base32: string, codigo: string): number | null {
  const delta = totp(email, base32).validate({ token: normalizarCodigo(codigo), window: 1 });
  if (delta === null) return null;
  return Math.floor(Date.now() / 1000 / 30) + delta;
}

/** Confirma o primeiro código, ativa o MFA e devolve os códigos de recuperação (mostrados uma única vez). */
export async function confirmarTotp(
  usuario: Usuario,
  codigo: string,
): Promise<{ ok: true; codigos: string[] } | { ok: false; minutos?: number }> {
  const minutos = await reservarSegundoFator(usuario.id);
  if (minutos) return { ok: false, minutos };

  const [linha] = await sql<{ totp_segredo_pendente: string | null }[]>`
    SELECT totp_segredo_pendente FROM usuarios WHERE id = ${usuario.id}
  `;
  if (!linha?.totp_segredo_pendente) return { ok: false };
  const pendente = linha.totp_segredo_pendente;
  const passo = passoValido(usuario.email, decifrar(pendente), codigo);
  if (passo === null) return { ok: false };

  const codigos = novosCodigos();
  const trocou = await sql.begin(async (tx) => {
    // Só troca se o segredo pendente ainda é o mesmo que foi conferido.
    const linhas = await tx`
      UPDATE usuarios SET totp_segredo = ${pendente}, totp_segredo_pendente = NULL, totp_ativo = true,
             totp_ultimo_passo = ${passo}, atualizado_em = now()
      WHERE id = ${usuario.id} AND totp_segredo_pendente = ${pendente}
      RETURNING id
    `;
    if (linhas.length === 0) return false;
    await gravarCodigos(tx, usuario.id, codigos);
    return true;
  });
  if (!trocou) return { ok: false };
  await liberarTentativas([`mfa:${usuario.id}`]);
  return { ok: true, codigos };
}

/* ---------- Códigos de recuperação ---------- */

const ALFABETO_CODIGO = "abcdefghjkmnpqrstuvwxyz23456789";

/** Dez códigos no formato xxxx-xxxx, sem caracteres ambíguos. */
function novosCodigos(): string[] {
  return Array.from({ length: 10 }, () => {
    const t = Array.from({ length: 8 }, () => ALFABETO_CODIGO[randomInt(ALFABETO_CODIGO.length)]).join("");
    return `${t.slice(0, 4)}-${t.slice(4)}`;
  });
}

async function gravarCodigos(tx: postgres.TransactionSql, usuarioId: string, codigos: string[]) {
  await tx`DELETE FROM codigos_recuperacao WHERE usuario_id = ${usuarioId}`;
  for (const c of codigos) {
    await tx`INSERT INTO codigos_recuperacao (usuario_id, codigo_hash) VALUES (${usuarioId}, ${sha256(c)})`;
  }
}

/** Troca todos os códigos de recuperação por dez novos (mostrados uma única vez). */
export async function regenerarCodigos(usuarioId: string): Promise<string[]> {
  const codigos = novosCodigos();
  await sql.begin((tx) => gravarCodigos(tx, usuarioId, codigos));
  return codigos;
}

export async function codigosRestantes(usuarioId: string): Promise<number> {
  const [{ total }] = await sql<{ total: number }[]>`
    SELECT count(*)::int AS total FROM codigos_recuperacao WHERE usuario_id = ${usuarioId} AND usado_em IS NULL
  `;
  return total;
}

/** Confere um código do app ou um código de recuperação. */
export async function conferirSegundoFator(usuario: Usuario, codigo: string): Promise<ResultadoFator> {
  const minutos = await reservarSegundoFator(usuario.id);
  if (minutos) return { ok: false, minutos };
  const limpo = normalizarCodigo(codigo).toLowerCase().slice(0, 32);
  const acertou = async () => {
    await liberarTentativas([`mfa:${usuario.id}`]);
    return { ok: true } as const;
  };

  if (/^\d{6}$/.test(limpo)) {
    const [linha] = await sql<{ totp_segredo: string | null }[]>`
      SELECT totp_segredo FROM usuarios WHERE id = ${usuario.id}
    `;
    if (!linha?.totp_segredo) return { ok: false };
    const passo = passoValido(usuario.email, decifrar(linha.totp_segredo), limpo);
    if (passo !== null) {
      // A checagem de reuso fica no próprio UPDATE: duas requisições com o mesmo código não passam juntas.
      const usados = await sql`
        UPDATE usuarios SET totp_ultimo_passo = ${passo}
        WHERE id = ${usuario.id} AND (totp_ultimo_passo IS NULL OR totp_ultimo_passo < ${passo})
        RETURNING id
      `;
      if (usados.length > 0) return acertou();
    }
  } else {
    const formatado = limpo.length === 8 ? `${limpo.slice(0, 4)}-${limpo.slice(4)}` : limpo;
    const usados = await sql`
      UPDATE codigos_recuperacao SET usado_em = now()
      WHERE id = (
        SELECT id FROM codigos_recuperacao
        WHERE usuario_id = ${usuario.id} AND codigo_hash = ${sha256(formatado)} AND usado_em IS NULL
        LIMIT 1
      )
      RETURNING id
    `;
    if (usados.length > 0) return acertou();
  }

  return { ok: false };
}

/** Descarta um segredo TOTP pendente (troca de app cancelada). */
export async function descartarTotpPendente(usuarioId: string): Promise<void> {
  await sql`UPDATE usuarios SET totp_segredo_pendente = NULL WHERE id = ${usuarioId}`;
}
