"use server";

import { atualizarPaginas } from "@/lib/atualizar";
import { redirect } from "next/navigation";
import { sql } from "@/lib/db";
import type { Usuario } from "@/lib/auth";
import { exigirPermissao, permissoesDoPerfil } from "@/lib/permissoes";
import { CORES, isoValido, type Cor } from "@/lib/datas";
import { ID_VALIDO } from "@/lib/rankings";

export interface EstadoCalendario {
  erro?: string;
  ok?: string;
}

function texto(dados: FormData, campo: string, max = 200) {
  return String(dados.get(campo) ?? "").trim().slice(0, max);
}

function ehViolacaoUnica(e: unknown) {
  return typeof e === "object" && e !== null && "code" in e && (e as { code: string }).code === "23505";
}

/** Quem criou ou a pessoa da marcação podem mexer nela; quem tem "editar" mexe em qualquer uma. */
async function podeAlterar(usuario: Usuario, marcacaoId: string) {
  const [m] = await sql<{ criado_por: string | null; pessoa_id: string | null; inicio: string }[]>`
    SELECT criado_por, pessoa_id, to_char(inicio, 'YYYY-MM') AS inicio FROM marcacoes WHERE id = ${marcacaoId}
  `;
  if (!m) return { existe: false as const };
  const permissoes = await permissoesDoPerfil(usuario.perfilId, usuario.administrador);
  const dono = (m.criado_por === usuario.id || m.pessoa_id === usuario.id) && permissoes.calendario.criar;
  return { existe: true as const, pode: dono || permissoes.calendario.editar, mes: m.inicio };
}

interface DadosMarcacao {
  tipoId: number;
  titulo: string;
  descricao: string;
  inicio: string;
  fim: string;
  pessoaId: string | null;
}

async function lerMarcacao(dados: FormData, usuario: Usuario): Promise<DadosMarcacao | { falha: EstadoCalendario }> {
  const tipoId = Number(dados.get("tipoId"));
  const [tipo] = await sql<{ nome: string; por_pessoa: boolean }[]>`
    SELECT nome, por_pessoa FROM tipos_marcacao WHERE id = ${Number.isInteger(tipoId) ? tipoId : 0}
  `;
  if (!tipo) return { falha: { erro: "Escolha o tipo da marcação." } };

  const inicio = texto(dados, "inicio", 10);
  const fim = texto(dados, "fim", 10) || inicio;
  if (!isoValido(inicio)) return { falha: { erro: "Informe a data de início." } };
  if (!isoValido(fim)) return { falha: { erro: "Confira a data de fim." } };
  if (fim < inicio) return { falha: { erro: "O fim não pode ser antes do início." } };
  if (inicio < "2000-01-01" || fim > "2100-12-31") return { falha: { erro: "Confira as datas." } };

  let pessoaId: string | null = null;
  let pessoaNome = "";
  if (tipo.por_pessoa) {
    pessoaId = texto(dados, "pessoaId", 40) || usuario.id;
    if (!ID_VALIDO.test(pessoaId)) return { falha: { erro: "Escolha a pessoa." } };
    const [p] = await sql<{ nome: string }[]>`SELECT nome FROM usuarios WHERE id = ${pessoaId} AND ativo`;
    if (!p) return { falha: { erro: "Escolha uma pessoa do time." } };
    pessoaNome = p.nome.split(" ")[0];
  }

  let titulo = texto(dados, "titulo", 80);
  if (!titulo) {
    if (!tipo.por_pessoa) return { falha: { erro: "Dê um título à marcação." } };
    titulo = `${tipo.nome} de ${pessoaNome}`;
  }
  return { tipoId, titulo, descricao: texto(dados, "descricao", 400), inicio, fim, pessoaId };
}

export async function criarMarcacao(_: EstadoCalendario, dados: FormData): Promise<EstadoCalendario> {
  const usuario = await exigirPermissao("calendario", "criar");
  const m = await lerMarcacao(dados, usuario);
  if ("falha" in m) return m.falha;
  const d = m;
  await sql`
    INSERT INTO marcacoes (tipo_id, titulo, descricao, inicio, fim, pessoa_id, criado_por)
    VALUES (${d.tipoId}, ${d.titulo}, ${d.descricao}, ${d.inicio}, ${d.fim}, ${d.pessoaId}, ${usuario.id})
  `;
  atualizarPaginas();
  redirect(`/calendario?mes=${d.inicio.slice(0, 7)}&salvo=1`);
}

export async function editarMarcacao(_: EstadoCalendario, dados: FormData): Promise<EstadoCalendario> {
  const usuario = await exigirPermissao("calendario", "ver");
  const id = texto(dados, "marcacaoId", 40);
  if (!ID_VALIDO.test(id)) return { erro: "Marcação inválida." };
  const acesso = await podeAlterar(usuario, id);
  if (!acesso.existe) redirect("/calendario");
  if (!acesso.pode) return { erro: "Só quem criou a marcação, a pessoa dela ou quem pode editar o calendário muda isso." };

  const m = await lerMarcacao(dados, usuario);
  if ("falha" in m) return m.falha;
  const d = m;
  await sql`
    UPDATE marcacoes SET tipo_id = ${d.tipoId}, titulo = ${d.titulo}, descricao = ${d.descricao},
           inicio = ${d.inicio}, fim = ${d.fim}, pessoa_id = ${d.pessoaId}
    WHERE id = ${id}
  `;
  atualizarPaginas();
  redirect(`/calendario?mes=${d.inicio.slice(0, 7)}&salvo=1`);
}

export async function excluirMarcacao(_: EstadoCalendario, dados: FormData): Promise<EstadoCalendario> {
  const usuario = await exigirPermissao("calendario", "ver");
  const id = texto(dados, "marcacaoId", 40);
  if (!ID_VALIDO.test(id)) return { erro: "Marcação inválida." };
  const acesso = await podeAlterar(usuario, id);
  if (!acesso.existe) redirect("/calendario");
  if (!acesso.pode) return { erro: "Você não pode remover esta marcação." };
  await sql`DELETE FROM marcacoes WHERE id = ${id}`;
  atualizarPaginas();
  redirect(`/calendario?mes=${acesso.mes}&removido=1`);
}

/* ---------- Tipos (configurar) ---------- */

function lerTipo(dados: FormData): { nome: string; cor: Cor; porPessoa: boolean } | { falha: EstadoCalendario } {
  const nome = texto(dados, "nome", 40);
  const cor = texto(dados, "cor", 10) as Cor;
  if (nome.length < 2) return { falha: { erro: "Dê um nome ao tipo." } };
  if (!CORES.includes(cor)) return { falha: { erro: "Escolha uma cor." } };
  return { nome, cor, porPessoa: dados.get("porPessoa") === "on" };
}

export async function criarTipo(_: EstadoCalendario, dados: FormData): Promise<EstadoCalendario> {
  await exigirPermissao("calendario", "configurar");
  const t = lerTipo(dados);
  if ("falha" in t) return t.falha;
  try {
    await sql`
      INSERT INTO tipos_marcacao (nome, cor, por_pessoa, ordem)
      VALUES (${t.nome}, ${t.cor}, ${t.porPessoa}, (SELECT coalesce(max(ordem), 0) + 1 FROM tipos_marcacao))
    `;
  } catch (e) {
    if (ehViolacaoUnica(e)) return { erro: `Já existe o tipo “${t.nome}”.` };
    throw e;
  }
  atualizarPaginas();
  return { ok: `Tipo “${t.nome}” criado.` };
}

export async function salvarTipo(_: EstadoCalendario, dados: FormData): Promise<EstadoCalendario> {
  await exigirPermissao("calendario", "configurar");
  const id = Number(dados.get("tipoId"));
  const t = lerTipo(dados);
  if ("falha" in t) return t.falha;
  try {
    const r = await sql`
      UPDATE tipos_marcacao SET nome = ${t.nome}, cor = ${t.cor}, por_pessoa = ${t.porPessoa} WHERE id = ${id}
    `;
    if (r.count === 0) return { erro: "Este tipo não existe mais." };
  } catch (e) {
    if (ehViolacaoUnica(e)) return { erro: `Já existe o tipo “${t.nome}”.` };
    throw e;
  }
  atualizarPaginas();
  return { ok: "Salvo." };
}

export async function excluirTipo(_: EstadoCalendario, dados: FormData): Promise<EstadoCalendario> {
  await exigirPermissao("calendario", "configurar");
  const id = Number(dados.get("tipoId"));
  const [{ uso }] = await sql<{ uso: number }[]>`SELECT count(*)::int AS uso FROM marcacoes WHERE tipo_id = ${id}`;
  if (uso > 0) return { erro: `${uso === 1 ? "Uma marcação usa" : `${uso} marcações usam`} este tipo. Mude ou remova antes.` };
  await sql`DELETE FROM tipos_marcacao WHERE id = ${id}`;
  atualizarPaginas();
  return { ok: "Tipo removido." };
}
