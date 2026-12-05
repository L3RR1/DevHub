import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { sql } from "@/lib/db";
import { exigirPermissao } from "@/lib/permissoes";
import { rankingPorSlug } from "@/lib/rankings";
import { Casca } from "@/components/Casca";
import { CadastrarItem } from "@/components/rankings/Formularios";
import base from "@/components/Interno.module.css";

type Params = Promise<{ slug: string }>;

export const metadata = { title: "Cadastrar · Rankings · DEVHub" };

export default function PaginaNovoItem({ params }: { params: Params }) {
  return (
    <Casca ativo="/rankings">
      <main className={base.principal}>
        <Suspense fallback={<p className={base.descricao}>Carregando…</p>}>
          <Conteudo params={params} />
        </Suspense>
      </main>
    </Casca>
  );
}

async function Conteudo({ params }: { params: Params }) {
  await exigirPermissao("rankings", "criar");
  const ranking = await rankingPorSlug((await params).slug);
  if (!ranking) notFound();
  const categorias = await sql<{ categoria: string }[]>`
    SELECT DISTINCT categoria FROM itens WHERE ranking_id = ${ranking.id} AND ativo AND categoria <> '' ORDER BY categoria
  `;

  return (
    <>
      <Link href={`/rankings/${ranking.slug}`} className={base.voltar}>
        <ChevronLeft size={16} aria-hidden="true" />
        {ranking.nome}
      </Link>
      <header className={base.topo}>
        <div>
          <h1 className={base.titulo}>Cadastrar {ranking.itemSingular}</h1>
          <p className={base.descricao}>
            O {ranking.itemSingular} entra no álbum como figurinha vazia, e é colado na primeira avaliação.
          </p>
        </div>
      </header>
      <CadastrarItem
        slug={ranking.slug}
        itemSingular={ranking.itemSingular}
        categorias={categorias.map((c) => c.categoria)}
      />
    </>
  );
}
