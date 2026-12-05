import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Check, ChevronLeft } from "lucide-react";
import { sql } from "@/lib/db";
import { exigirPermissao } from "@/lib/permissoes";
import { rankingPorSlug } from "@/lib/rankings";
import { Casca } from "@/components/Casca";
import { ConfigurarRanking, ExcluirRanking } from "@/components/rankings/Formularios";
import base from "@/components/Interno.module.css";

type Params = Promise<{ slug: string }>;
type Busca = Promise<{ salvo?: string }>;

export const metadata = { title: "Configurar ranking · DEVHub" };

export default function PaginaConfigurar({ params, searchParams }: { params: Params; searchParams: Busca }) {
  return (
    <Casca ativo="/rankings">
      <main className={base.principal}>
        <Suspense fallback={<p className={base.descricao}>Carregando…</p>}>
          <Conteudo params={params} searchParams={searchParams} />
        </Suspense>
      </main>
    </Casca>
  );
}

async function Conteudo({ params, searchParams }: { params: Params; searchParams: Busca }) {
  await exigirPermissao("rankings", "configurar");
  const { salvo } = await searchParams;
  const ranking = await rankingPorSlug((await params).slug);
  if (!ranking) notFound();
  const [{ itens, avaliacoes }] = await sql<{ itens: number; avaliacoes: number }[]>`
    SELECT (SELECT count(*)::int FROM itens WHERE ranking_id = ${ranking.id} AND ativo) AS itens,
           (SELECT count(*)::int FROM avaliacoes a JOIN itens i ON i.id = a.item_id WHERE i.ranking_id = ${ranking.id}) AS avaliacoes
  `;

  return (
    <>
      <Link href={`/rankings/${ranking.slug}`} className={base.voltar}>
        <ChevronLeft size={16} aria-hidden="true" />
        {ranking.nome}
      </Link>
      <header className={base.topo}>
        <div>
          <h1 className={base.titulo}>Configurar {ranking.nome}</h1>
          <p className={base.descricao}>
            Mudar pesos recalcula todas as notas na hora, sem perder avaliações. Um critério novo só entra na nota de
            quem for avaliado depois dele.
          </p>
        </div>
      </header>

      {salvo && (
        <p className={base.sucesso} role="status" style={{ marginBottom: "var(--e-4)" }}>
          <Check size={16} aria-hidden="true" />
          Ranking salvo. As notas já foram recalculadas com os pesos novos.
        </p>
      )}

      <ConfigurarRanking
        key={ranking.criterios.map((c) => `${c.id}:${c.nome}:${c.peso}`).join("|")}
        slug={ranking.slug}
        nome={ranking.nome}
        descricao={ranking.descricao}
        itemSingular={ranking.itemSingular}
        itemPlural={ranking.itemPlural}
        criterios={ranking.criterios}
        avaliacoes={avaliacoes}
      />

      <section className={base.secao} aria-labelledby="t-excluir">
        <h2 id="t-excluir">Excluir ranking</h2>
        <div style={{ marginTop: "var(--e-4)" }}>
          <ExcluirRanking slug={ranking.slug} nome={ranking.nome} itens={itens} />
        </div>
      </section>
    </>
  );
}
