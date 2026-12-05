"use client";

// Peças compartilhadas pelas ferramentas. Tudo roda no navegador: nada do que se digita vai ao servidor.

import { useEffect, useRef, useState } from "react";
import { Check, CircleAlert, Copy } from "lucide-react";
import base from "@/components/Interno.module.css";
import estilos from "./Ferramentas.module.css";

/* ---------- Copiar ---------- */

async function copiarTexto(texto: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(texto);
      return true;
    }
  } catch {
    // cai no método antigo abaixo
  }
  // Sem HTTPS a API de área de transferência não existe: usa uma textarea temporária.
  const area = document.createElement("textarea");
  area.value = texto;
  area.setAttribute("readonly", "");
  area.style.position = "fixed";
  area.style.opacity = "0";
  document.body.appendChild(area);
  area.select();
  const ok = document.execCommand("copy");
  area.remove();
  return ok;
}

export function Copiar({ texto, rotulo = "Copiar" }: { texto: string; rotulo?: string }) {
  const [copiado, setCopiado] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  return (
    <button
      type="button"
      className={base.botaoPequeno}
      disabled={!texto}
      onClick={async () => {
        if (await copiarTexto(texto)) {
          setCopiado(true);
          clearTimeout(timer.current);
          timer.current = setTimeout(() => setCopiado(false), 1500);
        }
      }}
    >
      {copiado ? <Check size={15} aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />}
      <span aria-live="polite">{copiado ? "Copiado" : rotulo}</span>
    </button>
  );
}

/* ---------- Mensagens ---------- */

export function Erro({ children }: { children: React.ReactNode }) {
  return (
    <p className={base.erro} role="alert">
      <CircleAlert size={16} aria-hidden="true" />
      <span>{children}</span>
    </p>
  );
}

/* ---------- Alternador de modo ---------- */

export function Segmento<T extends string>({
  nome,
  valor,
  opcoes,
  aoMudar,
  rotulo,
}: {
  nome: string;
  valor: T;
  opcoes: { valor: T; rotulo: string }[];
  aoMudar: (v: T) => void;
  rotulo: string;
}) {
  return (
    <div className={estilos.segmento} role="radiogroup" aria-label={rotulo}>
      {opcoes.map((o) => (
        <label key={o.valor}>
          <input
            type="radio"
            name={nome}
            value={o.valor}
            checked={valor === o.valor}
            onChange={() => aoMudar(o.valor)}
          />
          {o.rotulo}
        </label>
      ))}
    </div>
  );
}

/* ---------- Linha de resultado ---------- */

export function Resultado({ rotulo, valor, copiar = true }: { rotulo: string; valor: string; copiar?: boolean }) {
  return (
    <li className={estilos.resultado}>
      <span>{rotulo}</span>
      <span className={estilos.mono}>{valor}</span>
      {copiar ? <Copiar texto={valor} /> : <span />}
    </li>
  );
}

/* ---------- Base64 com UTF-8 ---------- */

export function paraBase64(texto: string, paraUrl = false): string {
  const bytes = new TextEncoder().encode(texto);
  let binario = "";
  for (const b of bytes) binario += String.fromCharCode(b);
  const s = btoa(binario);
  return paraUrl ? s.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "") : s;
}

/** Decodifica Base64 comum ou de URL. Lança erro se o texto não for Base64 de um UTF-8 válido. */
export function deBase64(texto: string): string {
  let s = texto.replace(/\s+/g, "").replace(/-/g, "+").replace(/_/g, "/");
  if (!/^[A-Za-z0-9+/]*={0,2}$/.test(s)) throw new Error("caracteres inválidos");
  while (s.length % 4) s += "=";
  const binario = atob(s);
  const bytes = Uint8Array.from(binario, (c) => c.charCodeAt(0));
  return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
}

/* ---------- Datas ---------- */

export const FUSO_SP = "America/Sao_Paulo";

export const fmtDataHoraSP = new Intl.DateTimeFormat("pt-BR", {
  timeZone: FUSO_SP,
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h23",
});

const fmtRelativo = new Intl.RelativeTimeFormat("pt-BR", { numeric: "auto" });

/** "há 3 dias", "em 2 horas", "agora". */
export function relativo(d: Date, agora = Date.now()): string {
  const seg = Math.round((d.getTime() - agora) / 1000);
  const abs = Math.abs(seg);
  if (abs < 45) return "agora";
  const unidades: [Intl.RelativeTimeFormatUnit, number][] = [
    ["year", 31_536_000],
    ["month", 2_592_000],
    ["day", 86_400],
    ["hour", 3_600],
    ["minute", 60],
  ];
  for (const [unidade, s] of unidades) {
    if (abs >= s) return fmtRelativo.format(Math.round(seg / s), unidade);
  }
  return fmtRelativo.format(Math.round(seg / 60), "minute");
}

/* ---------- Aleatoriedade ---------- */

/** Inteiro uniforme em [0, n), sem viés de módulo. */
export function aleatorio(n: number): number {
  const limite = Math.floor(0x1_0000_0000 / n) * n;
  const buf = new Uint32Array(1);
  let x: number;
  do {
    crypto.getRandomValues(buf);
    x = buf[0];
  } while (x >= limite);
  return x % n;
}
