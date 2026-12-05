"use server";

import { atualizarPaginas } from "@/lib/atualizar";
import { redirect } from "next/navigation";
import { sql } from "@/lib/db";
import { exigirPermissao, permissoesDoPerfil } from "@/lib/permissoes";
import { criarSlug, ID_VALIDO, rankingPorSlug } from "@/lib/rankings";
import { hojeISOemSP } from "@/lib/formatos";

export interface EstadoRanking {
  erro?: string;
  ok?: string;
}

const SLUGS_RESERVADOS = new Set(["novo", "configurar", "avaliar"]);

function texto(dados: FormData, campo: string, max = 200) {
  return String(dados.get(campo) ?? "").trim().slice(0, max);
}

function ehViolacaoUnica(e: unknown) {
  return typeof e === "object" && e !== null && "code" in e && (e as { code: string }).code === "23505";
}

async function rankingOuErro(dados: FormData) {
  const ranking = await rankingPorSlug(texto(dados, "slug", 60));
  if (!ranking) redirect("/rankings");
  return ranking;
}

/* ---------- Rankings (configurar) ---------- */

export async function criarRanking(_: EstadoRanking, dados: FormData): Promise<EstadoRanking> {
  const usuario = await exigirPermissao("rankings", "configurar");
  const nome = texto(dados, "nome", 60);
  const singular = texto(dados, "itemSingular", 30).toLowerCase() || "item";
  const pluralTexto = texto(dados, "itemPlural", 30).toLowerCase() || "itens";
  const slug = criarSlug(nome);

  if (nome.length < 2) return { erro: "Dê um nome ao ranking." };
  if (!slug || SLUGS_RESERVADOS.has(slug)) return { erro: "Escolha outro nome para o ranking." };

  try {
    await sql`
      INSERT INTO rankings (slug, nome, item_singular, item_plural, ordem, criado_por)
      VALUES (${slug}, ${nome}, ${singular}, ${pluralTexto},
              (SELECT coalesce(max(ordem), 0) + 1 FROM rankings), ${usuario.id})
    `;
  } catch (e) {
    if (ehViolacaoUnica(e)) return { erro: `Já existe um ranking com o endereço /rankings/${slug}. Use outro nome.` };
    throw e;
  }
  atualizarPaginas();
  redirect(`/rankings/${slug}/configurar`);
}

export async function salvarRanking(_: EstadoRanking, dados: FormData): Promise<EstadoRanking> {
  await exigirPermissao("rankings", "configurar");
  const ranking = await rankingOuErro(dados);

  const nome = texto(dados, "nome", 60);
  const descricao = texto(dados, "descricao", 200);
  const singular = texto(dados, "itemSingular", 30).toLowerCase();
  const pluralTexto = texto(dados, "itemPlural", 30).toLowerCase();
  if (nome.length < 2) return { erro: "Dê um nome ao ranking." };
  if (!singular || !pluralTexto) return { erro: "Diga como chamar o que é avaliado, no singular e no plural." };

  const ids = dados.getAll("criterioId").map(String);
  const nomes = dados.getAll("criterioNome").map((v) => String(v).trim().slice(0, 40));
  const pesos = dados.getAll("criterioPeso").map(Number);
  if (ids.length !== nomes.length || ids.length !== pesos.length) return { erro: "Formulário inválido." };

  const criterios = ids.map((id, i) => ({ id: id ? Number(id) : null, nome: nomes[i], peso: pesos[i] }));
  if (criterios.length === 0) return { erro: "O ranking precisa de pelo menos um critério." };
  if (criterios.some((c) => c.nome.length === 0)) return { erro: "Todo critério precisa de um nome." };
  if (criterios.some((c) => !Number.isInteger(c.peso) || c.peso < 1 || c.peso > 10)) {
    return { erro: "Os pesos vão de 1 a 10." };
  }
  const repetido = criterios.find(
    (c, i) => criterios.findIndex((o) => o.nome.toLowerCase() === c.nome.toLowerCase()) !== i,
  );
  if (repetido) return { erro: `O critério “${repetido.nome}” aparece duas vezes.` };
  const existentes = new Set(ranking.criterios.map((c) => c.id));
  if (criterios.some((c) => c.id !== null && !existentes.has(c.id))) return { erro: "Formulário desatualizado. Recarregue a página." };

  await sql.begin(async (tx) => {
    await tx`
      UPDATE rankings SET nome = ${nome}, descricao = ${descricao}, item_singular = ${singular}, item_plural = ${pluralTexto}
      WHERE id = ${ranking.id}
    `;
    const mantidos = criterios.filter((c) => c.id !== null).map((c) => c.id!);
    // Remover um critério apaga as notas dele (a nota final passa a usar só os outros).
    await tx`DELETE FROM criterios WHERE ranking_id = ${ranking.id} AND id <> ALL(${mantidos})`;
    // Nomes temporários evitam conflito do índice único ao trocar nomes entre critérios.
    await tx`UPDATE criterios SET nome = '__' || id WHERE ranking_id = ${ranking.id}`;
    for (const [ordem, c] of criterios.entries()) {
      if (c.id !== null) {
        await tx`UPDATE criterios SET nome = ${c.nome}, peso = ${c.peso}, ordem = ${ordem} WHERE id = ${c.id}`;
      } else {
        await tx`INSERT INTO criterios (ranking_id, nome, peso, ordem) VALUES (${ranking.id}, ${c.nome}, ${c.peso}, ${ordem})`;
      }
    }
  });

  // Redireciona para recarregar o formulário com os ids dos critérios novos.
  atualizarPaginas();
  redirect(`/rankings/${ranking.slug}/configurar?salvo=1`);
}

export async function excluirRanking(_: EstadoRanking, dados: FormData): Promise<EstadoRanking> {
  await exigirPermissao("rankings", "configurar");
  const ranking = await rankingOuErro(dados);
  if (texto(dados, "confirmacao", 60) !== ranking.nome) {
    return { erro: `Digite “${ranking.nome}” para confirmar.` };
  }
  await sql`DELETE FROM rankings WHERE id = ${ranking.id}`;
  atualizarPaginas();
  redirect("/rankings");
}

/* ---------- Itens (criar / editar) ---------- */

export async function cadastrarItem(_: EstadoRanking, dados: FormData): Promise<EstadoRanking> {
  const usuario = await exigirPermissao("rankings", "criar");
  const ranking = await rankingOuErro(dados);
  const nome = texto(dados, "nome", 80);
  const categoria = texto(dados, "categoria", 40);
  const observacao = texto(dados, "observacao", 300);
  if (nome.length < 2) return { erro: `Informe o nome do ${ranking.itemSingular}.` };

  let id: string;
  try {
    [{ id }] = await sql<{ id: string }[]>`
      INSERT INTO itens (ranking_id, nome, categoria, observacao, criado_por)
      VALUES (${ranking.id}, ${nome}, ${categoria}, ${observacao}, ${usuario.id})
      RETURNING id
    `;
  } catch (e) {
    if (ehViolacaoUnica(e)) return { erro: `“${nome}” já está no ranking.` };
    throw e;
  }
  atualizarPaginas();
  redirect(
    dados.get("depois") === "avaliar" ? `/rankings/${ranking.slug}/avaliar?item=${id}` : `/rankings/${ranking.slug}/${id}`,
  );
}

async function itemDoRanking(rankingId: number, id: string) {
  if (!ID_VALIDO.test(id)) return null;
  const [item] = await sql<{ id: string; nome: string }[]>`
    SELECT id, nome FROM itens WHERE id = ${id} AND ranking_id = ${rankingId} AND ativo
  `;
  return item ?? null;
}

export async function editarItem(_: EstadoRanking, dados: FormData): Promise<EstadoRanking> {
  await exigirPermissao("rankings", "editar");
  const ranking = await rankingOuErro(dados);
  const item = await itemDoRanking(ranking.id, texto(dados, "itemId", 40));
  if (!item) return { erro: `Este ${ranking.itemSingular} não existe mais.` };

  const nome = texto(dados, "nome", 80);
  if (nome.length < 2) return { erro: `Informe o nome do ${ranking.itemSingular}.` };
  try {
    await sql`
      UPDATE itens SET nome = ${nome}, categoria = ${texto(dados, "categoria", 40)},
             observacao = ${texto(dados, "observacao", 300)}
      WHERE id = ${item.id}
    `;
  } catch (e) {
    if (ehViolacaoUnica(e)) return { erro: `“${nome}” já está no ranking.` };
    throw e;
  }
  atualizarPaginas();
  return { ok: "Alterações salvas." };
}

export async function removerItem(_: EstadoRanking, dados: FormData): Promise<EstadoRanking> {
  await exigirPermissao("rankings", "editar");
  const ranking = await rankingOuErro(dados);
  const item = await itemDoRanking(ranking.id, texto(dados, "itemId", 40));
  if (item) await sql`UPDATE itens SET ativo = false WHERE id = ${item.id}`;
  atualizarPaginas();
  redirect(`/rankings/${ranking.slug}`);
}

/* ---------- Avaliações (criar) ---------- */

export async function avaliar(_: EstadoRanking, dados: FormData): Promise<EstadoRanking> {
  const usuario = await exigirPermissao("rankings", "criar");
  const ranking = await rankingOuErro(dados);
  const item = await itemDoRanking(ranking.id, texto(dados, "itemId", 40));
  if (!item) return { erro: `Escolha o ${ranking.itemSingular} que você está avaliando.` };
  if (ranking.criterios.length === 0) return { erro: "Este ranking ainda não tem critérios." };

  const data = texto(dados, "dataVisita", 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(data) || Number.isNaN(Date.parse(data))) return { erro: "Informe a data da visita." };
  if (data > hojeISOemSP()) return { erro: "A data da visita não pode estar no futuro." };
  if (data < "2000-01-01") return { erro: "Confira a data da visita." };

  const notas: { criterioId: number; nota: number }[] = [];
  for (const c of ranking.criterios) {
    const nota = Number(dados.get(`nota:${c.id}`));
    if (!Number.isInteger(nota) || nota < 1 || nota > 10) return { erro: `Dê uma nota de 1 a 10 para ${c.nome}.` };
    notas.push({ criterioId: c.id, nota });
  }

  await sql.begin(async (tx) => {
    const [{ id }] = await tx<{ id: string }[]>`
      INSERT INTO avaliacoes (item_id, usuario_id, data_visita, comentario)
      VALUES (${item.id}, ${usuario.id}, ${data}, ${texto(dados, "comentario", 500)})
      RETURNING id
    `;
    for (const n of notas) {
      await tx`INSERT INTO avaliacao_notas (avaliacao_id, criterio_id, nota) VALUES (${id}, ${n.criterioId}, ${n.nota})`;
    }
  });
  atualizarPaginas();
  redirect(`/rankings/${ranking.slug}/${item.id}?avaliado=1`);
}

/** Quem avaliou pode apagar a própria avaliação; quem tem "editar" pode apagar qualquer uma. */
export async function excluirAvaliacao(_: EstadoRanking, dados: FormData): Promise<EstadoRanking> {
  const usuario = await exigirPermissao("rankings", "ver");
  const id = texto(dados, "avaliacaoId", 40);
  if (!ID_VALIDO.test(id)) return { erro: "Avaliação inválida." };

  const [avaliacao] = await sql<{ usuario_id: string | null }[]>`SELECT usuario_id FROM avaliacoes WHERE id = ${id}`;
  if (!avaliacao) {
    atualizarPaginas();
    return {};
  }
  const permissoes = await permissoesDoPerfil(usuario.perfilId, usuario.administrador);
  const propria = avaliacao.usuario_id === usuario.id && permissoes.rankings.criar;
  if (!propria && !permissoes.rankings.editar) return { erro: "Você só pode apagar as suas avaliações." };

  await sql`DELETE FROM avaliacoes WHERE id = ${id}`;
  atualizarPaginas();
  return { ok: "Avaliação apagada." };
}
