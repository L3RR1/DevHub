import { Suspense } from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { sql } from "@/lib/db";
import { exigirAdministrador } from "@/lib/auth";
import { paginasPublicas, permissoesDoPerfil } from "@/lib/permissoes";
import { PAGINAS } from "@/lib/paginas";
import { Casca } from "@/components/Casca";
import { NovoPerfil, PaginasPublicas } from "@/components/admin/FormulariosAdmin";
import { Emblema } from "@/components/Emblema";
import estilos from "@/components/Interno.module.css";

export const metadata = { title: "Perfis de acesso · DEVHub" };

export default function PaginaPerfis() {
  return (
    <Casca ativo="/admin/perfis">
      <main className={estilos.principal}>
        <header className={estilos.topo}>
          <div className={estilos.comEmblema}>
            <Emblema nome="perfis" />
            <h1 className={estilos.titulo}>Perfis de acesso</h1>
            <p className={estilos.descricao}>
              Cada pessoa tem um perfil, e o perfil define o que ela pode ver, criar, editar e configurar em cada
              página.
            </p>
          </div>
        </header>
        <Suspense fallback={<p className={estilos.descricao}>Carregando perfis…</p>}>
          <Conteudo />
        </Suspense>
      </main>
    </Casca>
  );
}

async function Conteudo() {
  await exigirAdministrador();
  const [perfis, publicas] = await Promise.all([
    sql<{ id: number; nome: string; descricao: string; administrador: boolean; usuarios: number }[]>`
      SELECT p.id, p.nome, p.descricao, p.administrador,
             (SELECT count(*)::int FROM usuarios u WHERE u.perfil_id = p.id AND u.ativo) AS usuarios
      FROM perfis p ORDER BY p.administrador DESC, p.nome
    `,
    paginasPublicas(),
  ]);

  const resumos = await Promise.all(
    perfis.map(async (p) => {
      if (p.administrador) return "Acesso total";
      const perms = await permissoesDoPerfil(p.id, false);
      const vistas = PAGINAS.filter((pg) => perms[pg.chave].ver).map((pg) => pg.nome);
      return vistas.length ? `Vê ${vistas.join(", ")}` : "Não vê nenhuma página";
    }),
  );

  return (
    <>
      <div className={estilos.painel}>
        <ul className={estilos.listaPerfis}>
          {perfis.map((p, i) => (
            <li key={p.id}>
              <Link href={`/admin/perfis/${p.id}`} className={estilos.linkPerfil}>
                <span>
                  <strong>{p.nome}</strong>
                  <span className={estilos.secundario}>{p.descricao || "Sem descrição"}</span>
                </span>
                <span className={estilos.resumo}>{resumos[i]}</span>
                <span className={estilos.resumo}>
                  {p.usuarios === 0 ? "Ninguém" : p.usuarios === 1 ? "1 pessoa" : `${p.usuarios} pessoas`}
                </span>
                <ChevronRight size={18} className={estilos.seta} aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      </div>

      <div style={{ marginTop: "var(--e-4)" }}>
        <NovoPerfil />
      </div>

      <section className={estilos.secao} aria-labelledby="t-publicas">
        <h2 id="t-publicas">Páginas públicas</h2>
        <p>
          Uma página pública abre sem login, só para leitura. Criar, editar e configurar continuam exigindo uma conta
          com permissão.
        </p>
        <PaginasPublicas publicas={[...publicas]} />
      </section>
    </>
  );
}
