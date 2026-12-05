"use server";

import { atualizarPaginas } from "@/lib/atualizar";
import { sql } from "@/lib/db";
import { exigirPermissao } from "@/lib/permissoes";
import { ErroFeed, lerFeed } from "@/lib/feeds";
import { coletarAgora, coletarFonte } from "@/lib/noticias";
import { criarSlug } from "@/lib/rankings";

export interface EstadoNoticias {
  erro?: string;
  ok?: string;
}

function texto(dados: FormData, campo: string, max = 200) {
  return String(dados.get(campo) ?? "").trim().slice(0, max);
}

function inteiro(dados: FormData, campo: string) {
  const n = Number(dados.get(campo));
  return Number.isInteger(n) && n > 0 ? n : 0;
}

function ehViolacaoUnica(e: unknown) {
  return typeof e === "object" && e !== null && "code" in e && (e as { code: string }).code === "23505";
}

async function temaExiste(id: number) {
  const [t] = await sql`SELECT 1 FROM temas_noticia WHERE id = ${id}`;
  return !!t;
}

/* ---------- Leitura ---------- */

export async function atualizarNoticias(): Promise<EstadoNoticias> {
  await exigirPermissao("noticias", "ver");
  const rodou = await coletarAgora();
  atualizarPaginas();
  return rodou ? { ok: "Notícias atualizadas." } : { ok: "Já estão atualizadas: a última busca foi há menos de um minuto." };
}

/* ---------- Fontes (configurar) ---------- */

export async function adicionarFonte(_: EstadoNoticias, dados: FormData): Promise<EstadoNoticias> {
  await exigirPermissao("noticias", "configurar");
  let url = texto(dados, "url", 500);
  const temaId = inteiro(dados, "temaId");
  if (!url) return { erro: "Cole o endereço do feed (RSS ou Atom)." };
  if (!/^https?:\/\//i.test(url)) url = `https://${url}`;
  if (!(await temaExiste(temaId))) return { erro: "Escolha o tema." };

  const [repetida] = await sql<{ nome: string }[]>`SELECT nome FROM fontes_noticia WHERE lower(url) = lower(${url})`;
  if (repetida) return { erro: `Esse feed já está cadastrado como “${repetida.nome}”.` };

  let feed;
  try {
    feed = await lerFeed(url);
  } catch (e) {
    if (e instanceof ErroFeed) return { erro: `Não deu para usar esse endereço: ${e.message}` };
    throw e;
  }
  if (feed.itens.length === 0) return { erro: "O feed foi lido, mas está sem notícias." };

  const nome = texto(dados, "nome", 60) || feed.titulo.slice(0, 60) || new URL(url).hostname;
  let id: number;
  try {
    [{ id }] = await sql<{ id: number }[]>`
      INSERT INTO fontes_noticia (tema_id, nome, url, site, idioma)
      VALUES (${temaId}, ${nome}, ${url}, ${feed.site}, ${feed.idioma}) RETURNING id
    `;
  } catch (e) {
    if (ehViolacaoUnica(e)) return { erro: "Esse feed já está cadastrado." };
    throw e;
  }
  const novas = await coletarFonte({ id, url }).catch(() => 0);
  atualizarPaginas();
  return { ok: `“${nome}” adicionada com ${novas} ${novas === 1 ? "notícia" : "notícias"}.` };
}

export async function salvarFonte(_: EstadoNoticias, dados: FormData): Promise<EstadoNoticias> {
  await exigirPermissao("noticias", "configurar");
  const id = inteiro(dados, "fonteId");
  const temaId = inteiro(dados, "temaId");
  const nome = texto(dados, "nome", 60);
  if (nome.length < 2) return { erro: "Dê um nome à fonte." };
  if (!(await temaExiste(temaId))) return { erro: "Escolha o tema." };
  const r = await sql`
    UPDATE fontes_noticia SET nome = ${nome}, tema_id = ${temaId}, ativa = ${dados.get("ativa") === "on"}
    WHERE id = ${id}
  `;
  if (r.count === 0) return { erro: "Esta fonte não existe mais." };
  atualizarPaginas();
  return { ok: "Salvo." };
}

export async function removerFonte(_: EstadoNoticias, dados: FormData): Promise<EstadoNoticias> {
  await exigirPermissao("noticias", "configurar");
  await sql`DELETE FROM fontes_noticia WHERE id = ${inteiro(dados, "fonteId")}`;
  atualizarPaginas();
  return { ok: "Fonte removida." };
}

/* ---------- Temas (configurar) ---------- */

export async function criarTema(_: EstadoNoticias, dados: FormData): Promise<EstadoNoticias> {
  await exigirPermissao("noticias", "configurar");
  const nome = texto(dados, "nome", 30);
  const slug = criarSlug(nome);
  if (nome.length < 2 || !slug) return { erro: "Dê um nome ao tema." };
  try {
    await sql`
      INSERT INTO temas_noticia (slug, nome, ordem)
      VALUES (${slug}, ${nome}, (SELECT coalesce(max(ordem), 0) + 1 FROM temas_noticia))
    `;
  } catch (e) {
    if (ehViolacaoUnica(e)) return { erro: `Já existe o tema “${nome}”.` };
    throw e;
  }
  atualizarPaginas();
  return { ok: `Tema “${nome}” criado. Agora adicione fontes a ele.` };
}

export async function salvarTema(_: EstadoNoticias, dados: FormData): Promise<EstadoNoticias> {
  await exigirPermissao("noticias", "configurar");
  const nome = texto(dados, "nome", 30);
  if (nome.length < 2) return { erro: "Dê um nome ao tema." };
  try {
    const r = await sql`UPDATE temas_noticia SET nome = ${nome} WHERE id = ${inteiro(dados, "temaId")}`;
    if (r.count === 0) return { erro: "Este tema não existe mais." };
  } catch (e) {
    if (ehViolacaoUnica(e)) return { erro: `Já existe o tema “${nome}”.` };
    throw e;
  }
  atualizarPaginas();
  return { ok: "Salvo." };
}

export async function removerTema(_: EstadoNoticias, dados: FormData): Promise<EstadoNoticias> {
  await exigirPermissao("noticias", "configurar");
  const id = inteiro(dados, "temaId");
  const [{ fontes }] = await sql<{ fontes: number }[]>`SELECT count(*)::int AS fontes FROM fontes_noticia WHERE tema_id = ${id}`;
  if (fontes > 0) return { erro: "Mova ou remova as fontes deste tema antes." };
  await sql`DELETE FROM temas_noticia WHERE id = ${id}`;
  atualizarPaginas();
  return { ok: "Tema removido." };
}
