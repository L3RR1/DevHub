// Formatos compartilhados (pt-BR). Datas de visita vêm do banco como dia puro, à meia-noite UTC.

export const fmtNota = new Intl.NumberFormat("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

export const fmtDiaVisita = new Intl.DateTimeFormat("pt-BR", {
  timeZone: "UTC",
  day: "numeric",
  month: "short",
  year: "numeric",
});

export function plural(n: number, singular: string, pluralTexto: string) {
  return `${n} ${n === 1 ? singular : pluralTexto}`;
}

export function capitalizar(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/** Data de hoje em São Paulo no formato AAAA-MM-DD (para campos de data). */
export function hojeISOemSP(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

const fmtDiaMes = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "short", timeZone: "America/Sao_Paulo" });

/** "agora", "há 12 min", "há 3 h", "ontem", "2 de dez". */
export function haQuanto(d: Date, agora = new Date()): string {
  const min = Math.max(0, Math.round((agora.getTime() - d.getTime()) / 60_000));
  if (min < 1) return "agora";
  if (min < 60) return `há ${min} min`;
  const h = Math.round(min / 60);
  if (h < 24) return `há ${h} h`;
  if (h < 48) return "ontem";
  return fmtDiaMes.format(d).replace(".", "");
}
