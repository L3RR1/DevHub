import "server-only";
import { sql } from "./db";
import { feriadosSPCapital, type Esfera } from "./feriados";
import { dataLocal, iso, type Cor } from "./datas";

export interface TipoMarcacao {
  id: number;
  nome: string;
  cor: Cor;
  porPessoa: boolean;
  uso: number;
}

export async function listarTipos(): Promise<TipoMarcacao[]> {
  const linhas = await sql<{ id: number; nome: string; cor: Cor; por_pessoa: boolean; uso: number }[]>`
    SELECT t.id, t.nome, t.cor, t.por_pessoa,
           (SELECT count(*)::int FROM marcacoes m WHERE m.tipo_id = t.id) AS uso
    FROM tipos_marcacao t ORDER BY t.ordem, t.id
  `;
  return linhas.map((l) => ({ id: l.id, nome: l.nome, cor: l.cor, porPessoa: l.por_pessoa, uso: l.uso }));
}

/** Um dia do calendário: feriado (calculado) ou marcação (do banco). */
export interface Evento {
  chave: string;
  tipo: "feriado" | "marcacao";
  titulo: string;
  /** Rótulo curto do tipo: "Feriado nacional", "Férias"… */
  rotulo: string;
  inicio: Date;
  fim: Date;
  cor: Cor | "vermelho";
  facultativo?: boolean;
  marcacaoId?: string;
  pessoa?: string | null;
  pessoaId?: string | null;
  criadoPor?: string | null;
  descricao?: string;
}

const ROTULO_ESFERA: Record<Esfera, string> = {
  nacional: "Feriado nacional",
  estadual: "Feriado estadual",
  municipal: "Feriado municipal",
  facultativo: "Ponto facultativo",
};

export function feriadosComoEventos(anos: number[]): Evento[] {
  return anos.flatMap((ano) =>
    feriadosSPCapital(ano).map((f) => ({
      chave: `feriado-${iso(f.data)}-${f.nome}`,
      tipo: "feriado" as const,
      titulo: f.nome,
      rotulo: ROTULO_ESFERA[f.esfera],
      inicio: f.data,
      fim: f.data,
      cor: "vermelho" as const,
      facultativo: f.esfera === "facultativo",
    })),
  );
}

interface LinhaMarcacao {
  id: string;
  titulo: string;
  descricao: string;
  inicio: string;
  fim: string;
  tipo_id: number;
  tipo: string;
  cor: Cor;
  pessoa_id: string | null;
  pessoa: string | null;
  criado_por: string | null;
}

const SELECT_MARCACAO = sql`
  SELECT m.id, m.titulo, m.descricao, to_char(m.inicio, 'YYYY-MM-DD') AS inicio, to_char(m.fim, 'YYYY-MM-DD') AS fim,
         t.id AS tipo_id, t.nome AS tipo, t.cor, m.pessoa_id, u.nome AS pessoa, m.criado_por
  FROM marcacoes m
  JOIN tipos_marcacao t ON t.id = m.tipo_id
  LEFT JOIN usuarios u ON u.id = m.pessoa_id
`;

function paraEvento(l: LinhaMarcacao): Evento {
  return {
    chave: `marcacao-${l.id}`,
    tipo: "marcacao",
    titulo: l.titulo,
    rotulo: l.tipo,
    inicio: dataLocal(l.inicio),
    fim: dataLocal(l.fim),
    cor: l.cor,
    marcacaoId: l.id,
    pessoa: l.pessoa,
    pessoaId: l.pessoa_id,
    criadoPor: l.criado_por,
    descricao: l.descricao,
  };
}

/** Marcações que tocam o intervalo [de, ate]. */
export async function marcacoesEntre(de: Date, ate: Date): Promise<Evento[]> {
  const linhas = await sql<LinhaMarcacao[]>`
    ${SELECT_MARCACAO}
    WHERE m.inicio <= ${iso(ate)} AND m.fim >= ${iso(de)}
    ORDER BY m.inicio, m.fim, m.titulo
  `;
  return linhas.map(paraEvento);
}

export async function marcacaoPorId(id: string): Promise<(Evento & { tipoId: number }) | null> {
  const [l] = await sql<LinhaMarcacao[]>`${SELECT_MARCACAO} WHERE m.id = ${id}`;
  return l ? { ...paraEvento(l), tipoId: l.tipo_id } : null;
}

/** Próximos eventos (feriados + marcações em andamento ou futuras), em ordem. */
export async function proximosEventos(hoje: Date, limite: number, comMarcacoes = true): Promise<Evento[]> {
  const ate = new Date(hoje.getFullYear() + 1, 11, 31);
  const marcacoes = comMarcacoes ? await marcacoesEntre(hoje, ate) : [];
  const feriados = feriadosComoEventos([hoje.getFullYear(), hoje.getFullYear() + 1]).filter((f) => f.fim >= hoje);
  return [...feriados, ...marcacoes]
    .sort((a, b) => a.inicio.getTime() - b.inicio.getTime() || (a.tipo === "feriado" ? -1 : 1))
    .slice(0, limite);
}

export interface Dia {
  data: Date;
  doMes: boolean;
  hoje: boolean;
  fimDeSemana: boolean;
  eventos: Evento[];
}

/** Grade do mês em semanas de domingo a sábado. */
export function gradeDoMes(ano: number, mes: number, hoje: Date, eventos: Evento[]): Dia[][] {
  const primeiro = new Date(ano, mes, 1);
  const inicio = new Date(ano, mes, 1 - primeiro.getDay());
  const semanas: Dia[][] = [];
  const cursor = new Date(inicio);
  do {
    const semana: Dia[] = [];
    for (let i = 0; i < 7; i++) {
      const data = new Date(cursor);
      semana.push({
        data,
        doMes: data.getMonth() === mes,
        hoje: iso(data) === iso(hoje),
        fimDeSemana: data.getDay() === 0 || data.getDay() === 6,
        eventos: eventos.filter((e) => e.inicio <= data && e.fim >= data),
      });
      cursor.setDate(cursor.getDate() + 1);
    }
    semanas.push(semana);
  } while (cursor.getMonth() === mes);
  return semanas;
}
