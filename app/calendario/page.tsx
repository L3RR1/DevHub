import { Suspense } from "react";
import Link from "next/link";
import { CalendarPlus, Check, ChevronLeft, ChevronRight, Settings2 } from "lucide-react";
import { exigirVisualizacao } from "@/lib/permissoes";
import {
  feriadosComoEventos,
  gradeDoMes,
  listarTipos,
  marcacoesEntre,
  proximosEventos,
  type Evento,
} from "@/lib/calendario";
import { diasEntre, hojeEmSP, iso, quando } from "@/lib/datas";
import { capitalizar } from "@/lib/formatos";
import { Casca } from "@/components/Casca";
import { Emblema } from "@/components/Emblema";
import base from "@/components/Interno.module.css";
import estilos from "@/components/calendario/Calendario.module.css";

export const metadata = { title: "Calendário · DEVHub" };

type Busca = Promise<{ mes?: string; salvo?: string; removido?: string }>;

const fmtMesAno = new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric" });
const fmtDiaLongo = new Intl.DateTimeFormat("pt-BR", { weekday: "long", day: "numeric", month: "long" });
const fmtMesCurto = new Intl.DateTimeFormat("pt-BR", { month: "short" });
const fmtCurto = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "short" });
const fmtSemana = new Intl.DateTimeFormat("pt-BR", { weekday: "long" });
const SEMANA = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

const semPonto = (s: string) => s.replace(".", "");

export default function PaginaCalendario({ searchParams }: { searchParams: Busca }) {
  return (
    <Casca ativo="/calendario">
      <main className={base.principal} style={{ maxWidth: 1360 }}>
        <Suspense fallback={<p className={base.descricao}>Carregando calendário…</p>}>
          <Conteudo searchParams={searchParams} />
        </Suspense>
      </main>
    </Casca>
  );
}

/** Período legível: "3 de dez." ou "21 de dez. → 8 de jan.". */
function periodo(e: Evento) {
  if (iso(e.inicio) === iso(e.fim)) return fmtSemana.format(e.inicio);
  return `${semPonto(fmtCurto.format(e.inicio))} → ${semPonto(fmtCurto.format(e.fim))}`;
}

/** Como um feriado conversa com o fim de semana. */
function efeitoFimDeSemana(d: Date): { texto: string; cor: "verde" | "amarelo" | "roxo" } | null {
  const dia = d.getDay();
  if (dia === 1 || dia === 5) return { texto: "Fim de semana prolongado", cor: "verde" };
  if (dia === 2 || dia === 4) return { texto: "Dá para emendar", cor: "amarelo" };
  if (dia === 0 || dia === 6) return { texto: "Cai no fim de semana", cor: "roxo" };
  return null;
}

async function Conteudo({ searchParams }: { searchParams: Busca }) {
  const { usuario, permissoes } = await exigirVisualizacao("calendario");
  const { mes: mesParam, salvo, removido } = await searchParams;
  const hoje = hojeEmSP();

  const [anoSel, mesSel] =
    mesParam && /^\d{4}-\d{2}$/.test(mesParam)
      ? [Number(mesParam.slice(0, 4)), Number(mesParam.slice(5)) - 1]
      : [hoje.getFullYear(), hoje.getMonth()];
  const valido = anoSel >= 2000 && anoSel <= 2100 && mesSel >= 0 && mesSel <= 11;
  const ano = valido ? anoSel : hoje.getFullYear();
  const mes = valido ? mesSel : hoje.getMonth();

  const inicioGrade = new Date(ano, mes, 1 - new Date(ano, mes, 1).getDay());
  const fimGrade = new Date(ano, mes + 1, 6 + 7);
  const [marcacoesMes, proximos, tipos] = await Promise.all([
    marcacoesEntre(inicioGrade, fimGrade),
    proximosEventos(hoje, 9),
    listarTipos(),
  ]);
  const eventosGrade = [...feriadosComoEventos([ano - 1, ano, ano + 1]), ...marcacoesMes].sort(
    (a, b) => (a.tipo === "feriado" ? -1 : 1) - (b.tipo === "feriado" ? -1 : 1) || a.inicio.getTime() - b.inicio.getTime(),
  );
  const semanas = gradeDoMes(ano, mes, hoje, eventosGrade);

  const proximoFeriado = proximos.find((e) => e.tipo === "feriado")!;
  const faltam = diasEntre(hoje, proximoFeriado.inicio);
  const agenda = proximos.filter((e) => e !== proximoFeriado).slice(0, 8);

  const primeiroDoMes = new Date(ano, mes, 1);
  const ultimoDoMes = new Date(ano, mes + 1, 0);
  const noMes = eventosGrade.filter((e) => e.inicio <= ultimoDoMes && e.fim >= primeiroDoMes);

  const anterior = new Date(ano, mes - 1, 1);
  const seguinte = new Date(ano, mes + 1, 1);
  const chaveMes = (d: Date) => iso(d).slice(0, 7);
  const ehMesAtual = ano === hoje.getFullYear() && mes === hoje.getMonth();

  const daquiUmAno = new Date(hoje.getFullYear() + 1, hoje.getMonth(), hoje.getDate());
  const feriadosAno = feriadosComoEventos([hoje.getFullYear(), hoje.getFullYear() + 1]).filter(
    (f) => f.inicio >= hoje && f.inicio < daquiUmAno,
  );
  const podeCriar = permissoes.calendario.criar;

  const linkEvento = (e: Evento) => (e.marcacaoId && usuario ? `/calendario/${e.marcacaoId}` : null);

  return (
    <>
      <header className={base.topo}>
        <div className={base.comEmblema}>
          <Emblema nome="calendario" />
          <h1 className={base.titulo}>Calendário</h1>
          <p className={base.descricao}>
            Feriados da cidade de São Paulo (nacionais, estaduais e municipais) e as marcações do time: férias, folgas e
            eventos.
          </p>
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--e-2)" }}>
          {permissoes.calendario.configurar && (
            <Link href="/calendario/tipos" className={base.botaoSecundario}>
              <Settings2 size={17} aria-hidden="true" />
              Tipos de marcação
            </Link>
          )}
          {podeCriar && (
            <Link href="/calendario/nova" className={base.botao}>
              <CalendarPlus size={17} aria-hidden="true" />
              Nova marcação
            </Link>
          )}
        </div>
      </header>

      {(salvo || removido) && (
        <p className={base.sucesso} role="status" style={{ marginBottom: "var(--e-4)" }}>
          <Check size={16} aria-hidden="true" />
          {salvo ? "Marcação salva." : "Marcação removida."}
        </p>
      )}

      <div className={estilos.grade}>
        <section className={estilos.painel} aria-labelledby="t-proximo">
          <div className={estilos.contagem}>
            <h2 id="t-proximo" className={estilos.contagemRotulo}>
              Próximo feriado
            </h2>
            <p className={estilos.contagemNumero}>
              {faltam === 0 ? "Hoje" : faltam}
              {faltam > 0 && <span>{faltam === 1 ? "dia" : "dias"}</span>}
            </p>
            <p className={estilos.contagemNome}>{proximoFeriado.titulo}</p>
            <p className={estilos.contagemData}>
              {capitalizar(fmtDiaLongo.format(proximoFeriado.inicio))} · {proximoFeriado.rotulo}
            </p>
          </div>

          <h2 className={estilos.blocoTitulo}>Depois disso</h2>
          <ul className={estilos.agenda}>
            {agenda.map((e) => {
              const link = linkEvento(e);
              const emAndamento = e.inicio <= hoje && e.fim >= hoje;
              return (
                <li key={e.chave} className={estilos.agendaItem} data-cor={e.cor}>
                  <span className={estilos.dia}>
                    <strong>{e.inicio.getDate()}</strong>
                    {semPonto(fmtMesCurto.format(e.inicio))}
                  </span>
                  <span className={estilos.agendaTexto}>
                    {link ? (
                      <Link href={link} className={estilos.agendaTitulo}>
                        {e.titulo}
                      </Link>
                    ) : (
                      <span className={estilos.agendaTitulo}>{e.titulo}</span>
                    )}
                    <span className={estilos.agendaMeta}>
                      {e.rotulo} · {periodo(e)}
                    </span>
                  </span>
                  <span className={`${estilos.quando} ${emAndamento ? estilos.agora : ""}`}>
                    {quando(hoje, e.inicio, e.fim)}
                  </span>
                </li>
              );
            })}
          </ul>
        </section>

        <section className={estilos.painel} aria-labelledby="t-mes">
          <div className={estilos.mesTopo}>
            <h2 id="t-mes" className={estilos.mesTitulo}>
              {fmtMesAno.format(primeiroDoMes)}
            </h2>
            <nav className={estilos.navMes} aria-label="Navegar entre meses">
              <Link href={`/calendario?mes=${chaveMes(anterior)}`} aria-label={`Mês anterior, ${fmtMesAno.format(anterior)}`} scroll={false}>
                <ChevronLeft size={18} aria-hidden="true" />
              </Link>
              {!ehMesAtual && (
                <Link href="/calendario" scroll={false}>
                  Hoje
                </Link>
              )}
              <Link href={`/calendario?mes=${chaveMes(seguinte)}`} aria-label={`Próximo mês, ${fmtMesAno.format(seguinte)}`} scroll={false}>
                <ChevronRight size={18} aria-hidden="true" />
              </Link>
            </nav>
          </div>

          <table className={estilos.mes}>
            <thead>
              <tr>
                {SEMANA.map((d) => (
                  <th key={d} scope="col">
                    {d}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {semanas.map((semana) => (
                <tr key={iso(semana[0].data)}>
                  {semana.map((dia) => {
                    const feriado = dia.eventos.find((e) => e.tipo === "feriado" && !e.facultativo);
                    const classes = [
                      !dia.doMes && estilos.fora,
                      dia.fimDeSemana && estilos.fimDeSemana,
                      dia.hoje && estilos.hoje,
                      feriado && estilos.feriadoDia,
                    ]
                      .filter(Boolean)
                      .join(" ");
                    const visiveis = dia.eventos.slice(0, 3);
                    const resto = dia.eventos.length - visiveis.length;
                    return (
                      <td key={iso(dia.data)} className={classes}>
                        <span className={estilos.numeroDia} aria-label={dia.hoje ? `${dia.data.getDate()}, hoje` : undefined}>
                          {dia.data.getDate()}
                        </span>
                        {dia.doMes && dia.eventos.length > 0 && (
                          <>
                            <ul className={estilos.chips}>
                              {visiveis.map((e) => {
                                const link = linkEvento(e);
                                const classe = `${estilos.chip} ${e.facultativo ? estilos.chipFacultativo : ""}`;
                                return (
                                  <li key={e.chave} data-cor={e.cor}>
                                    {link ? (
                                      <Link href={link} className={classe} title={`${e.titulo} · ${e.rotulo}`}>
                                        {e.titulo}
                                      </Link>
                                    ) : (
                                      <span className={classe} title={`${e.titulo} · ${e.rotulo}`}>
                                        {e.titulo}
                                      </span>
                                    )}
                                  </li>
                                );
                              })}
                              {resto > 0 && <li className={estilos.chipMais}>+{resto}</li>}
                            </ul>
                            <ul className={estilos.pontos} aria-hidden="true">
                              {dia.eventos.slice(0, 4).map((e) => (
                                <li key={e.chave} data-cor={e.cor} />
                              ))}
                            </ul>
                          </>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>

          <ul className={estilos.legenda} aria-label="Legenda">
            <li data-cor="vermelho">Feriado</li>
            {tipos.map((t) => (
              <li key={t.id} data-cor={t.cor}>
                {t.nome}
              </li>
            ))}
          </ul>

          <h3 className={estilos.blocoTitulo} style={{ borderTop: "1px solid var(--borda)" }}>
            Em {fmtMesAno.format(primeiroDoMes).split(" de ")[0]}
          </h3>
          {noMes.length === 0 ? (
            <p className={estilos.vazio}>
              Nada marcado neste mês.
              {podeCriar && (
                <>
                  {" "}
                  <Link href={`/calendario/nova?data=${iso(primeiroDoMes > hoje ? primeiroDoMes : hoje)}`} className={estilos.linkAcao}>
                    Adicionar uma marcação
                  </Link>
                </>
              )}
            </p>
          ) : (
            <ul className={estilos.agenda}>
              {noMes.map((e) => {
                const link = linkEvento(e);
                return (
                  <li key={e.chave} className={estilos.agendaItem} data-cor={e.cor}>
                    <span className={estilos.dia}>
                      <strong>{e.inicio.getDate()}</strong>
                      {semPonto(fmtMesCurto.format(e.inicio))}
                    </span>
                    <span className={estilos.agendaTexto}>
                      {link ? (
                        <Link href={link} className={estilos.agendaTitulo}>
                          {e.titulo}
                        </Link>
                      ) : (
                        <span className={estilos.agendaTitulo}>{e.titulo}</span>
                      )}
                      <span className={estilos.agendaMeta}>
                        {e.rotulo} · {periodo(e)}
                        {e.descricao ? ` · ${e.descricao}` : ""}
                      </span>
                    </span>
                    <span className={estilos.quando}>{quando(hoje, e.inicio, e.fim)}</span>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

      <section className={base.secao} aria-labelledby="t-feriados">
        <h2 id="t-feriados">Feriados dos próximos 12 meses em São Paulo</h2>
        <p>
          Calculados automaticamente, incluindo os móveis (Carnaval, Sexta-feira Santa e Corpus Christi). O Carnaval é
          ponto facultativo.
        </p>
        <div className={`${base.painel} ${base.tabelaRolagem}`}>
          <table className={estilos.feriados}>
            <thead>
              <tr>
                <th scope="col">Data</th>
                <th scope="col">Feriado</th>
                <th scope="col" className={estilos.esconderCelular}>
                  Fim de semana
                </th>
                <th scope="col">Faltam</th>
              </tr>
            </thead>
            <tbody>
              {feriadosAno.map((f) => {
                const d = diasEntre(hoje, f.inicio);
                const efeito = efeitoFimDeSemana(f.inicio);
                return (
                  <tr key={f.chave}>
                    <td className={estilos.dataFeriado}>
                      <strong>{f.inicio.getDate()}</strong> {semPonto(fmtMesCurto.format(f.inicio))}
                      {f.inicio.getFullYear() !== hoje.getFullYear() && ` ${f.inicio.getFullYear()}`}
                      <span className={estilos.secundario}>{fmtSemana.format(f.inicio)}</span>
                    </td>
                    <th scope="row">
                      {f.titulo}
                      <span className={estilos.secundario}>{f.rotulo}</span>
                    </th>
                    <td className={estilos.esconderCelular}>
                      {efeito && (
                        <span className={estilos.etiqueta} data-cor={efeito.cor}>
                          {efeito.texto}
                        </span>
                      )}
                    </td>
                    <td className={estilos.dataFeriado}>{d === 0 ? "Hoje" : `${d} ${d === 1 ? "dia" : "dias"}`}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
