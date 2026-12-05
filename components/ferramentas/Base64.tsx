"use client";

import { useState } from "react";
import base from "@/components/Interno.module.css";
import estilos from "./Ferramentas.module.css";
import { Copiar, Erro, Segmento, deBase64, paraBase64 } from "./Comum";

type Modo = "codificar" | "decodificar";

export default function Base64() {
  const [modo, setModo] = useState<Modo>("codificar");
  const [paraUrl, setParaUrl] = useState(false);
  const [entrada, setEntrada] = useState("");

  let saida = "";
  let erro: string | null = null;
  if (entrada) {
    if (modo === "codificar") {
      saida = paraBase64(entrada, paraUrl);
    } else {
      try {
        saida = deBase64(entrada);
      } catch {
        erro = "Isto não é um Base64 válido, ou o conteúdo não é texto (pode ser um arquivo binário).";
      }
    }
  }

  return (
    <div className={estilos.ferramenta}>
      <section className={estilos.bloco}>
        <div className={estilos.barra}>
          <Segmento
            nome="modo"
            rotulo="Direção"
            valor={modo}
            aoMudar={(m) => {
              // Ao trocar a direção, o resultado vira a nova entrada.
              if (saida && !erro) setEntrada(saida);
              setModo(m);
            }}
            opcoes={[
              { valor: "codificar", rotulo: "Codificar" },
              { valor: "decodificar", rotulo: "Decodificar" },
            ]}
          />
          {modo === "codificar" && (
            <label className={estilos.opcao}>
              <input
                type="checkbox"
                className={base.caixa}
                checked={paraUrl}
                onChange={(e) => setParaUrl(e.target.checked)}
              />
              Variante para URL (sem + / =)
            </label>
          )}
        </div>
        <label className={base.campo}>
          <span>{modo === "codificar" ? "Texto" : "Base64"}</span>
          <textarea
            className={estilos.area}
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
            <h2>{modo === "codificar" ? "Base64" : "Texto"}</h2>
            <Copiar texto={saida} />
          </div>
          <textarea className={estilos.area} value={saida} readOnly aria-label="Resultado" spellCheck={false} />
        </section>
      )}
    </div>
  );
}
