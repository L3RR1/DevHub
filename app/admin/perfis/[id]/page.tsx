import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { sql } from "@/lib/db";
import { exigirAdministrador } from "@/lib/auth";
import { permissoesDoPerfil } from "@/lib/permissoes";
import { Casca } from "@/components/Casca";
import { EditorPerfil, ExcluirPerfil } from "@/components/admin/FormulariosAdmin";
import estilos from "@/components/Interno.module.css";

export const metadata = { title: "Perfil de acesso · DEVHub" };

export default function PaginaPerfil({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Casca ativo="/admin/perfis">
      <main className={estilos.principal}>
        <Link href="/admin/perfis" className={estilos.voltar}>
          <ChevronLeft size={16} aria-hidden="true" />
          Perfis de acesso
        </Link>
        <Suspense fallback={<p className={estilos.descricao}>Carregando perfil…</p>}>
          <Conteudo params={params} />
        </Suspense>
      </main>
    </Casca>
  );
}

async function Conteudo({ params }: { params: Promise<{ id: string }> }) {
  await exigirAdministrador();
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();

  const [perfil] = await sql<
    { id: number; nome: string; descricao: string; administrador: boolean; sistema: boolean; usuarios: number }[]
  >`
    SELECT p.id, p.nome, p.descricao, p.administrador, p.sistema,
           (SELECT count(*)::int FROM usuarios u WHERE u.perfil_id = p.id) AS usuarios
    FROM perfis p WHERE p.id = ${id}
  `;
  if (!perfil) notFound();
  const permissoes = await permissoesDoPerfil(perfil.id, false);

  return (
    <>
      <header className={estilos.topo}>
        <div>
          <h1 className={estilos.titulo}>{perfil.nome}</h1>
          <p className={estilos.descricao}>
            {perfil.usuarios === 0
              ? "Ninguém usa este perfil ainda."
              : perfil.usuarios === 1
                ? "1 pessoa usa este perfil."
                : `${perfil.usuarios} pessoas usam este perfil.`}{" "}
            As mudanças valem no próximo carregamento de página de cada pessoa.
          </p>
        </div>
      </header>

      <EditorPerfil key={perfil.id} perfil={perfil} permissoes={permissoes} />

      {!perfil.sistema && (
        <section className={estilos.secao} aria-labelledby="t-excluir">
          <h2 id="t-excluir">Excluir perfil</h2>
          <ExcluirPerfil perfilId={perfil.id} usuarios={perfil.usuarios} />
        </section>
      )}
    </>
  );
}
