"use client";

import { useState } from "react";
import base from "@/components/Interno.module.css";
import estilos from "./Ferramentas.module.css";
import { Erro, FUSO_SP, Resultado, fmtDataHoraSP, relativo } from "./Comum";

const fmtPartes = new Intl.DateTimeFormat("en-CA", {
  timeZone: FUSO_SP,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h23",
});

/** Data e hora de parede em São Paulo, como "AAAA-MM-DDTHH:MM:SS". */
function paredeSP(d: Date): string {
  const p = Object.fromEntries(fmtPartes.formatToParts(d).map((x) => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}:${p.second}`;
}

function comoUTC(parede: string): number {
  const [data, hora = "00:00:00"] = parede.split("T");
  const [a, m, d] = data.split("-").map(Number);
  const [h, mi, s = 0] = hora.split(":").map(Number);
  return Date.UTC(a, m - 1, d, h, mi, s);
}

/** Converte uma hora de parede de São Paulo em instante, respeitando o horário de verão antigo. */
function deParedeSP(parede: string): Date {
  const alvo = comoUTC(parede);
  let t = alvo + 3 * 3_600_000; // UTC-3 é o palpite inicial
  for (let i = 0; i < 3; i++) {
    const diferenca = alvo - comoUTC(paredeSP(new Date(t)));
    if (diferenca === 0) break;
    t += diferenca;
  }
  return new Date(t);
}

function lerTimestamp(texto: string): { data: Date; emMs: boolean } | null {
  const t = texto.trim();
  if (!/^-?\d+(\.\d+)?$/.test(t)) return null;
  const n = Number(t);
  // Acima de 10^11 só faz sentido em milissegundos (10^11 s fica no ano 5138).
  const emMs = Math.abs(n) >= 1e11;
  const data = new Date(emMs ? n : n * 1000);
  return Number.isNaN(data.getTime()) ? null : { data, emMs };
}

export default function Timestamp() {
  const [timestamp, setTimestamp] = useState(() => String(Math.floor(Date.now() / 1000)));
  const [parede, setParede] = useState(() => paredeSP(new Date()).slice(0, 16));

  const lido = timestamp.trim() ? lerTimestamp(timestamp) : null;
  const instante = parede ? deParedeSP(parede.length === 16 ? `${parede}:00` : parede) : null;

  return (
    <div className={estilos.ferramenta}>
      <section className={estilos.bloco}>
        <h2>De timestamp para data</h2>
        <div className={estilos.barra}>
          <input
            className={`${base.entrada} ${estilos.mono}`}
            style={{ flex: "1 1 220px" }}
            value={timestamp}
            onChange={(e) => setTimestamp(e.target.value)}
            inputMode="numeric"
            aria-label="Timestamp Unix"
            spellCheck={false}
          />
          <button
            type="button"
            className={base.botaoSecundario}
            onClick={() => setTimestamp(String(Math.floor(Date.now() / 1000)))}
          >
            Agora
          </button>
        </div>
        {timestamp.trim() && !lido && <Erro>Digite só números: segundos ou milissegundos desde 1970.</Erro>}
        {lido && (
          <>
            <p className={estilos.nota}>
              Lido como {lido.emMs ? "milissegundos" : "segundos"} · {relativo(lido.data)}
            </p>
            <ul className={estilos.resultados}>
              <Resultado rotulo="São Paulo" valor={fmtDataHoraSP.format(lido.data).replace(",", "")} />
              <Resultado rotulo="UTC (ISO 8601)" valor={lido.data.toISOString()} />
              <Resultado
                rotulo={lido.emMs ? "Em segundos" : "Em milissegundos"}
                valor={String(lido.emMs ? Math.floor(lido.data.getTime() / 1000) : lido.data.getTime())}
              />
            </ul>
          </>
        )}
      </section>

      <section className={estilos.bloco}>
        <h2>De data para timestamp</h2>
        <label className={base.campo}>
          <span>Data e hora em São Paulo</span>
          <input
            type="datetime-local"
            step={1}
            className={base.entrada}
            style={{ maxWidth: 280 }}
            value={parede}
            onChange={(e) => setParede(e.target.value)}
          />
        </label>
        {instante && !Number.isNaN(instante.getTime()) && (
          <ul className={estilos.resultados}>
            <Resultado rotulo="Segundos" valor={String(Math.floor(instante.getTime() / 1000))} />
            <Resultado rotulo="Milissegundos" valor={String(instante.getTime())} />
            <Resultado rotulo="UTC (ISO 8601)" valor={instante.toISOString()} />
          </ul>
        )}
      </section>
    </div>
  );
}
