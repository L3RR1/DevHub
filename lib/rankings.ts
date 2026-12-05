import "server-only";
import { sql } from "./db";

export interface Criterio {
  id: number;
  nome: string;
  peso: number;
}

export interface Ranking {
  id: number;
  slug: string;
  nome: string;
  descricao: string;
  itemSingular: string;
  itemPlural: string;
  criterios: Criterio[];
}

export interface ItemPontuado {
  id: string;
  nome: string;
  categoria: string;
  observacao: string;
  avaliacoes: number;
  /** Média de cada critério (1 a 10), só dos critérios que já receberam nota. */
  medias: Record<number, number>;
  /** Nota final ponderada (1 a 10), ou null se ainda não há avaliação. */
  pontos: number | null;
  ultimaVisita: Date | null;
}

/**
 * Nota final = média ponderada das médias de cada critério.
 * Como toda avaliação dá nota a todos os critérios, isso é igual à média das notas ponderadas de cada visita.
 * Critérios sem nota (ex.: criados depois) ficam de fora e os pesos se redistribuem.
 */
export function pontuar(medias: Record<number, number>, criterios: Criterio[]): number | null {
  let soma = 0;
  let pesos = 0;
  for (const c of criterios) {
    const m = medias[c.id];
    if (m === undefined) continue;
    soma += m * c.peso;
    pesos += c.peso;
  }
  return pesos === 0 ? null : soma / pesos;
}

interface LinhaRanking {
  id: number;
  slug: string;
  nome: string;
  descricao: string;
  item_singular: string;
  item_plural: string;
  criterios: Criterio[];
}

function paraRanking(l: LinhaRanking): Ranking {
  return {
    id: l.id,
    slug: l.slug,
    nome: l.nome,
    descricao: l.descricao,
    itemSingular: l.item_singular,
    itemPlural: l.item_plural,
    criterios: l.criterios,
  };
}

const CAMPOS_RANKING = sql`
  r.id, r.slug, r.nome, r.descricao, r.item_singular, r.item_plural,
  coalesce((
    SELECT json_agg(json_build_object('id', c.id, 'nome', c.nome, 'peso', c.peso) ORDER BY c.ordem, c.id)
    FROM criterios c WHERE c.ranking_id = r.id
  ), '[]'::json) AS criterios
`;

export async function listarRankings(): Promise<Ranking[]> {
  const linhas = await sql<LinhaRanking[]>`SELECT ${CAMPOS_RANKING} FROM rankings r ORDER BY r.ordem, r.id`;
  return linhas.map(paraRanking);
}

export async function rankingPorSlug(slug: string): Promise<Ranking | null> {
  const [l] = await sql<LinhaRanking[]>`SELECT ${CAMPOS_RANKING} FROM rankings r WHERE r.slug = ${slug}`;
  return l ? paraRanking(l) : null;
}

/** Itens ativos do ranking, já pontuados e ordenados (avaliados primeiro, por nota). */
export async function itensPontuados(ranking: Ranking): Promise<ItemPontuado[]> {
  const linhas = await sql<
    {
      id: string;
      nome: string;
      categoria: string;
      observacao: string;
      avaliacoes: number;
      ultima_visita: Date | null;
      medias: Record<string, number> | null;
    }[]
  >`
    SELECT i.id, i.nome, i.categoria, i.observacao,
           (SELECT count(*)::int FROM avaliacoes a WHERE a.item_id = i.id) AS avaliacoes,
           (SELECT max(a.data_visita) FROM avaliacoes a WHERE a.item_id = i.id) AS ultima_visita,
           (SELECT json_object_agg(m.criterio_id, m.media)
              FROM (SELECT n.criterio_id, avg(n.nota)::float AS media
                      FROM avaliacao_notas n JOIN avaliacoes a ON a.id = n.avaliacao_id
                     WHERE a.item_id = i.id
                     GROUP BY n.criterio_id) m) AS medias
    FROM itens i
    WHERE i.ranking_id = ${ranking.id} AND i.ativo
  `;

  const itens = linhas.map((l): ItemPontuado => {
    const medias = Object.fromEntries(Object.entries(l.medias ?? {}).map(([k, v]) => [Number(k), v]));
    return {
      id: l.id,
      nome: l.nome,
      categoria: l.categoria,
      observacao: l.observacao,
      avaliacoes: l.avaliacoes,
      medias,
      pontos: l.avaliacoes > 0 ? pontuar(medias, ranking.criterios) : null,
      ultimaVisita: l.ultima_visita,
    };
  });

  return itens.sort((a, b) => {
    if (a.pontos === null || b.pontos === null) {
      if (a.pontos !== b.pontos) return a.pontos === null ? 1 : -1;
      return a.nome.localeCompare(b.nome, "pt-BR");
    }
    return b.pontos - a.pontos || b.avaliacoes - a.avaliacoes || a.nome.localeCompare(b.nome, "pt-BR");
  });
}

export interface Avaliacao {
  id: string;
  usuarioId: string | null;
  autor: string | null;
  dataVisita: Date;
  comentario: string;
  notas: Record<number, number>;
  pontos: number | null;
}

export async function avaliacoesDoItem(itemId: string, criterios: Criterio[]): Promise<Avaliacao[]> {
  const linhas = await sql<
    {
      id: string;
      usuario_id: string | null;
      autor: string | null;
      data_visita: Date;
      comentario: string;
      notas: Record<string, number> | null;
    }[]
  >`
    SELECT a.id, a.usuario_id, u.nome AS autor, a.data_visita, a.comentario,
           (SELECT json_object_agg(n.criterio_id, n.nota) FROM avaliacao_notas n WHERE n.avaliacao_id = a.id) AS notas
    FROM avaliacoes a
    LEFT JOIN usuarios u ON u.id = a.usuario_id
    WHERE a.item_id = ${itemId}
    ORDER BY a.data_visita DESC, a.criada_em DESC
  `;
  return linhas.map((l) => {
    const notas = Object.fromEntries(Object.entries(l.notas ?? {}).map(([k, v]) => [Number(k), v]));
    return {
      id: l.id,
      usuarioId: l.usuario_id,
      autor: l.autor,
      dataVisita: l.data_visita,
      comentario: l.comentario,
      notas,
      pontos: pontuar(notas, criterios),
    };
  });
}

/** Converte um nome em slug de URL: "Jogos de tabuleiro" → "jogos-de-tabuleiro". */
export function criarSlug(nome: string): string {
  return nome
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40)
    .replace(/-+$/g, "");
}

export const ID_VALIDO = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export interface UltimaVisita {
  id: string;
  itemId: string;
  itemNome: string;
  autor: string | null;
  dataVisita: Date;
  comentario: string;
  pontos: number | null;
}

/** Últimas avaliações de um ranking, para o feed da página. */
export async function ultimasVisitas(ranking: Ranking, limite = 6): Promise<UltimaVisita[]> {
  const linhas = await sql<
    {
      id: string;
      item_id: string;
      item_nome: string;
      autor: string | null;
      data_visita: Date;
      comentario: string;
      notas: Record<string, number> | null;
    }[]
  >`
    SELECT a.id, i.id AS item_id, i.nome AS item_nome, u.nome AS autor, a.data_visita, a.comentario,
           (SELECT json_object_agg(n.criterio_id, n.nota) FROM avaliacao_notas n WHERE n.avaliacao_id = a.id) AS notas
    FROM avaliacoes a
    JOIN itens i ON i.id = a.item_id AND i.ativo
    LEFT JOIN usuarios u ON u.id = a.usuario_id
    WHERE i.ranking_id = ${ranking.id}
    ORDER BY a.criada_em DESC
    LIMIT ${limite}
  `;
  return linhas.map((l) => {
    const notas = Object.fromEntries(Object.entries(l.notas ?? {}).map(([k, v]) => [Number(k), v]));
    return {
      id: l.id,
      itemId: l.item_id,
      itemNome: l.item_nome,
      autor: l.autor,
      dataVisita: l.data_visita,
      comentario: l.comentario,
      pontos: pontuar(notas, ranking.criterios),
    };
  });
}

/** Primeiro nome, para não expor nomes completos; visitantes sem login não veem autor. */
export function primeiroNome(nome: string | null, mostrar: boolean): string {
  if (!mostrar) return "Alguém do time";
  if (!nome) return "Conta removida";
  return nome.split(" ")[0];
}
