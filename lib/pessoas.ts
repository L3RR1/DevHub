import "server-only";
import { sql } from "./db";

export async function pessoasAtivas(): Promise<{ id: string; nome: string }[]> {
  return sql<{ id: string; nome: string }[]>`SELECT id, nome FROM usuarios WHERE ativo ORDER BY lower(nome)`;
}
