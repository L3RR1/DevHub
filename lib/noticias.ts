import "server-only";
import { sql } from "./db";
import { ErroFeed, lerFeed } from "./feeds";

/* ---------- Leitura ---------- */

export interface Tema {
  id: number;
  slug: string;
  nome: string;
  fontes: number;
}

export async function listarTemas(): Promise<Tema[]> {
  return sql<Tema[]>`
    SELECT t.id, t.slug, t.nome, (SELECT count(*)::int FROM fontes_noticia f WHERE f.tema_id = t.id) AS fontes
    FROM temas_noticia t ORDER BY t.ordem, t.id
  `;
}

export interface Fonte {
  id: number;
  temaId: number;
  nome: string;
  url: string;
  site: string | null;
  idioma: string | null;
  ativa: boolean;
  verificadaEm: Date | null;
  ultimoErro: string | null;
  falhas: number;
  noticias: number;
  ultimaNoticia: Date | null;
}

export async function listarFontes(): Promise<Fonte[]> {
  return sql<Fonte[]>`
    SELECT f.id, f.tema_id AS "temaId", f.nome, f.url, f.site, f.idioma, f.ativa,
           f.verificada_em AS "verificadaEm", f.ultimo_erro AS "ultimoErro", f.falhas,
           count(n.id)::int AS noticias, max(n.publicada_em) AS "ultimaNoticia"
    FROM fontes_noticia f LEFT JOIN noticias n ON n.fonte_id = f.id
    GROUP BY f.id ORDER BY lower(f.nome)
  `;
}

export interface Noticia {
  id: string;
  titulo: string;
  link: string;
  resumo: string;
  imagem: string | null;
  publicadaEm: Date;
  fonteId: number;
  fonte: string;
  idioma: string | null;
  temaId: number;
}

/**
 * Mantém a ordem por data, mas limita quantas notícias seguidas uma fonte pode ocupar,
 * para que uma fonte muito ativa não esconda as outras.
 */
function equilibrar(lista: Noticia[], limite: number): Noticia[] {
  const fontes = new Set(lista.map((n) => n.fonteId)).size || 1;
  const teto = Math.max(2, Math.ceil(limite / fontes));
  const contagem = new Map<number, number>();
  const escolhidas: Noticia[] = [];
  const sobras: Noticia[] = [];
  for (const n of lista) {
    const c = contagem.get(n.fonteId) ?? 0;
    if (c < teto) {
      contagem.set(n.fonteId, c + 1);
      escolhidas.push(n);
    } else sobras.push(n);
    if (escolhidas.length === limite) break;
  }
  for (const n of sobras) {
    if (escolhidas.length >= limite) break;
    escolhidas.push(n);
  }
  escolhidas.sort((a, b) => b.publicadaEm.getTime() - a.publicadaEm.getTime());
  return intercalar(escolhidas);
}

/** Evita três notícias seguidas da mesma fonte, puxando uma das próximas seis. */
function intercalar(lista: Noticia[]): Noticia[] {
  const fila = [...lista];
  const saida: Noticia[] = [];
  while (fila.length > 0) {
    const [a, b] = [saida.at(-1), saida.at(-2)];
    const repetiria = (n: Noticia) => !!a && !!b && a.fonteId === b.fonteId && n.fonteId === a.fonteId;
    let i = fila.slice(0, 6).findIndex((n) => !repetiria(n));
    if (i < 0) i = 0;
    saida.push(fila.splice(i, 1)[0]);
  }
  return saida;
}

export async function listarNoticias({
  temaId,
  fonteId,
  limite,
}: {
  temaId?: number;
  fonteId?: number;
  limite: number;
}): Promise<Noticia[]> {
  const linhas = await sql<Noticia[]>`
    SELECT n.id::text, n.titulo, n.link, n.resumo, n.imagem, n.publicada_em AS "publicadaEm",
           f.id AS "fonteId", f.nome AS fonte, f.idioma, f.tema_id AS "temaId"
    FROM noticias n JOIN fontes_noticia f ON f.id = n.fonte_id
    WHERE f.ativa
      AND n.publicada_em > now() - interval '14 days'
      ${temaId ? sql`AND f.tema_id = ${temaId}` : sql``}
      ${fonteId ? sql`AND f.id = ${fonteId}` : sql``}
    ORDER BY n.publicada_em DESC
    LIMIT ${fonteId ? limite : limite * 4}
  `;
  return fonteId ? linhas : equilibrar(linhas, limite);
}

export async function estadoColeta(): Promise<{ iniciadaEm: Date | null; concluidaEm: Date | null }> {
  const [e] = await sql<{ iniciadaEm: Date | null; concluidaEm: Date | null }[]>`
    SELECT iniciada_em AS "iniciadaEm", concluida_em AS "concluidaEm" FROM noticias_coleta
  `;
  return e ?? { iniciadaEm: null, concluidaEm: null };
}

/* ---------- Coleta ---------- */

const VALIDADE_MINUTOS = 15;
const CONCORRENCIA = 6;

/** Marca o início de uma coleta se nenhuma estiver rodando e a última tiver mais de `minutos`. */
async function reivindicar(minutos: number): Promise<boolean> {
  const linhas = await sql`
    UPDATE noticias_coleta SET iniciada_em = now()
    WHERE iniciada_em IS NULL
       OR (concluida_em >= iniciada_em AND concluida_em < now() - make_interval(mins => ${minutos}))
       OR (iniciada_em < now() - interval '5 minutes' AND (concluida_em IS NULL OR concluida_em < iniciada_em))
    RETURNING 1
  `;
  return linhas.length > 0;
}

/** Lê um feed e guarda as notícias. Devolve quantas eram novas. */
export async function coletarFonte(fonte: { id: number; url: string }): Promise<number> {
  try {
    const feed = await lerFeed(fonte.url);
    const limite = Date.now() - 30 * 86_400_000;
    const linhas = feed.itens
      .filter((i) => i.publicadaEm.getTime() > limite)
      .map((i) => ({
        fonte_id: fonte.id,
        guid: i.guid,
        titulo: i.titulo,
        link: i.link,
        resumo: i.resumo,
        imagem: i.imagem,
        publicada_em: i.publicadaEm,
      }));
    let novas = 0;
    if (linhas.length > 0) {
      const r = await sql<{ nova: boolean }[]>`
        INSERT INTO noticias ${sql(linhas, "fonte_id", "guid", "titulo", "link", "resumo", "imagem", "publicada_em")}
        ON CONFLICT (fonte_id, guid) DO UPDATE
          SET titulo = excluded.titulo, resumo = excluded.resumo, imagem = coalesce(excluded.imagem, noticias.imagem)
        RETURNING (xmax = 0) AS nova
      `;
      novas = r.filter((x) => x.nova).length;
    }
    await sql`
      UPDATE fontes_noticia
      SET verificada_em = now(), ultimo_erro = NULL, falhas = 0,
          site = coalesce(site, ${feed.site}), idioma = coalesce(idioma, ${feed.idioma})
      WHERE id = ${fonte.id}
    `;
    return novas;
  } catch (e) {
    const mensagem = e instanceof ErroFeed ? e.message : "Erro inesperado ao ler o feed.";
    if (!(e instanceof ErroFeed)) console.error(`[noticias] fonte ${fonte.id}:`, e);
    await sql`
      UPDATE fontes_noticia SET verificada_em = now(), ultimo_erro = ${mensagem}, falhas = least(falhas + 1, 999)
      WHERE id = ${fonte.id}
    `;
    throw e;
  }
}

async function coletarTudo() {
  try {
    const fontes = await sql<{ id: number; url: string }[]>`SELECT id, url FROM fontes_noticia WHERE ativa`;
    const fila = [...fontes];
    await Promise.all(
      Array.from({ length: CONCORRENCIA }, async () => {
        for (let f = fila.shift(); f; f = fila.shift()) await coletarFonte(f).catch(() => {});
      }),
    );
    // Guarda até 30 dias e no máximo 80 notícias por fonte.
    await sql`DELETE FROM noticias WHERE publicada_em < now() - interval '30 days'`;
    await sql`
      DELETE FROM noticias n USING (
        SELECT id, row_number() OVER (PARTITION BY fonte_id ORDER BY publicada_em DESC) AS pos FROM noticias
      ) x WHERE n.id = x.id AND x.pos > 80
    `;
  } finally {
    await sql`UPDATE noticias_coleta SET concluida_em = now()`;
  }
}

/** Atualiza os feeds se a última coleta tiver mais de 15 minutos. Seguro para chamar a cada visita. */
export async function coletarSeVencido(): Promise<boolean> {
  if (!(await reivindicar(VALIDADE_MINUTOS))) return false;
  await coletarTudo();
  return true;
}

/** Atualização pedida por alguém: no máximo uma por minuto. */
export async function coletarAgora(): Promise<boolean> {
  if (!(await reivindicar(1))) return false;
  await coletarTudo();
  return true;
}
