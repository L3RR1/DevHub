// Aplica, em ordem, as migrações de db/migracoes que ainda não rodaram.
// Uso: npm run db:migrar   (lê DATABASE_URL do .env.local)
import { readdir, readFile } from "node:fs/promises";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import postgres from "postgres";

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL não definida. Rode com: node --env-file=.env.local db/migrar.mjs");
  process.exit(1);
}

const sql = postgres(url, { max: 1, onnotice: () => {} });
const pasta = join(dirname(fileURLToPath(import.meta.url)), "migracoes");

try {
  await sql`CREATE TABLE IF NOT EXISTS migracoes_aplicadas (
    nome text PRIMARY KEY,
    aplicada_em timestamptz NOT NULL DEFAULT now()
  )`;

  const feitas = new Set((await sql`SELECT nome FROM migracoes_aplicadas`).map((r) => r.nome));
  const arquivos = (await readdir(pasta)).filter((f) => f.endsWith(".sql")).sort();
  const pendentes = arquivos.filter((f) => !feitas.has(f));

  if (pendentes.length === 0) {
    console.log("Banco já está atualizado.");
  }

  for (const arquivo of pendentes) {
    const conteudo = await readFile(join(pasta, arquivo), "utf8");
    await sql.begin(async (tx) => {
      await tx.unsafe(conteudo);
      await tx`INSERT INTO migracoes_aplicadas (nome) VALUES (${arquivo})`;
    });
    console.log(`Aplicada: ${arquivo}`);
  }
} catch (erro) {
  console.error("Falha na migração:", erro.message);
  process.exitCode = 1;
} finally {
  await sql.end();
}
