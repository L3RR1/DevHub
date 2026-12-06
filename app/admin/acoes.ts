"use server";

import { atualizarPaginas } from "@/lib/atualizar";
import { redirect } from "next/navigation";
import { randomInt } from "node:crypto";
import { sql } from "@/lib/db";
import { exigirAdministrador, hashSenha } from "@/lib/auth";
import { ACOES, PAGINAS, type ChavePagina } from "@/lib/paginas";
import { liberarUsuario } from "@/lib/limites";

export interface EstadoAdmin {
  erro?: string;
  ok?: string;
  /** Senha temporária gerada, mostrada uma única vez. */
  senha?: string;
}

const EMAIL_VALIDO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function texto(dados: FormData, campo: string) {
  return String(dados.get(campo) ?? "").trim();
}

function numero(dados: FormData, campo: string) {
  const n = Number(dados.get(campo));
  return Number.isInteger(n) && n > 0 ? n : null;
}

/** Senha temporária legível: 4 grupos de 4, sem caracteres ambíguos (0/O, 1/l/I). */
function gerarSenhaTemporaria() {
  const alfabeto = "abcdefghjkmnpqrstuvwxyz23456789";
  const grupos = Array.from({ length: 4 }, () =>
    Array.from({ length: 4 }, () => alfabeto[randomInt(alfabeto.length)]).join(""),
  );
  return grupos.join("-");
}

function ehViolacaoUnica(e: unknown) {
  return typeof e === "object" && e !== null && "code" in e && (e as { code: string }).code === "23505";
}

/* ---------- Perfis ---------- */

export async function criarPerfil(_: EstadoAdmin, dados: FormData): Promise<EstadoAdmin> {
  await exigirAdministrador();
  const nome = texto(dados, "nome");
  if (nome.length < 2 || nome.length > 40) return { erro: "O nome do perfil precisa ter entre 2 e 40 caracteres." };

  let id: number;
  try {
    [{ id }] = await sql<{ id: number }[]>`
      INSERT INTO perfis (nome, descricao) VALUES (${nome}, '') RETURNING id
    `;
  } catch (e) {
    if (ehViolacaoUnica(e)) return { erro: `Já existe um perfil chamado “${nome}”.` };
    throw e;
  }
  atualizarPaginas();
  redirect(`/admin/perfis/${id}`);
}

export async function salvarPerfil(_: EstadoAdmin, dados: FormData): Promise<EstadoAdmin> {
  await exigirAdministrador();
  const id = numero(dados, "perfilId");
  if (!id) return { erro: "Perfil inválido." };

  const [perfil] = await sql<{ administrador: boolean; sistema: boolean }[]>`
    SELECT administrador, sistema FROM perfis WHERE id = ${id}
  `;
  if (!perfil) return { erro: "Este perfil não existe mais." };

  const nome = texto(dados, "nome");
  const descricao = texto(dados, "descricao").slice(0, 200);
  if (!perfil.sistema && (nome.length < 2 || nome.length > 40)) {
    return { erro: "O nome do perfil precisa ter entre 2 e 40 caracteres." };
  }

  try {
    await sql.begin(async (tx) => {
      if (perfil.sistema) {
        await tx`UPDATE perfis SET descricao = ${descricao} WHERE id = ${id}`;
      } else {
        await tx`UPDATE perfis SET nome = ${nome}, descricao = ${descricao} WHERE id = ${id}`;
      }
      if (perfil.administrador) return; // acesso total, sem matriz

      for (const pagina of PAGINAS) {
        const marcado = Object.fromEntries(
          ACOES.map((a) => [a, a in pagina.acoes && dados.get(`${pagina.chave}:${a}`) === "on"]),
        ) as Record<(typeof ACOES)[number], boolean>;
        // Quem cria, edita ou configura também precisa ver a página.
        if (marcado.criar || marcado.editar || marcado.configurar) marcado.ver = true;
        await tx`
          INSERT INTO permissoes (perfil_id, pagina, ver, criar, editar, configurar)
          VALUES (${id}, ${pagina.chave}, ${marcado.ver}, ${marcado.criar}, ${marcado.editar}, ${marcado.configurar})
          ON CONFLICT (perfil_id, pagina) DO UPDATE SET
            ver = EXCLUDED.ver, criar = EXCLUDED.criar, editar = EXCLUDED.editar, configurar = EXCLUDED.configurar
        `;
      }
    });
  } catch (e) {
    if (ehViolacaoUnica(e)) return { erro: `Já existe um perfil chamado “${nome}”.` };
    throw e;
  }

  atualizarPaginas();
  return { ok: "Perfil salvo." };
}

export async function excluirPerfil(_: EstadoAdmin, dados: FormData): Promise<EstadoAdmin> {
  await exigirAdministrador();
  const id = numero(dados, "perfilId");
  if (!id) return { erro: "Perfil inválido." };

  const [perfil] = await sql<{ sistema: boolean; usuarios: number }[]>`
    SELECT p.sistema, (SELECT count(*)::int FROM usuarios u WHERE u.perfil_id = p.id) AS usuarios
    FROM perfis p WHERE p.id = ${id}
  `;
  if (!perfil) redirect("/admin/perfis");
  if (perfil.sistema) return { erro: "Este perfil faz parte do sistema e não pode ser excluído." };
  if (perfil.usuarios > 0) {
    return { erro: `Mova ${perfil.usuarios === 1 ? "a pessoa" : `as ${perfil.usuarios} pessoas`} deste perfil para outro antes de excluí-lo.` };
  }
  await sql`DELETE FROM perfis WHERE id = ${id}`;
  atualizarPaginas();
  redirect("/admin/perfis");
}

export async function salvarPaginasPublicas(_: EstadoAdmin, dados: FormData): Promise<EstadoAdmin> {
  await exigirAdministrador();
  const publicas = PAGINAS.filter((p) => dados.get(`publica:${p.chave}`) === "on").map((p) => p.chave);
  await sql.begin(async (tx) => {
    if (publicas.length === 0) {
      await tx`DELETE FROM paginas_publicas`;
    } else {
      await tx`DELETE FROM paginas_publicas WHERE pagina <> ALL(${publicas})`;
    }
    for (const chave of publicas) {
      await tx`INSERT INTO paginas_publicas (pagina) VALUES (${chave satisfies ChavePagina}) ON CONFLICT DO NOTHING`;
    }
  });
  atualizarPaginas();
  return { ok: publicas.length ? "Páginas públicas atualizadas." : "Nenhuma página está pública agora." };
}

/* ---------- Usuários ---------- */

export async function criarUsuario(_: EstadoAdmin, dados: FormData): Promise<EstadoAdmin> {
  await exigirAdministrador();
  const nome = texto(dados, "nome");
  const email = texto(dados, "email").toLowerCase();
  const perfilId = numero(dados, "perfilId");

  if (nome.length < 2) return { erro: "Informe o nome da pessoa." };
  if (!EMAIL_VALIDO.test(email)) return { erro: "Informe um e-mail válido." };
  if (!perfilId) return { erro: "Escolha um perfil." };

  const senha = gerarSenhaTemporaria();
  try {
    await sql`
      INSERT INTO usuarios (nome, email, senha_hash, perfil_id, senha_temporaria)
      VALUES (${nome}, ${email}, ${await hashSenha(senha)}, ${perfilId}, true)
    `;
  } catch (e) {
    if (ehViolacaoUnica(e)) return { erro: "Já existe uma conta com este e-mail." };
    throw e;
  }
  atualizarPaginas();
  return { ok: `Conta de ${nome} criada.`, senha };
}

/** Garante que o alvo existe e não é a própria pessoa (evita o admin se trancar para fora). */
async function alvoValido(dados: FormData): Promise<{ id: string; nome: string; email: string } | { falha: EstadoAdmin }> {
  const admin = await exigirAdministrador();
  const id = texto(dados, "usuarioId");
  if (id === admin.id) return { falha: { erro: "Você não pode alterar a sua própria conta por aqui." } };
  const [u] = await sql<{ id: string; nome: string; email: string }[]>`SELECT id, nome, email FROM usuarios WHERE id = ${id}::uuid`.catch(
    () => [],
  );
  return u ?? { falha: { erro: "Esta conta não existe mais." } };
}

export async function alterarPerfilUsuario(_: EstadoAdmin, dados: FormData): Promise<EstadoAdmin> {
  const alvo = await alvoValido(dados);
  if ("falha" in alvo) return alvo.falha;
  const perfilId = numero(dados, "perfilId");
  if (!perfilId) return { erro: "Escolha um perfil." };
  await sql`UPDATE usuarios SET perfil_id = ${perfilId}, atualizado_em = now() WHERE id = ${alvo.id}`;
  atualizarPaginas();
  return { ok: "Perfil alterado." };
}

export async function alternarAtivo(_: EstadoAdmin, dados: FormData): Promise<EstadoAdmin> {
  const alvo = await alvoValido(dados);
  if ("falha" in alvo) return alvo.falha;
  const [{ ativo }] = await sql<{ ativo: boolean }[]>`
    UPDATE usuarios SET ativo = NOT ativo, atualizado_em = now() WHERE id = ${alvo.id} RETURNING ativo
  `;
  if (!ativo) await sql`DELETE FROM sessoes WHERE usuario_id = ${alvo.id}`;
  atualizarPaginas();
  return { ok: ativo ? `${alvo.nome} pode entrar de novo.` : `${alvo.nome} foi desativado e saiu de todas as sessões.` };
}

export async function redefinirAcesso(_: EstadoAdmin, dados: FormData): Promise<EstadoAdmin> {
  const alvo = await alvoValido(dados);
  if ("falha" in alvo) return alvo.falha;
  const senha = gerarSenhaTemporaria();
  await sql.begin(async (tx) => {
    await tx`
      UPDATE usuarios SET senha_hash = ${await hashSenha(senha)}, senha_temporaria = true,
             totp_segredo = NULL, totp_segredo_pendente = NULL, totp_ativo = false, totp_ultimo_passo = NULL,
             atualizado_em = now()
      WHERE id = ${alvo.id}
    `;
    await tx`DELETE FROM codigos_recuperacao WHERE usuario_id = ${alvo.id}`;
    await tx`DELETE FROM sessoes WHERE usuario_id = ${alvo.id}`;
  });
  await liberarUsuario(alvo.id, alvo.email);
  atualizarPaginas();
  return { ok: `Acesso de ${alvo.nome} redefinido. No próximo login, a pessoa troca a senha e configura o app autenticador de novo.`, senha };
}
