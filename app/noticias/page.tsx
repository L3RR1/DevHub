import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight, Settings2 } from "lucide-react";
import { exigirVisualizacao } from "@/lib/permissoes";
import { coletarSeVencido, estadoColeta, listarFontes, listarNoticias, listarTemas, type Noticia } from "@/lib/noticias";
import { capitalizar, haQuanto } from "@/lib/formatos";
import { Casca } from "@/components/Casca";
import { ItemNoticia, Manchete } from "@/components/noticias/ListaNoticias";
import { AtualizarAgora } from "@/components/noticias/Formularios";
import { Recarregar } from "@/components/noticias/Recarregar";
import { Emblema } from "@/components/Emblema";
import base from "@/components/Interno.module.css";
import estilos from "@/components/noticias/Noticias.module.css";

export const metadata = { title: "Notícias · DEVHub" };

type Busca = Promise<{ tema?: string; fonte?: string }>;

const FUSO = "America/Sao_Paulo";
const fmtDiaChave = new Intl.DateTimeFormat("en-CA", { timeZone: FUSO, year: "numeric", month: "2-digit", day: "2-digit" });
const fmtDiaLongo = new Intl.DateTimeFormat("pt-BR", { timeZone: FUSO, weekday: "long", day: "numeric", month: "long" });

export default function PaginaNoticias({ searchParams }: { searchParams: Busca }) {
  return (
    <Casca ativo="/noticias">
      <main className={base.principal} style={{ maxWidth: 1180 }}>
        <Suspense
          fallback={
            <>
              <h1 className={base.titulo}>Notícias</h1>
              <p className={base.descricao}>Buscando as notícias mais recentes…</p>
            </>
          }
        >
          <Conteudo searchParams={searchParams} />
        </Suspense>
      </main>
    </Casca>
  );
}

/** Agrupa por dia (fuso de São Paulo): "Hoje", "Ontem", "Segunda-feira, 1 de dezembro". */
function porDia(lista: Noticia[], agora: Date) {
  const hoje = fmtDiaChave.format(agora);
  const ontem = fmtDiaChave.format(new Date(agora.getTime() - 86_400_000));
  const grupos = new Map<string, { rotulo: string; itens: Noticia[] }>();
  for (const n of lista) {
    const chave = fmtDiaChave.format(n.publicadaEm);
    if (!grupos.has(chave)) {
      const rotulo = chave === hoje ? "Hoje" : chave === ontem ? "Ontem" : capitalizar(fmtDiaLongo.format(n.publicadaEm));
      grupos.set(chave, { rotulo, itens: [] });
    }
    grupos.get(chave)!.itens.push(n);
  }
  return [...grupos.values()];
}

async function Conteudo({ searchParams }: { searchParams: Busca }) {
  const { usuario, permissoes } = await exigirVisualizacao("noticias");
  const { tema: temaSlug, fonte: fonteParam } = await searchParams;

  let coleta = await estadoColeta();
  if (!coleta.concluidaEm) {
    // Primeira vez: espera a primeira busca para não abrir vazio.
    await coletarSeVencido();
    coleta = await estadoColeta();
  }
  // Depois disso, a coleta roda sozinha a cada 15 minutos (instrumentation.ts).
  const buscando = !!coleta.iniciadaEm && (!coleta.concluidaEm || coleta.concluidaEm < coleta.iniciadaEm);

  const temas = (await listarTemas()).filter((t) => t.fontes > 0);
  const tema = temaSlug ? temas.find((t) => t.slug === temaSlug) : undefined;
  if (temaSlug && !tema) notFound();
  const agora = new Date();

  return (
    <>
      <header className={base.topo}>
        <div className={base.comEmblema}>
          <Emblema nome="noticias" />
          <h1 className={base.titulo}>Notícias</h1>
          <p className={base.descricao}>
            Desenvolvimento, IA, negócios, futebol e jogos, das melhores fontes. Atualiza sozinho a cada 15 minutos.
          </p>
        </div>
        <div className={estilos.status}>
          <span className={estilos.atualizado}>
            {buscando ? (
              "Buscando novidades…"
            ) : coleta.concluidaEm ? (
              <>
                Atualizado <strong>{haQuanto(coleta.concluidaEm, agora)}</strong>
              </>
            ) : null}
          </span>
          {usuario && <AtualizarAgora />}
          {permissoes.noticias.configurar && (
            <Link href="/noticias/fontes" className={base.botaoSecundario}>
              <Settings2 size={17} aria-hidden="true" />
              Fontes
            </Link>
          )}
        </div>
      </header>

      <nav aria-label="Temas">
        <ul className={estilos.abas}>
          <li>
            <Link href="/noticias" aria-current={!tema ? "page" : undefined}>
              Tudo
            </Link>
          </li>
          {temas.map((t) => (
            <li key={t.id}>
              <Link href={`/noticias?tema=${t.slug}`} aria-current={tema?.id === t.id ? "page" : undefined}>
                {t.nome}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      {temas.length === 0 ? (
        <div className={`${base.painel} ${estilos.vazio}`}>
          <p>Nenhuma fonte de notícias cadastrada.</p>
          {permissoes.noticias.configurar && (
            <p>
              <Link href="/noticias/fontes" className={base.botao}>
                Adicionar fontes
              </Link>
            </p>
          )}
        </div>
      ) : tema ? (
        <Tema temaId={tema.id} slug={tema.slug} fonteParam={fonteParam} agora={agora} buscando={buscando} />
      ) : (
        <PrimeiraPagina temas={temas} agora={agora} buscando={buscando} />
      )}
    </>
  );
}

function Vazio({ buscando }: { buscando: boolean }) {
  return (
    <div className={`${base.painel} ${estilos.vazio}`}>
      {buscando ? (
        <>
          <p>Buscando as notícias nas fontes…</p>
          <Recarregar />
        </>
      ) : (
        <p>Nenhuma notícia dos últimos 14 dias por aqui. Tente atualizar daqui a pouco.</p>
      )}
    </div>
  );
}

async function PrimeiraPagina({
  temas,
  agora,
  buscando,
}: {
  temas: { id: number; slug: string; nome: string }[];
  agora: Date;
  buscando: boolean;
}) {
  const porTema = await Promise.all(temas.map((t) => listarNoticias({ temaId: t.id, limite: 6 })));
  if (porTema.every((l) => l.length === 0)) return <Vazio buscando={buscando} />;
  return (
    <div className={estilos.blocos}>
      {temas.map((t, i) => {
        const lista = porTema[i];
        if (lista.length === 0) return null;
        // Manchete: a mais recente entre as três primeiras que tenha imagem.
        const manchete = lista.slice(0, 3).find((n) => n.imagem) ?? lista[0];
        const resto = lista.filter((n) => n !== manchete).slice(0, 5);
        return (
          <section key={t.id} className={estilos.bloco} aria-labelledby={`t-${t.slug}`}>
            <div className={estilos.blocoTopo}>
              <h2 id={`t-${t.slug}`}>{t.nome}</h2>
              <Link href={`/noticias?tema=${t.slug}`} className={estilos.verTudo}>
                Mais de {t.nome}
                <ChevronRight size={15} aria-hidden="true" />
              </Link>
            </div>
            <div className={estilos.blocoCorpo}>
              <Manchete n={manchete} agora={agora} />
              <ul className={estilos.lista}>
                {resto.map((n) => (
                  <ItemNoticia key={n.id} n={n} agora={agora} imagem={false} />
                ))}
              </ul>
            </div>
          </section>
        );
      })}
    </div>
  );
}

async function Tema({
  temaId,
  slug,
  fonteParam,
  agora,
  buscando,
}: {
  temaId: number;
  slug: string;
  fonteParam?: string;
  agora: Date;
  buscando: boolean;
}) {
  const fontes = (await listarFontes()).filter((f) => f.temaId === temaId && f.ativa);
  const fonte = fonteParam ? fontes.find((f) => String(f.id) === fonteParam) : undefined;
  const lista = await listarNoticias({ temaId, fonteId: fonte?.id, limite: 60 });

  return (
    <>
      {fontes.length > 1 && (
        <nav aria-label="Fontes">
          <ul className={estilos.fontesFiltro}>
            <li>
              <Link href={`/noticias?tema=${slug}`} aria-current={!fonte ? "page" : undefined}>
                Todas
              </Link>
            </li>
            {fontes.map((f) => (
              <li key={f.id}>
                <Link href={`/noticias?tema=${slug}&fonte=${f.id}`} aria-current={fonte?.id === f.id ? "page" : undefined}>
                  {f.nome}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
      {lista.length === 0 ? (
        <Vazio buscando={buscando} />
      ) : (
        <div>
          {porDia(lista, agora).map((g) => (
            <section key={g.rotulo} aria-label={g.rotulo}>
              <h2 className={estilos.dia}>{g.rotulo}</h2>
              <ul className={estilos.lista}>
                {g.itens.map((n) => (
                  <ItemNoticia key={n.id} n={n} agora={agora} />
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </>
  );
}
