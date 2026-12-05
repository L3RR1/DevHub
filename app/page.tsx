import { Suspense } from "react";
import Link from "next/link";
import { io } from "next/cache";
import { after } from "next/server";
import { CalendarPlus, Lock, Plus, Star, Wrench } from "lucide-react";
import { Casca } from "@/components/Casca";
import { exigirUsuario } from "@/lib/auth";
import { proximosEventos } from "@/lib/calendario";
import { diasEntre, hojeEmSP, quando } from "@/lib/datas";
import { itensPontuados, listarRankings } from "@/lib/rankings";
import { permissoesDoPerfil } from "@/lib/permissoes";
import { coletarSeVencido, listarNoticias, listarTemas } from "@/lib/noticias";
import { haQuanto } from "@/lib/formatos";
import { Album } from "@/components/rankings/Album";
import estilos from "./page.module.css";

const fusoSP = "America/Sao_Paulo";

function saudacao(): string {
  const hora = Number(
    new Intl.DateTimeFormat("pt-BR", { timeZone: fusoSP, hour: "numeric", hourCycle: "h23" }).format(new Date()),
  );
  if (hora < 12) return "Bom dia";
  if (hora < 18) return "Boa tarde";
  return "Boa noite";
}

const fmtDiaSemana = new Intl.DateTimeFormat("pt-BR", { weekday: "long", day: "numeric", month: "long" });
const fmtMes = new Intl.DateTimeFormat("pt-BR", { month: "short" });
const fmtSemana = new Intl.DateTimeFormat("pt-BR", { weekday: "short" });
const fmtCurto = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "short" });

function mes(d: Date) {
  return fmtMes.format(d).replace(".", "");
}

function capitalizar(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}


export default function Inicio() {
  return (
    <Casca ativo="/">
      <Suspense fallback={<main className={estilos.principal} aria-busy="true" />}>
        <Conteudo />
      </Suspense>
    </Casca>
  );
}

async function Conteudo() {
  const usuario = await exigirUsuario();
  await io();
  const hoje = hojeEmSP();

  const permissoes = await permissoesDoPerfil(usuario.perfilId, usuario.administrador);
  const verRankings = permissoes.rankings.ver;
  const podeAvaliar = permissoes.rankings.criar;
  const [ranking] = verRankings ? await listarRankings() : [];
  const itens = ranking ? await itensPontuados(ranking) : [];
  const coladas = itens.filter((i) => i.pontos !== null).length;

  const verNoticias = permissoes.noticias.ver;
  const [temasNoticia, recentes] = verNoticias
    ? await Promise.all([listarTemas(), listarNoticias({ limite: 60 })])
    : [[], []];
  if (verNoticias) after(() => coletarSeVencido().catch((e) => console.error("[noticias] coleta:", e)));
  // A mais recente de cada tema.
  const manchetes = temasNoticia
    .map((t) => ({ tema: t, n: recentes.find((n) => n.temaId === t.id) }))
    .filter((x) => x.n)
    .sort((a, b) => b.n!.publicadaEm.getTime() - a.n!.publicadaEm.getTime());
  const agora = new Date();

  const verCalendario = permissoes.calendario.ver;
  const eventos = verCalendario ? await proximosEventos(hoje, 8) : [];
  const proximo = eventos.find((e) => e.tipo === "feriado");
  const faltam = proximo ? diasEntre(hoje, proximo.inicio) : 0;
  const agenda = eventos.filter((e) => e !== proximo).slice(0, 6);

  return (
      <main className={estilos.principal}>
        <header className={estilos.topo}>
          <div>
            <h1 className={estilos.titulo}>{saudacao()}, {usuario.nome.split(" ")[0]}</h1>
            <p className={estilos.data}>
              {capitalizar(fmtDiaSemana.format(hoje))}
              <span className={estilos.acesso}>
                <Lock size={13} strokeWidth={2.25} aria-hidden="true" />
                Página privada
              </span>
            </p>
          </div>
          <div className={estilos.acoes}>
            {permissoes.calendario.criar && (
              <Link href="/calendario/nova" className={estilos.botaoSecundario}>
                <CalendarPlus size={17} aria-hidden="true" />
                Marcar no calendário
              </Link>
            )}
            {ranking && podeAvaliar && (
              <Link href={`/rankings/${ranking.slug}/avaliar`} className={estilos.botaoPrimario}>
                <Star size={17} aria-hidden="true" />
                Avaliar {ranking.nome.toLowerCase()}
              </Link>
            )}
          </div>
        </header>

        <div className={estilos.grade}>
          {ranking && (
          <section className={`${estilos.painel} ${estilos.ranking}`} aria-labelledby="t-ranking">
            <div className={`${estilos.pagina} ${estilos.paginaVerde}`}>
              <div>
                <h2 id="t-ranking">Ranking do {ranking.nome.toLowerCase()}</h2>
                <p className={estilos.paginaSub}>
                  {ranking.criterios.map((c, i) => (
                    <span key={c.id} className={estilos.semQuebra}>
                      {i > 0 && " · "}
                      {c.nome} ×{c.peso}
                    </span>
                  ))}
                </p>
              </div>
              {itens.length > 0 && (
                <div className={estilos.paginaLado}>
                  <p className={estilos.contador}>
                    <strong>{coladas}</strong> de {itens.length} figurinhas coladas
                  </p>
                </div>
              )}
            </div>

            {itens.length === 0 ? (
              <div className={estilos.vazioRanking}>
                <p className={estilos.vazioTitulo}>O álbum ainda está vazio.</p>
                <p className={estilos.sub}>
                  {podeAvaliar
                    ? `Cadastre o primeiro ${ranking.itemSingular} e cole a primeira figurinha.`
                    : `Nenhum ${ranking.itemSingular} foi cadastrado ainda.`}
                </p>
                {podeAvaliar && (
                  <Link href={`/rankings/${ranking.slug}/novo`} className={estilos.botaoPrimario}>
                    <Plus size={17} aria-hidden="true" />
                    Cadastrar {ranking.itemSingular}
                  </Link>
                )}
              </div>
            ) : (
              <Album
                slug={ranking.slug}
                itens={itens}
                criterios={ranking.criterios}
                itemSingular={ranking.itemSingular}
                podeCriar={podeAvaliar}
                maxAvaliados={5}
                maxVazios={1}
              />
            )}

            <Link href="/rankings" className={estilos.mais}>
              Ver todos os rankings
            </Link>
          </section>
          )}

          {proximo && (
          <section className={`${estilos.painel} ${estilos.calendario}`} aria-labelledby="t-feriado">
            <div className={estilos.contagem}>
              <h2 id="t-feriado" className={estilos.contagemRotulo}>Próximo feriado</h2>
              <p className={estilos.contagemNumero}>
                {faltam === 0 ? "Hoje" : faltam}
                {faltam > 0 && <span>{faltam === 1 ? "dia" : "dias"}</span>}
              </p>
              <p className={estilos.contagemNome}>{proximo.titulo}</p>
              <p className={estilos.contagemData}>
                {capitalizar(fmtDiaSemana.format(proximo.inicio))} · {proximo.rotulo}
              </p>
            </div>

            <div className={estilos.cabecalho}>
              <h2>Agenda do time</h2>
            </div>
            <ul className={estilos.agenda}>
              {agenda.map((item) => (
                <li key={item.chave} className={estilos.agendaItem}>
                  <span className={estilos.dia} data-tom={item.cor}>
                    <strong>{item.inicio.getDate()}</strong>
                    {mes(item.inicio)}
                  </span>
                  <span className={estilos.agendaTexto}>
                    {item.marcacaoId ? (
                      <Link href={`/calendario/${item.marcacaoId}`} className={estilos.agendaTitulo}>
                        {item.titulo}
                      </Link>
                    ) : (
                      <span className={estilos.agendaTitulo}>{item.titulo}</span>
                    )}
                    <span className={estilos.agendaMeta}>
                      {item.rotulo} ·{" "}
                      {item.fim > item.inicio
                        ? `até ${fmtCurto.format(item.fim).replace(".", "")}`
                        : fmtSemana.format(item.inicio).replace(".", "")}
                    </span>
                  </span>
                  <span className={estilos.faltam}>{quando(hoje, item.inicio, item.fim)}</span>
                </li>
              ))}
            </ul>
            <Link href="/calendario" className={estilos.mais}>
              Abrir calendário
            </Link>
          </section>
          )}

          {verNoticias && (
          <section className={`${estilos.painel} ${estilos.noticias}`} aria-labelledby="t-noticias">
            <div className={`${estilos.pagina} ${estilos.paginaAzul}`}>
              <h2 id="t-noticias">Notícias</h2>
            </div>
            {manchetes.length === 0 ? (
              <div className={estilos.vazioNoticias}>
                <p className={estilos.sub}>As notícias estão sendo buscadas nas fontes. Abra a página em instantes.</p>
              </div>
            ) : (
              <ul className={estilos.manchetes}>
                {manchetes.map(({ tema, n }) => (
                  <li key={n!.id}>
                    <Link href={`/noticias?tema=${tema.slug}`} className={estilos.temaNoticia}>
                      {tema.nome}
                    </Link>
                    <a href={n!.link} target="_blank" rel="noopener noreferrer" className={estilos.manchete}>
                      {n!.titulo}
                    </a>
                    <span className={estilos.mancheteMeta}>
                      {n!.fonte} · {haQuanto(n!.publicadaEm, agora)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
            <Link href="/noticias" className={estilos.mais}>
              Ler todas as notícias
            </Link>
          </section>
          )}
        </div>

        {permissoes.ferramentas.ver && (
          <Link href="/ferramentas" className={estilos.novaFerramenta}>
            <Wrench size={16} aria-hidden="true" />
            Ferramentas: JSON, JWT, UUID, senhas e mais
          </Link>
        )}
      </main>
  );
}
