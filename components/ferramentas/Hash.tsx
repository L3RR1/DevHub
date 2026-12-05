"use client";

import { useRef, useState } from "react";
import base from "@/components/Interno.module.css";
import estilos from "./Ferramentas.module.css";
import { Erro, Resultado } from "./Comum";

const ALGORITMOS = ["SHA-1", "SHA-256", "SHA-384", "SHA-512"] as const;
type Algoritmo = (typeof ALGORITMOS)[number];

async function calcular(texto: string): Promise<Record<Algoritmo, string>> {
  const bytes = new TextEncoder().encode(texto);
  const pares = await Promise.all(
    ALGORITMOS.map(async (a) => {
      const digest = new Uint8Array(await crypto.subtle.digest(a, bytes));
      return [a, Array.from(digest, (b) => b.toString(16).padStart(2, "0")).join("")] as const;
    }),
  );
  return Object.fromEntries(pares) as Record<Algoritmo, string>;
}

export default function Hash() {
  const [texto, setTexto] = useState("");
  const [hashes, setHashes] = useState<Record<Algoritmo, string> | null>(null);
  const [maiusculas, setMaiusculas] = useState(false);
  const pedido = useRef(0);
  // crypto.subtle só existe em HTTPS (ou em localhost).
  const disponivel = typeof crypto !== "undefined" && !!crypto.subtle;

  async function mudar(novo: string) {
    setTexto(novo);
    const meu = ++pedido.current;
    const resultado = await calcular(novo);
    if (meu === pedido.current) setHashes(resultado);
  }

  if (!disponivel) {
    return (
      <div className={estilos.ferramenta}>
        <Erro>O navegador só calcula hash em conexões seguras. Abra o DEVHub por HTTPS para usar esta ferramenta.</Erro>
      </div>
    );
  }

  return (
    <div className={estilos.ferramenta}>
      <section className={estilos.bloco}>
        <label className={base.campo}>
          <span>Texto</span>
          <textarea
            className={estilos.area}
            value={texto}
            onChange={(e) => mudar(e.target.value)}
            spellCheck={false}
          />
        </label>
        <p className={estilos.nota}>O texto é codificado em UTF-8. O cálculo acontece só no seu navegador.</p>
      </section>

      {hashes && (
        <section className={estilos.bloco}>
          <div className={estilos.cabecaBloco}>
            <h2>Hashes {texto ? "" : "do texto vazio"}</h2>
            <label className={estilos.opcao}>
              <input
                type="checkbox"
                className={base.caixa}
                checked={maiusculas}
                onChange={(e) => setMaiusculas(e.target.checked)}
              />
              Maiúsculas
            </label>
          </div>
          <ul className={estilos.resultados}>
            {ALGORITMOS.map((a) => (
              <Resultado key={a} rotulo={a} valor={maiusculas ? hashes[a].toUpperCase() : hashes[a]} />
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
