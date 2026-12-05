"use server";

import { atualizarPaginas } from "@/lib/atualizar";
import { sql } from "@/lib/db";
import { exigirPermissao } from "@/lib/permissoes";
import { FERRAMENTAS } from "@/lib/ferramentas";

export interface EstadoFerramentas {
  erro?: string;
  ok?: string;
}

/** Grava quais ferramentas aparecem para o time. Caixa marcada = visível. */
export async function salvarVisiveis(_: EstadoFerramentas, dados: FormData): Promise<EstadoFerramentas> {
  await exigirPermissao("ferramentas", "configurar");
  const ocultas = FERRAMENTAS.filter((f) => dados.get(`visivel:${f.slug}`) !== "on").map((f) => f.slug);
  if (ocultas.length === FERRAMENTAS.length) {
    return { erro: "Deixe pelo menos uma ferramenta visível. Para esconder a página toda, use os perfis de acesso." };
  }

  await sql.begin(async (tx) => {
    await tx`DELETE FROM ferramentas_ocultas`;
    for (const slug of ocultas) {
      await tx`INSERT INTO ferramentas_ocultas (slug) VALUES (${slug})`;
    }
  });
  atualizarPaginas();
  return { ok: ocultas.length ? "Ferramentas salvas." : "Todas as ferramentas estão visíveis." };
}
