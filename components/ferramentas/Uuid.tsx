"use client";

import { useState } from "react";
import { RefreshCw } from "lucide-react";
import base from "@/components/Interno.module.css";
import estilos from "./Ferramentas.module.css";
import { Copiar } from "./Comum";

/** UUID v4 com getRandomValues (crypto.randomUUID só existe em HTTPS). */
function uuidV4(): string {
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  const h = Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

function gerar(qtd: number) {
  return Array.from({ length: qtd }, uuidV4);
}

export default function Uuid() {
  const [quantidade, setQuantidade] = useState(1);
  const [maiusculas, setMaiusculas] = useState(false);
  const [semHifen, setSemHifen] = useState(false);
  const [lista, setLista] = useState(() => gerar(1));

  const formatados = lista.map((u) => {
    let s = semHifen ? u.replace(/-/g, "") : u;
    if (maiusculas) s = s.toUpperCase();
    return s;
  });

  return (
    <div className={estilos.ferramenta}>
      <section className={estilos.bloco}>
        <div className={estilos.barra}>
          <label className={estilos.opcao}>
            Quantidade
            <input
              type="number"
              className={base.entrada}
              style={{ width: 88 }}
              min={1}
              max={100}
              value={quantidade}
              onChange={(e) => {
                const n = Math.min(100, Math.max(1, Math.floor(Number(e.target.value)) || 1));
                setQuantidade(n);
                setLista(gerar(n));
              }}
            />
          </label>
          <label className={estilos.opcao}>
            <input
              type="checkbox"
              className={base.caixa}
              checked={maiusculas}
              onChange={(e) => setMaiusculas(e.target.checked)}
            />
            Maiúsculas
          </label>
          <label className={estilos.opcao}>
            <input
              type="checkbox"
              className={base.caixa}
              checked={semHifen}
              onChange={(e) => setSemHifen(e.target.checked)}
            />
            Sem hífens
          </label>
          <button type="button" className={base.botao} onClick={() => setLista(gerar(quantidade))}>
            <RefreshCw size={16} aria-hidden="true" />
            Gerar de novo
          </button>
        </div>
      </section>

      <section className={estilos.bloco}>
        <div className={estilos.cabecaBloco}>
          <h2>{formatados.length === 1 ? "UUID" : `${formatados.length} UUIDs`}</h2>
          <Copiar texto={formatados.join("\n")} rotulo={formatados.length === 1 ? "Copiar" : "Copiar todos"} />
        </div>
        {formatados.length === 1 ? (
          <p className={estilos.senha}>{formatados[0]}</p>
        ) : (
          <textarea
            className={estilos.area}
            style={{ minHeight: Math.min(400, 40 + formatados.length * 22) }}
            value={formatados.join("\n")}
            readOnly
            aria-label="UUIDs gerados"
          />
        )}
      </section>
    </div>
  );
}
