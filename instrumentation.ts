/**
 * Tarefas periódicas do servidor: coleta de notícias e limpeza de sessões e limites vencidos.
 * Rodam no próprio processo do Next, sem depender de alguém abrir uma página. A trava no banco
 * (noticias_coleta) garante uma coleta por vez, mesmo com mais de um servidor no mesmo banco.
 */
const A_CADA_MS = 5 * 60_000;
const ATRASO_INICIAL_MS = 20_000;

export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  if (process.env.COLETA_AGENDADA === "0") return;

  const g = globalThis as unknown as { __devhubAgenda?: boolean };
  if (g.__devhubAgenda) return;
  g.__devhubAgenda = true;

  const tarefa = async () => {
    try {
      const [{ coletarSeVencido }, { limparSessoesExpiradas }, { limparLimitesVencidos }] = await Promise.all([
        import("./lib/noticias"),
        import("./lib/sessao"),
        import("./lib/limites"),
      ]);
      await Promise.all([limparSessoesExpiradas(), limparLimitesVencidos()]);
      if (await coletarSeVencido()) console.log(`[agenda] notícias atualizadas (${new Date().toISOString()})`);
    } catch (e) {
      console.error("[agenda]", e);
    }
  };

  console.log("[agenda] ativa: coleta de notícias e limpeza a cada 5 min");
  setTimeout(() => {
    void tarefa();
    setInterval(() => void tarefa(), A_CADA_MS).unref();
  }, ATRASO_INICIAL_MS).unref();
}
