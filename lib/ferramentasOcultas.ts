import "server-only";
import { sql } from "./db";

/** Slugs das ferramentas que quem configura escondeu do time. */
export async function ferramentasOcultas(): Promise<Set<string>> {
  const linhas = await sql<{ slug: string }[]>`SELECT slug FROM ferramentas_ocultas`;
  return new Set(linhas.map((l) => l.slug));
}
