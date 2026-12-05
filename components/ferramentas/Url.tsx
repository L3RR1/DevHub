"use client";

import { useState } from "react";
import base from "@/components/Interno.module.css";
import estilos from "./Ferramentas.module.css";
import { Copiar, Erro, Resultado, Segmento } from "./Comum";

type Modo = "codificar" | "decodificar";

function partesDoLink(texto: string): URL | null {
  const t = texto.trim();
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(t)) return null;
  try {
    return new URL(t);
  } catch {
    return null;
  }
}

export default function Url() {
  const [modo, setModo] = useState<Modo>("codificar");
  const [entrada, setEntrada] = useState("");

  let saida = "";
  let erro: string | null = null;
  if (entrada) {
    try {
      saida = modo === "codificar" ? encodeURIComponent(entrada) : decodeURIComponent(entrada.replace(/\+/g, " "));
    } catch {
      erro = "Há uma sequência % inválida no texto (por exemplo, um % sem os dois dígitos depois).";
    }
  }
  const link = partesDoLink(modo === "decodificar" && saida ? saida : entrada);
  const parametros = link ? [...link.searchParams.entries()] : [];

  return (
    <div className={estilos.ferramenta}>
      <section className={estilos.bloco}>
        <Segmento
          nome="modo"
          rotulo="Direção"
          valor={modo}
          aoMudar={(m) => {
            if (saida && !erro) setEntrada(saida);
            setModo(m);
          }}
          opcoes={[
            { valor: "codificar", rotulo: "Codificar" },
            { valor: "decodificar", rotulo: "Decodificar" },
          ]}
        />
        <label className={base.campo}>
          <span>{modo === "codificar" ? "Texto" : "Texto codificado"}</span>
          <textarea
            className={`${estilos.area} ${estilos.areaBaixa}`}
            value={entrada}
            onChange={(e) => setEntrada(e.target.value)}
            spellCheck={false}
          />
        </label>
        {erro && <Erro>{erro}</Erro>}
      </section>

      {saida && (
        <section className={estilos.bloco}>
          <div className={estilos.cabecaBloco}>
            <h2>Resultado</h2>
            <Copiar texto={saida} />
          </div>
          <textarea
            className={`${estilos.area} ${estilos.areaBaixa}`}
            value={saida}
            readOnly
            aria-label="Resultado"
            spellCheck={false}
          />
        </section>
      )}

      {link && (
        <section className={estilos.bloco}>
          <h2>Partes do link</h2>
          <ul className={estilos.resultados}>
            <Resultado rotulo="Origem" valor={link.origin} />
            <Resultado rotulo="Caminho" valor={decodeURIComponentSeguro(link.pathname)} />
            {link.hash && <Resultado rotulo="Âncora" valor={link.hash} />}
            {parametros.map(([chave, valor], i) => (
              <Resultado key={`${chave}-${i}`} rotulo={chave} valor={valor} />
            ))}
          </ul>
          {parametros.length === 0 && <p className={estilos.nota}>O link não tem parâmetros.</p>}
        </section>
      )}
    </div>
  );
}

function decodeURIComponentSeguro(s: string) {
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
}
