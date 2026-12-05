import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, Plus, Settings2, Star } from "lucide-react";
import { exigirVisualizacao } from "@/lib/permissoes";
import { itensPontuados, primeiroNome, rankingPorSlug, ultimasVisitas } from "@/lib/rankings";
import { fmtDiaVisita, fmtNota, plural } from "@/lib/formatos";
import { Casca } from "@/components/Casca";
import { Album } from "@/components/rankings/Album";
import base from "@/components/Interno.module.css";
import estilos from "@/components/rankings/Rankings.module.css";

export default function PaginaRanking({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <Casca ativo="/rankings">
      <main className={base.principal}>
        <Suspense fallback={<p className={base.descricao}>Carregando ranking…</p>}>
          <Conteudo params={params} />
        </Suspense>
      </main>
    </Casca>
  );
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const ranking = await rankingPorSlug((await params).slug);
  return { title: ranking ? `${ranking.nome} · Rankings · DEVHub` : "Ranking · DEVHub" };
}

async function Conteudo({ params }: { params: Promise<{ slug: string }> }) {
  const { usuario, permissoes } = await exigirVisualizacao("rankings");
  const ranking = await rankingPorSlug((await params).slug);
  if (!ranking) notFound();

  const [itens, visitas] = await Promise.all([itensPontuados(ranking), ultimasVisitas(ranking)]);
  const coladas = itens.filter((i) => i.pontos !== null).length;
  const podeCriar = permissoes.rankings.criar;
  const base_ = `/rankings/${ranking.slug}`;

  return (
    <>
      <Link href="/rankings" className={base.voltar}>
        <ChevronLeft size={16} aria-hidden="true" />
        Rankings
      </Link>
      <header className={base.topo}>
        <div>
          <h1 className={base.titulo}>{ranking.nome}</h1>
          {ranking.descricao && <p className={base.descricao}>{ranking.descricao}</p>}
        </div>
        <div className={estilos.botoesForm}>
          {permissoes.rankings.configurar && (
            <Link href={`${base_}/configurar`} className={base.botaoSecundario}>
              <Settings2 size={17} aria-hidden="true" />
              Configurar
            </Link>
          )}
          {podeCriar && itens.length > 0 && ranking.criterios.length > 0 && (
            <Link href={`${base_}/avaliar`} className={base.botao}>
              <Star size={17} aria-hidden="true" />
              Avaliar uma visita
            </Link>
          )}
        </div>
      </header>

      <section className={estilos.painelAlbum} aria-labelledby="t-album">
        <div className={estilos.faixaVerde}>
          <div>
            <h2 id="t-album">Álbum</h2>
            <p className={estilos.faixaSub}>
              {ranking.criterios.length === 0
                ? "Sem critérios ainda"
                : ranking.criterios.map((c, k) => (
                    <span key={c.id} className={estilos.semQuebra}>
                      {k > 0 && " · "}
                      {c.nome} ×{c.peso}
                    </span>
                  ))}
            </p>
          </div>
          {itens.length > 0 && (
            <p className={estilos.contador}>
              <strong>{coladas}</strong> de {itens.length} figurinhas coladas
            </p>
          )}
        </div>

        {ranking.criterios.length === 0 ? (
          <div className={estilos.vazio}>
            <strong>Este ranking ainda não tem critérios.</strong>
            <p>Sem critérios não dá para avaliar. Defina o que conta na nota e o peso de cada coisa.</p>
            {permissoes.rankings.configurar && (
              <Link href={`${base_}/configurar`} className={base.botao}>
                <Settings2 size={17} aria-hidden="true" />
                Definir critérios
              </Link>
            )}
          </div>
        ) : itens.length === 0 ? (
          <div className={estilos.vazio}>
            <strong>O álbum ainda está vazio.</strong>
            <p>
              {podeCriar
                ? `Cadastre o primeiro ${ranking.itemSingular}. Cada visita avaliada cola a figurinha dele.`
                : `Nenhum ${ranking.itemSingular} foi cadastrado ainda.`}
            </p>
            {podeCriar && (
              <Link href={`${base_}/novo`} className={base.botao}>
                <Plus size={17} aria-hidden="true" />
                Cadastrar {ranking.itemSingular}
              </Link>
            )}
          </div>
        ) : (
          <div className={estilos.corpoAlbum}>
            <Album
              slug={ranking.slug}
              itens={itens}
              criterios={ranking.criterios}
              itemSingular={ranking.itemSingular}
              podeCriar={podeCriar}
              amplo
            />
          </div>
        )}
      </section>

      {visitas.length > 0 && (
        <section className={base.secao} aria-labelledby="t-visitas">
          <h2 id="t-visitas">Últimas visitas</h2>
          <div className={base.painel}>
            <ul className={estilos.visitas}>
              {visitas.map((v) => (
                <li key={v.id} className={estilos.visita}>
                  <span className={estilos.visitaNota} aria-label={`Nota ${v.pontos === null ? "sem nota" : fmtNota.format(v.pontos)}`}>
                    {v.pontos === null ? "—" : fmtNota.format(v.pontos)}
                  </span>
                  <div>
                    <p className={estilos.visitaTitulo}>
                      <Link href={`${base_}/${v.itemId}`}>{v.itemNome}</Link>
                    </p>
                    <p className={estilos.visitaMeta}>
                      {primeiroNome(v.autor, !!usuario)} · {fmtDiaVisita.format(v.dataVisita)}
                    </p>
                    {v.comentario && <p className={estilos.comentario}>{v.comentario}</p>}
                  </div>
                  <span />
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {itens.length > 0 && (
        <p className={base.descricao} style={{ marginTop: "var(--e-5)" }}>
          {plural(itens.length, ranking.itemSingular, ranking.itemPlural)} no ranking. A nota de cada um é a média
          ponderada de todas as avaliações; empates são decididos por quem tem mais visitas.
        </p>
      )}
    </>
  );
}
