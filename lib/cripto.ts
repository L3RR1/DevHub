import "server-only";
import { createCipheriv, createDecipheriv, createHash, randomBytes, timingSafeEqual } from "node:crypto";

const segredo = process.env.SESSION_SECRET;
if (!segredo || segredo.length < 32) {
  throw new Error("SESSION_SECRET ausente ou curto demais (configure o .env.local).");
}

// Chave derivada para cifrar segredos TOTP em repouso.
const chave = createHash("sha256").update(`devhub:totp:${segredo}`).digest();

export function gerarToken(bytes = 32): string {
  return randomBytes(bytes).toString("base64url");
}

export function sha256(valor: string): string {
  return createHash("sha256").update(valor).digest("hex");
}

export function iguais(a: string, b: string): boolean {
  const ba = Buffer.from(a);
  const bb = Buffer.from(b);
  return ba.length === bb.length && timingSafeEqual(ba, bb);
}

/** AES-256-GCM; formato: iv.tag.conteudo (base64url). */
export function cifrar(texto: string): string {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", chave, iv);
  const conteudo = Buffer.concat([c.update(texto, "utf8"), c.final()]);
  return [iv, c.getAuthTag(), conteudo].map((b) => b.toString("base64url")).join(".");
}

export function decifrar(pacote: string): string {
  const [iv, tag, conteudo] = pacote.split(".").map((p) => Buffer.from(p, "base64url"));
  const d = createDecipheriv("aes-256-gcm", chave, iv);
  d.setAuthTag(tag);
  return Buffer.concat([d.update(conteudo), d.final()]).toString("utf8");
}
