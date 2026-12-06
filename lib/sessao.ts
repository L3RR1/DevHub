import "server-only";
import { cookies, headers } from "next/headers";
import { sql } from "./db";
import { gerarToken, sha256 } from "./cripto";
import { ipCliente } from "./limites";

export const COOKIE_SESSAO = "devhub_sessao";

const DURACAO_COMPLETA_MS = 30 * 24 * 60 * 60 * 1000; // 30 dias
const DURACAO_PENDENTE_MS = 10 * 60 * 1000; // 10 min para concluir o MFA

export interface Sessao {
  tokenHash: string;
  usuarioId: string;
  mfaOk: boolean;
}

async function gravarCookie(token: string, expira: Date) {
  (await cookies()).set(COOKIE_SESSAO, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expira,
  });
}

/** Cria uma sessão nova (sempre com token novo, para evitar fixação de sessão). */
export async function criarSessao(usuarioId: string, mfaOk: boolean): Promise<void> {
  const token = gerarToken();
  const expira = new Date(Date.now() + (mfaOk ? DURACAO_COMPLETA_MS : DURACAO_PENDENTE_MS));
  const h = await headers();
  await sql`
    INSERT INTO sessoes (token_hash, usuario_id, mfa_ok, expira_em, ip, user_agent)
    VALUES (${sha256(token)}, ${usuarioId}, ${mfaOk}, ${expira},
            ${await ipCliente()},
            ${h.get("user-agent")?.slice(0, 300) ?? null})
  `;
  await gravarCookie(token, expira);
}

export async function lerSessao(): Promise<Sessao | null> {
  const token = (await cookies()).get(COOKIE_SESSAO)?.value;
  if (!token) return null;
  const tokenHash = sha256(token);
  const [linha] = await sql<{ usuario_id: string; mfa_ok: boolean; desatualizada: boolean }[]>`
    SELECT s.usuario_id, s.mfa_ok, s.ultimo_uso < now() - interval '5 minutes' AS desatualizada
    FROM sessoes s
    JOIN usuarios u ON u.id = s.usuario_id
    WHERE s.token_hash = ${tokenHash} AND s.expira_em > now() AND u.ativo
  `;
  if (!linha) return null;
  // Último uso, para a lista de sessões em Minha conta. Grava no máximo a cada 5 minutos.
  if (linha.desatualizada) await sql`UPDATE sessoes SET ultimo_uso = now() WHERE token_hash = ${tokenHash}`;
  return { tokenHash, usuarioId: linha.usuario_id, mfaOk: linha.mfa_ok };
}

/** Marca o MFA como concluído só no banco, sem trocar o cookie (usado ao mostrar os códigos de recuperação). */
export async function marcarMfaConcluido(sessao: Sessao): Promise<void> {
  await sql`UPDATE sessoes SET mfa_ok = true WHERE token_hash = ${sessao.tokenHash}`;
}

/** Troca uma sessão pendente por uma completa, com token novo. */
export async function promoverSessao(sessao: Sessao): Promise<void> {
  await sql`DELETE FROM sessoes WHERE token_hash = ${sessao.tokenHash}`;
  await criarSessao(sessao.usuarioId, true);
}

export async function encerrarSessao(): Promise<void> {
  const jar = await cookies();
  const token = jar.get(COOKIE_SESSAO)?.value;
  if (token) {
    await sql`DELETE FROM sessoes WHERE token_hash = ${sha256(token)}`;
  }
  jar.delete(COOKIE_SESSAO);
}

export async function limparSessoesExpiradas(): Promise<void> {
  await sql`DELETE FROM sessoes WHERE expira_em <= now()`;
}
