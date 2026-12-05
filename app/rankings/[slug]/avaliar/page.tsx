import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, Plus } from "lucide-react";
import { exigirPermissao } from "@/lib/permissoes";
import { itensPontuados, rankingPorSlug } from "@/lib/rankings";
import { hojeISOemSP } from "@/lib/formatos";
import { Casca } from "@/components/Casca";
import { FormularioAvaliacao } from "@/components/rankings/Formularios";
import base from "@/components/Interno.module.css";
import estilos from "@/components/rankings/Rankings.module.css";

type Params = Promise<{ slug: string }>;
type Busca = Promise<{ item?: string }>;

export const metadata = { title: "Avaliar · Rankings · DEVHub" };

export default function PaginaAvaliar({ params, searchParams }: { params: Params; searchParams: Busca }) {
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
  await exigirPermissao("rankings", "criar");
  const ranking = await rankingPorSlug((await params).slug);
  if (!ranking) notFound();
  const { item } = await searchParams;
  const itens = await itensPontuados(ranking);
  const ordenados = [...itens].sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
  const escolhido = itens.find((i) => i.id === item);

  return (
    <>
      <Link href={escolhido ? `/rankings/${ranking.slug}/${escolhido.id}` : `/rankings/${ranking.slug}`} className={base.voltar}>
        <ChevronLeft size={16} aria-hidden="true" />
        {escolhido ? escolhido.nome : ranking.nome}
      </Link>
      <header className={base.topo}>
        <div>
          <h1 className={base.titulo}>{escolhido ? `Avaliar ${escolhido.nome}` : "Avaliar uma visita"}</h1>
          <p className={base.descricao}>
            Uma avaliação por visita. Se voltar ao mesmo {ranking.itemSingular} outro dia, avalie de novo: a nota dele é
            a média de todas as visitas.
          </p>
        </div>
      </header>

      {ranking.criterios.length === 0 ? (
        <div className={base.painel}>
          <div className={estilos.vazio}>
            <strong>Este ranking ainda não tem critérios.</strong>
            <p>Peça a quem configura os rankings para definir o que conta na nota.</p>
          </div>
        </div>
      ) : itens.length === 0 ? (
        <div className={base.painel}>
          <div className={estilos.vazio}>
            <strong>Nenhum {ranking.itemSingular} cadastrado.</strong>
            <p>Cadastre o {ranking.itemSingular} primeiro; você vem direto para cá em seguida.</p>
            <Link href={`/rankings/${ranking.slug}/novo`} className={base.botao}>
              <Plus size={17} aria-hidden="true" />
              Cadastrar {ranking.itemSingular}
            </Link>
          </div>
        </div>
      ) : (
        <>
          <FormularioAvaliacao
            slug={ranking.slug}
            itens={ordenados.map((i) => ({ id: i.id, nome: i.nome }))}
            itemInicial={escolhido?.id}
            itemSingular={ranking.itemSingular}
            criterios={ranking.criterios}
            hoje={hojeISOemSP()}
          />
          <p className={base.descricao} style={{ marginTop: "var(--e-4)" }}>
            Não está na lista?{" "}
            <Link href={`/rankings/${ranking.slug}/novo`} className={estilos.linkMais}>
              Cadastrar outro {ranking.itemSingular}
            </Link>
          </p>
        </>
      )}
    </>
  );
}
