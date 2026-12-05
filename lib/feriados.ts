export type Esfera = "nacional" | "estadual" | "municipal" | "facultativo";

export interface Feriado {
  data: Date;
  nome: string;
  esfera: Esfera;
}

/** Domingo de Páscoa (algoritmo de Meeus/Jones/Butcher, calendário gregoriano). */
function pascoa(ano: number): Date {
  const a = ano % 19;
  const b = Math.floor(ano / 100);
  const c = ano % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const mes = Math.floor((h + l - 7 * m + 114) / 31);
  const dia = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(ano, mes - 1, dia);
}

function somarDias(base: Date, dias: number): Date {
  const d = new Date(base);
  d.setDate(d.getDate() + dias);
  return d;
}

/** Feriados válidos na cidade de São Paulo: nacionais, estadual (SP) e municipais. */
export function feriadosSPCapital(ano: number): Feriado[] {
  const p = pascoa(ano);
  const fixo = (mes: number, dia: number, nome: string, esfera: Esfera): Feriado => ({
    data: new Date(ano, mes - 1, dia),
    nome,
    esfera,
  });

  const lista: Feriado[] = [
    fixo(1, 1, "Confraternização Universal", "nacional"),
    fixo(1, 25, "Aniversário de São Paulo", "municipal"),
    { data: somarDias(p, -48), nome: "Carnaval (segunda)", esfera: "facultativo" },
    { data: somarDias(p, -47), nome: "Carnaval (terça)", esfera: "facultativo" },
    { data: somarDias(p, -2), nome: "Sexta-feira Santa", esfera: "nacional" },
    fixo(4, 21, "Tiradentes", "nacional"),
    fixo(5, 1, "Dia do Trabalho", "nacional"),
    { data: somarDias(p, 60), nome: "Corpus Christi", esfera: "municipal" },
    fixo(7, 9, "Revolução Constitucionalista", "estadual"),
    fixo(9, 7, "Independência do Brasil", "nacional"),
    fixo(10, 12, "Nossa Senhora Aparecida", "nacional"),
    fixo(11, 2, "Finados", "nacional"),
    fixo(11, 15, "Proclamação da República", "nacional"),
    fixo(11, 20, "Dia da Consciência Negra", "nacional"),
    fixo(12, 25, "Natal", "nacional"),
  ];

  return lista.sort((a, b) => a.data.getTime() - b.data.getTime());
}

function inicioDoDia(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

export function diasAte(hoje: Date, alvo: Date): number {
  const ms = inicioDoDia(alvo).getTime() - inicioDoDia(hoje).getTime();
  return Math.round(ms / 86_400_000);
}

/** Próximos feriados a partir de hoje (inclusive), atravessando a virada do ano. */
export function proximosFeriados(hoje: Date, quantidade: number): Feriado[] {
  const ano = hoje.getFullYear();
  return [...feriadosSPCapital(ano), ...feriadosSPCapital(ano + 1)]
    .filter((f) => diasAte(hoje, f.data) >= 0)
    .slice(0, quantidade);
}
