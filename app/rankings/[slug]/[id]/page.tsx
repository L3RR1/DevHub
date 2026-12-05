import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Check, ChevronLeft, Pencil, Star } from "lucide-react";
import { exigirVisualizacao } from "@/lib/permissoes";
import { avaliacoesDoItem, ID_VALIDO, itensPontuados, primeiroNome, rankingPorSlug } from "@/lib/rankings";
import { fmtDiaVisita, fmtNota, plural } from "@/lib/formatos";
import { Casca } from "@/components/Casca";
import { EditarItem, ExcluirAvaliacao } from "@/components/rankings/Formularios";
import base from "@/components/Interno.module.css";
import estilos from "@/components/rankings/Rankings.module.css";

type Params = Promise<{ slug: string; id: string }>;
type Busca = Promise<{ avaliado?: string }>;

export const metadata = { title: "Ranking · DEVHub" };

export default function PaginaItem({ params, searchParams }: { params: Params; searchParams: Busca }) {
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
  const { usuario, permissoes } = await exigirVisualizacao("rankings");
  const { slug, id } = await params;
  const { avaliado } = await searchParams;
  if (!ID_VALIDO.test(id)) notFound();
  const ranking = await rankingPorSlug(slug);
  if (!ranking) notFound();

  const itens = await itensPontuados(ranking);
  const indice = itens.findIndex((i) => i.id === id);
  if (indice < 0) notFound();
  const item = itens[indice];
  const avaliacoes = await avaliacoesDoItem(item.id, ranking.criterios);
  const avaliados = itens.filter((i) => i.pontos !== null).length;
  const posicao = item.pontos === null ? null : indice + 1;
  const podeCriar = permissoes.rankings.criar;
  const podeEditar = permissoes.rankings.editar;

  const classeSelo = [
    estilos.selo,
    posicao === 1 ? estilos.seloLider : "",
    posicao === null ? estilos.seloVazio : "",
  ].join(" ");

  return (
    <>
      <Link href={`/rankings/${ranking.slug}`} className={base.voltar}>
        <ChevronLeft size={16} aria-hidden="true" />
        {ranking.nome}
      </Link>

      {avaliado && (
        <p className={`${base.sucesso} ${estilos.sucessoAvaliacao}`} role="status">
          <Check size={16} aria-hidden="true" />
          Figurinha colada. Sua avaliação já entrou na média.
        </p>
      )}

      <div className={estilos.heroi}>
        <div>
          {item.categoria && <span className={estilos.categoria}>{item.categoria}</span>}
          <h1 className={base.titulo}>{item.nome}</h1>
          {item.observacao && <p className={estilos.observacao}>{item.observacao}</p>}
          {podeCriar && ranking.criterios.length > 0 && (
            <div className={estilos.acoesItem}>
              <Link href={`/rankings/${ranking.slug}/avaliar?item=${item.id}`} className={base.botao}>
                <Star size={17} aria-hidden="true" />
                {item.avaliacoes === 0 ? "Fazer a primeira avaliação" : "Avaliar nova visita"}
              </Link>
            </div>
          )}
        </div>

        <div className={classeSelo}>
          <span className={estilos.seloFaixa}>
            <span
              className={estilos.seloPosicao}
              aria-label={posicao === null ? "Sem posição ainda" : `${posicao}º lugar`}
            >
              {posicao ?? "?"}
            </span>
            {posicao === null ? "Falta colar" : `${posicao}º de ${avaliados}`}
          </span>
          <span className={estilos.seloCorpo}>
            <span className={estilos.seloNumero}>
              {item.pontos === null ? "—" : fmtNota.format(item.pontos)}
              <span>pontos</span>
            </span>
            <span className={estilos.seloRodape} style={{ display: "block" }}>
              {item.avaliacoes === 0 ? "Sem avaliações" : plural(item.avaliacoes, "avaliação", "avaliações")}
            </span>
          </span>
        </div>
      </div>

      <div className={estilos.grade}>
        <section aria-labelledby="t-medias">
          <h2 id="t-medias">Média por critério</h2>
          <div className={base.painel}>
            {item.avaliacoes === 0 ? (
              <div className={estilos.vazio}>
                <p>As médias aparecem depois da primeira avaliação.</p>
              </div>
            ) : (
              <ul className={estilos.medias}>
                {ranking.criterios.map((c) => {
                  const media = item.medias[c.id];
                  return (
                    <li key={c.id} className={estilos.media}>
                      <span className={estilos.mediaNome}>
                        {c.nome}
                        <span>peso {c.peso}</span>
                      </span>
                      <span className={estilos.mediaValor}>{media === undefined ? "—" : fmtNota.format(media)}</span>
                      <span className={estilos.barra} aria-hidden="true">
                        <span style={{ width: `${((media ?? 0) / 10) * 100}%` }} />
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </section>

        <section aria-labelledby="t-historico">
          <h2 id="t-historico">Visitas</h2>
          <div className={base.painel}>
            {avaliacoes.length === 0 ? (
              <div className={estilos.vazio}>
                <p>Ninguém avaliou ainda.</p>
              </div>
            ) : (
              <ul className={estilos.visitas}>
                {avaliacoes.map((a) => {
                  const pode = (usuario && a.usuarioId === usuario.id && podeCriar) || podeEditar;
                  return (
                    <li key={a.id} className={estilos.visita}>
                      <span className={estilos.visitaNota}>{a.pontos === null ? "—" : fmtNota.format(a.pontos)}</span>
                      <div>
                        <p className={estilos.visitaTitulo}>{primeiroNome(a.autor, !!usuario)}</p>
                        <p className={estilos.visitaMeta}>{fmtDiaVisita.format(a.dataVisita)}</p>
                        <p className={estilos.visitaNotas}>
                          {ranking.criterios
                            .filter((c) => a.notas[c.id] !== undefined)
                            .map((c) => (
                              <span key={c.id}>
                                {c.nome} <strong>{a.notas[c.id]}</strong>
                              </span>
                            ))}
                        </p>
                        {a.comentario && <p className={estilos.comentario}>{a.comentario}</p>}
                      </div>
                      {pode ? <ExcluirAvaliacao avaliacaoId={a.id} /> : <span />}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </section>
      </div>

      {podeEditar && (
        <details className={estilos.edicao}>
          <summary>
            <Pencil size={16} aria-hidden="true" />
            Editar ou remover {ranking.itemSingular}
          </summary>
          <EditarItem
            slug={ranking.slug}
            item={{ id: item.id, nome: item.nome, categoria: item.categoria, observacao: item.observacao }}
            itemSingular={ranking.itemSingular}
          />
        </details>
      )}
    </>
  );
}
