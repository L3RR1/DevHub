import "server-only";
import { redirect } from "next/navigation";
import { sql } from "./db";
import { exigirUsuario, usuarioOpcional, type Usuario } from "./auth";
import { ACOES, PAGINAS, type Acao, type ChavePagina, type Permissoes } from "./paginas";

function vazias(valor: boolean): Permissoes {
  return Object.fromEntries(
    PAGINAS.map((p) => [p.chave, Object.fromEntries(ACOES.map((a) => [a, valor && a in p.acoes]))]),
  ) as Permissoes;
}

export async function permissoesDoPerfil(perfilId: number, administrador: boolean): Promise<Permissoes> {
  if (administrador) return vazias(true);
  const resultado = vazias(false);
  const linhas = await sql<({ pagina: string } & Record<Acao, boolean>)[]>`
    SELECT pagina, ver, criar, editar, configurar FROM permissoes WHERE perfil_id = ${perfilId}
  `;
  for (const linha of linhas) {
    const pagina = PAGINAS.find((p) => p.chave === linha.pagina);
    if (!pagina) continue;
    for (const acao of ACOES) {
      resultado[pagina.chave][acao] = linha[acao] && acao in pagina.acoes;
    }
  }
  return resultado;
}

export async function paginasPublicas(): Promise<Set<ChavePagina>> {
  const linhas = await sql<{ pagina: ChavePagina }[]>`SELECT pagina FROM paginas_publicas`;
  return new Set(linhas.map((l) => l.pagina));
}

export interface Acesso {
  usuario: Usuario | null;
  permissoes: Permissoes;
}

/** Permissões de quem está navegando: usuário logado ou visitante (só páginas públicas, só leitura). */
export async function acessoAtual(): Promise<Acesso> {
  const usuario = await usuarioOpcional();
  if (usuario) {
    return { usuario, permissoes: await permissoesDoPerfil(usuario.perfilId, usuario.administrador) };
  }
  const publicas = await paginasPublicas();
  const permissoes = vazias(false);
  for (const chave of publicas) {
    if (permissoes[chave]) permissoes[chave].ver = true;
  }
  return { usuario: null, permissoes };
}

/**
 * Libera a visualização de uma página: visitantes entram se ela for pública;
 * usuários logados precisam da permissão "ver" no perfil.
 */
export async function exigirVisualizacao(pagina: ChavePagina): Promise<Acesso> {
  const acesso = await acessoAtual();
  if (acesso.permissoes[pagina].ver) return acesso;
  if (!acesso.usuario) {
    await exigirUsuario(); // redireciona para o login ou para a etapa que falta
  }
  redirect("/sem-acesso");
}

/** Para Server Actions: exige login completo e a permissão pedida. */
export async function exigirPermissao(pagina: ChavePagina, acao: Acao): Promise<Usuario> {
  const usuario = await exigirUsuario();
  const permissoes = await permissoesDoPerfil(usuario.perfilId, usuario.administrador);
  if (!permissoes[pagina][acao]) redirect("/sem-acesso");
  return usuario;
}
