import { Suspense } from "react";
import Link from "next/link";
import { exigirVisualizacao } from "@/lib/permissoes";
import { itensPontuados, listarRankings } from "@/lib/rankings";
import { plural } from "@/lib/formatos";
import { Casca } from "@/components/Casca";
import { Album } from "@/components/rankings/Album";
import { NovoRanking } from "@/components/rankings/Formularios";
import { Emblema } from "@/components/Emblema";
import base from "@/components/Interno.module.css";
import estilos from "@/components/rankings/Rankings.module.css";

export const metadata = { title: "Rankings · DEVHub" };

export default function PaginaRankings() {
  return (
    <Casca ativo="/rankings">
      <main className={base.principal}>
        <header className={base.topo}>
          <div className={base.comEmblema}>
            <Emblema nome="rankings" />
            <h1 className={base.titulo}>Rankings</h1>
            <p className={base.descricao}>
              Cada ranking é uma página do álbum. Toda visita vira uma avaliação, e a nota de cada figurinha é a média
              de todas elas.
            </p>
          </div>
        </header>
        <Suspense fallback={<p className={base.descricao}>Carregando rankings…</p>}>
          <Conteudo />
        </Suspense>
      </main>
    </Casca>
  );
}

async function Conteudo() {
  const { permissoes } = await exigirVisualizacao("rankings");
  const rankings = await listarRankings();
  const itensPorRanking = await Promise.all(rankings.map((r) => itensPontuados(r)));

  return (
    <>
      {rankings.length === 0 ? (
        <div className={base.painel}>
          <div className={estilos.vazio}>
            <strong>Nenhum ranking ainda.</strong>
            <p>
              {permissoes.rankings.configurar
                ? "Crie o primeiro abaixo e defina os critérios de avaliação."
                : "Quando alguém criar um ranking, ele aparece aqui."}
            </p>
          </div>
        </div>
      ) : (
        <ul className={estilos.listaRankings}>
          {rankings.map((r, i) => {
            const itens = itensPorRanking[i];
            const coladas = itens.filter((it) => it.pontos !== null).length;
            return (
              <li key={r.id}>
                <section className={estilos.painelAlbum} aria-labelledby={`t-${r.slug}`}>
                  <div className={estilos.faixaVerde}>
                    <div>
                      <h2 id={`t-${r.slug}`}>
                        <Link href={`/rankings/${r.slug}`}>{r.nome}</Link>
                      </h2>
                      <p className={estilos.faixaSub}>
                        {r.criterios.length === 0
                          ? "Sem critérios ainda"
                          : r.criterios.map((c, k) => (
                              <span key={c.id} className={estilos.semQuebra}>
                                {k > 0 && " · "}
                                {c.nome} ×{c.peso}
                              </span>
                            ))}
                      </p>
                    </div>
                    <p className={estilos.contador}>
                      <strong>{coladas}</strong> de {plural(itens.length, r.itemSingular, r.itemPlural)}{" "}
                      {itens.length === 1 ? "avaliado" : "avaliados"}
                    </p>
                  </div>
                  {coladas === 0 ? (
                    <div className={estilos.vazio}>
                      <p>
                        {itens.length === 0
                          ? `Nenhum ${r.itemSingular} cadastrado ainda.`
                          : `Nenhum ${r.itemSingular} foi avaliado ainda.`}
                      </p>
                    </div>
                  ) : (
                    <Album
                      slug={r.slug}
                      itens={itens}
                      criterios={r.criterios}
                      itemSingular={r.itemSingular}
                      podeCriar={false}
                      maxAvaliados={3}
                      maxVazios={0}
                    />
                  )}
                  <div className={estilos.rodapeAlbum}>
                    <Link href={`/rankings/${r.slug}`} className={estilos.linkMais}>
                      Abrir o ranking {r.nome.toLowerCase().startsWith("do ") ? "" : "de "}
                      {r.nome.toLowerCase()}
                    </Link>
                  </div>
                </section>
              </li>
            );
          })}
        </ul>
      )}

      {permissoes.rankings.configurar && (
        <section className={base.secao} aria-labelledby="t-novo">
          <h2 id="t-novo">Novo ranking</h2>
          <p>Dê um nome e diga o que será avaliado. Em seguida você define os critérios e os pesos.</p>
          <div style={{ marginTop: "var(--e-4)" }}>
            <NovoRanking />
          </div>
        </section>
      )}
    </>
  );
}
