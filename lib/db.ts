import "server-only";
import postgres from "postgres";

const url = process.env.DATABASE_URL;
if (!url) {
  throw new Error("DATABASE_URL não definida (configure o .env.local).");
}

// Uma única conexão-pool por processo, reaproveitada entre recargas do servidor de desenvolvimento.
const global = globalThis as unknown as { __devhubSql?: postgres.Sql };

export const sql =
  global.__devhubSql ??
  postgres(url, {
    max: 10,
    idle_timeout: 30,
    onnotice: () => {},
  });

if (process.env.NODE_ENV !== "production") {
  global.__devhubSql = sql;
}
