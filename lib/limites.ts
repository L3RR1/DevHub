import "server-only";
import { headers } from "next/headers";
import { isIP } from "node:net";
import { sql } from "./db";

/**
 * IP de quem fez a requisição. Usa o ÚLTIMO valor de X-Forwarded-For: atrás do proxy é o endereço que
 * o proxy viu; sem proxy, o Next preenche com o endereço da conexão. Os valores anteriores vêm do
 * cliente e podem ser inventados. Em produção, o app só deve aceitar conexões do proxy.
 */
export async function ipCliente(): Promise<string> {
  const xff = (await headers()).get("x-forwarded-for");
  const ultimo = xff?.split(",").map((p) => p.trim()).filter(Boolean).at(-1);
  return ultimo && isIP(ultimo) ? ultimo : "desconhecido";
}

export interface Limite {
  chave: string;
  maximo: number;
  /** Duração da janela, em minutos. Passado o máximo, a chave fica bloqueada até o fim da janela. */
  minutos: number;
}

/**
 * Conta uma tentativa em cada chave, de forma atômica, e devolve os minutos de espera se alguma
 * passou do máximo (ou null se a tentativa pode seguir).
 */
export async function reservarTentativa(limites: Limite[]): Promise<number | null> {
  let espera: number | null = null;
  for (const l of limites) {
    const [r] = await sql<{ tentativas: number; restante: number }[]>`
      INSERT INTO limites_tentativas AS t (chave, tentativas, janela_ate)
      VALUES (${l.chave}, 1, now() + make_interval(mins => ${l.minutos}))
      ON CONFLICT (chave) DO UPDATE SET
        tentativas = CASE WHEN t.janela_ate <= now() THEN 1 ELSE t.tentativas + 1 END,
        janela_ate = CASE WHEN t.janela_ate <= now() THEN now() + make_interval(mins => ${l.minutos}) ELSE t.janela_ate END
      RETURNING tentativas, extract(epoch FROM t.janela_ate - now())::float AS restante
    `;
    if (r.tentativas > l.maximo) {
      espera = Math.max(espera ?? 0, Math.max(1, Math.ceil(r.restante / 60)));
    }
  }
  return espera;
}

/** Zera as chaves depois de um acerto. */
export async function liberarTentativas(chaves: string[]): Promise<void> {
  if (chaves.length) await sql`DELETE FROM limites_tentativas WHERE chave IN ${sql(chaves)}`;
}

/** Apaga as contagens de um usuário (usado quando o administrador redefine o acesso). */
export async function liberarUsuario(usuarioId: string, email: string): Promise<void> {
  const e = email.toLowerCase();
  await sql`
    DELETE FROM limites_tentativas
    WHERE chave = ${"mfa:" + usuarioId} OR chave = ${"conta:" + e} OR starts_with(chave, ${"email-ip:" + e + "|"})
  `;
}

export async function limparLimitesVencidos(): Promise<void> {
  await sql`DELETE FROM limites_tentativas WHERE janela_ate <= now()`;
}

/**
 * Limita quantas verificações de senha (Argon2, ~19 MiB cada) rodam ao mesmo tempo, para que uma
 * enxurrada de logins não esgote memória e CPU. Passada a fila, a tentativa é recusada na hora.
 */
const MAX_SIMULTANEAS = 4;
const MAX_FILA = 32;
let ativas = 0;
const fila: (() => void)[] = [];

export class ServidorOcupado extends Error {}

export async function comVaga<T>(tarefa: () => Promise<T>): Promise<T> {
  if (ativas >= MAX_SIMULTANEAS) {
    if (fila.length >= MAX_FILA) throw new ServidorOcupado();
    await new Promise<void>((r) => fila.push(r));
  } else {
    ativas++;
  }
  try {
    return await tarefa();
  } finally {
    const proxima = fila.shift();
    if (proxima) proxima();
    else ativas--;
  }
}
