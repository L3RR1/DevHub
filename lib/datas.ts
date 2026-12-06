// Datas de calendário tratadas como dia puro (meia-noite local), sem depender do fuso do servidor.

export type Cor = "roxo" | "azul" | "amarelo" | "verde";
export const CORES: Cor[] = ["roxo", "azul", "amarelo", "verde"];
export const NOME_COR: Record<Cor, string> = { roxo: "Violeta", azul: "Anil", amarelo: "Lavanda", verde: "Uva" };

const FUSO_SP = "America/Sao_Paulo";

/** "2026-12-03" → Date à meia-noite local. */
export function dataLocal(valor: string): Date {
  const [a, m, d] = valor.split("-").map(Number);
  return new Date(a, m - 1, d);
}

/** Date → "2026-12-03" (componentes locais). */
export function iso(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** Hoje em São Paulo, como dia puro. */
export function hojeEmSP(): Date {
  const partes = new Intl.DateTimeFormat("en-CA", {
    timeZone: FUSO_SP,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
  return dataLocal(partes);
}

export function diasEntre(de: Date, ate: Date): number {
  return Math.round((ate.getTime() - de.getTime()) / 86_400_000);
}

export const ISO_VALIDO = /^\d{4}-\d{2}-\d{2}$/;

export function isoValido(valor: string): boolean {
  if (!ISO_VALIDO.test(valor)) return false;
  const d = dataLocal(valor);
  return iso(d) === valor;
}

/** "em 8 dias", "hoje", "até 8 de jan" (em andamento)… */
export function quando(hoje: Date, inicio: Date, fim: Date): string {
  const ate = diasEntre(hoje, inicio);
  if (ate > 1) return `em ${ate} dias`;
  if (ate === 1) return "amanhã";
  if (ate === 0) return "hoje";
  const resta = diasEntre(hoje, fim);
  if (resta === 0) return "termina hoje";
  if (resta > 0) return `termina em ${resta} ${resta === 1 ? "dia" : "dias"}`;
  return "já passou";
}
