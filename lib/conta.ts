import "server-only";
import { sql } from "./db";

/* ---------- Sessões ---------- */

export interface SessaoAberta {
  /** Identificador público da sessão: um pedaço do hash, nunca o token. */
  id: string;
  dispositivo: string;
  ip: string | null;
  criadaEm: Date;
  ultimoUso: Date;
  atual: boolean;
}

/** Resume o user-agent em "Navegador no Sistema". */
export function descreverDispositivo(ua: string | null): string {
  if (!ua) return "Dispositivo desconhecido";
  const navegador = /Edg\//.test(ua)
    ? "Edge"
    : /OPR\//.test(ua)
      ? "Opera"
      : /Firefox\//.test(ua)
        ? "Firefox"
        : /Chrome\//.test(ua)
          ? "Chrome"
          : /Safari\//.test(ua)
            ? "Safari"
            : "Navegador";
  const sistema = /iPhone|iPad/.test(ua)
    ? "iOS"
    : /Android/.test(ua)
      ? "Android"
      : /Windows/.test(ua)
        ? "Windows"
        : /Mac OS X/.test(ua)
          ? "macOS"
          : /Linux/.test(ua)
            ? "Linux"
            : null;
  return sistema ? `${navegador} no ${sistema}` : navegador;
}

/** Sessões com login completo e ainda válidas, a mais recente primeiro. */
export async function listarSessoes(usuarioId: string, tokenHashAtual: string): Promise<SessaoAberta[]> {
  const linhas = await sql<
    { token_hash: string; ip: string | null; user_agent: string | null; criada_em: Date; ultimo_uso: Date }[]
  >`
    SELECT token_hash, ip, user_agent, criada_em, ultimo_uso FROM sessoes
    WHERE usuario_id = ${usuarioId} AND mfa_ok AND expira_em > now()
    ORDER BY ultimo_uso DESC
  `;
  return linhas.map((l) => ({
    id: l.token_hash.slice(0, 16),
    dispositivo: descreverDispositivo(l.user_agent),
    ip: l.ip,
    criadaEm: l.criada_em,
    ultimoUso: l.ultimo_uso,
    atual: l.token_hash === tokenHashAtual,
  }));
}

/** Encerra uma sessão do próprio usuário pelo identificador público. Nunca a atual. */
export async function encerrarSessaoPorId(usuarioId: string, id: string, tokenHashAtual: string): Promise<boolean> {
  if (!/^[0-9a-f]{16}$/.test(id)) return false;
  const r = await sql`
    DELETE FROM sessoes
    WHERE usuario_id = ${usuarioId} AND left(token_hash, 16) = ${id} AND token_hash <> ${tokenHashAtual}
    RETURNING 1
  `;
  return r.length > 0;
}

export async function encerrarOutrasSessoes(usuarioId: string, tokenHashAtual: string): Promise<number> {
  const r = await sql`
    DELETE FROM sessoes WHERE usuario_id = ${usuarioId} AND token_hash <> ${tokenHashAtual} RETURNING 1
  `;
  return r.length;
}

/* ---------- Foto ---------- */

export const FOTO_MAX_BYTES = 512 * 1024;
export type TipoFoto = "image/png" | "image/jpeg" | "image/webp";

/** Descobre o formato pelos primeiros bytes (não confia no tipo que o navegador declara). */
export function tipoPelosBytes(b: Uint8Array): TipoFoto | null {
  if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b.length > 8 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return "image/png";
  if (
    b.length > 12 &&
    String.fromCharCode(...b.subarray(0, 4)) === "RIFF" &&
    String.fromCharCode(...b.subarray(8, 12)) === "WEBP"
  ) {
    return "image/webp";
  }
  return null;
}

export async function salvarFoto(usuarioId: string, conteudo: Uint8Array, tipo: TipoFoto): Promise<void> {
  await sql`
    INSERT INTO fotos_usuario (usuario_id, conteudo, tipo) VALUES (${usuarioId}, ${conteudo}, ${tipo})
    ON CONFLICT (usuario_id) DO UPDATE
      SET conteudo = excluded.conteudo, tipo = excluded.tipo, atualizada_em = now()
  `;
}

export async function removerFoto(usuarioId: string): Promise<void> {
  await sql`DELETE FROM fotos_usuario WHERE usuario_id = ${usuarioId}`;
}

export async function lerFoto(usuarioId: string): Promise<{ conteudo: Uint8Array; tipo: string } | null> {
  const [f] = await sql<{ conteudo: Uint8Array; tipo: string }[]>`
    SELECT f.conteudo, f.tipo FROM fotos_usuario f
    JOIN usuarios u ON u.id = f.usuario_id
    WHERE f.usuario_id = ${usuarioId} AND u.ativo
  `;
  return f ?? null;
}

/* ---------- Dados ---------- */

export async function atualizarNome(usuarioId: string, nome: string): Promise<void> {
  await sql`UPDATE usuarios SET nome = ${nome}, atualizado_em = now() WHERE id = ${usuarioId}`;
}
