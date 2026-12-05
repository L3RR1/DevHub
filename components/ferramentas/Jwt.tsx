"use client";

import { useState } from "react";
import base from "@/components/Interno.module.css";
import estilos from "./Ferramentas.module.css";
import { Copiar, Erro, deBase64, fmtDataHoraSP, relativo } from "./Comum";

interface Decodificado {
  cabecalho: string;
  conteudo: string;
  datas: { rotulo: string; data: Date; nota: string; ruim: boolean }[];
}

function decodificar(token: string): Decodificado | string {
  const partes = token.trim().replace(/^Bearer\s+/i, "").split(".");
  if (partes.length !== 3 && partes.length !== 2) {
    return "Um JWT tem três partes separadas por ponto: cabeçalho.conteúdo.assinatura.";
  }
  let cabecalho: unknown;
  let conteudo: unknown;
  try {
    cabecalho = JSON.parse(deBase64(partes[0]));
  } catch {
    return "Não foi possível ler o cabeçalho (primeira parte do token).";
  }
  try {
    conteudo = JSON.parse(deBase64(partes[1]));
  } catch {
    return "Não foi possível ler o conteúdo (segunda parte do token). Ele pode estar criptografado (JWE).";
  }

  const agora = Date.now();
  const datas: Decodificado["datas"] = [];
  if (conteudo && typeof conteudo === "object") {
    const c = conteudo as Record<string, unknown>;
    const campos: [string, string][] = [
      ["iat", "Emitido em (iat)"],
      ["nbf", "Válido a partir de (nbf)"],
      ["exp", "Expira em (exp)"],
    ];
    for (const [chave, rotulo] of campos) {
      if (typeof c[chave] !== "number") continue;
      const data = new Date((c[chave] as number) * 1000);
      let nota = relativo(data, agora);
      let ruim = false;
      if (chave === "exp" && data.getTime() <= agora) {
        nota = `expirado ${nota}`;
        ruim = true;
      } else if (chave === "nbf" && data.getTime() > agora) {
        nota = `ainda não vale (${nota})`;
        ruim = true;
      }
      datas.push({ rotulo, data, nota, ruim });
    }
  }
  return {
    cabecalho: JSON.stringify(cabecalho, null, 2),
    conteudo: JSON.stringify(conteudo, null, 2),
    datas,
  };
}

export default function Jwt() {
  const [token, setToken] = useState("");
  const resultado = token.trim() ? decodificar(token) : null;

  return (
    <div className={estilos.ferramenta}>
      <section className={estilos.bloco}>
        <div className={estilos.cabecaBloco}>
          <label htmlFor="jwt-token">Token</label>
        </div>
        <textarea
          id="jwt-token"
          className={`${estilos.area} ${estilos.areaBaixa}`}
          value={token}
          onChange={(e) => setToken(e.target.value)}
          spellCheck={false}
          placeholder="eyJhbGciOi…"
        />
        <p className={estilos.nota}>
          O token é lido só no seu navegador e nada é enviado ao servidor. A assinatura não é conferida: não use esta
          tela para decidir se um token é confiável.
        </p>
        {typeof resultado === "string" && <Erro>{resultado}</Erro>}
      </section>

      {resultado && typeof resultado !== "string" && (
        <>
          {resultado.datas.length > 0 && (
            <section className={estilos.bloco}>
              <h2>Validade</h2>
              <ul className={estilos.resultados}>
                {resultado.datas.map((d) => (
                  <li key={d.rotulo} className={estilos.resultado}>
                    <span>{d.rotulo}</span>
                    <span>{fmtDataHoraSP.format(d.data).replace(",", "")}</span>
                    <span className={d.ruim ? estilos.statusRuim : estilos.statusOk}>{d.nota}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}
          <section className={estilos.bloco}>
            <div className={estilos.cabecaBloco}>
              <h2>Cabeçalho</h2>
              <Copiar texto={resultado.cabecalho} />
            </div>
            <textarea
              className={`${estilos.area} ${estilos.areaBaixa}`}
              value={resultado.cabecalho}
              readOnly
              aria-label="Cabeçalho decodificado"
            />
          </section>
          <section className={estilos.bloco}>
            <div className={estilos.cabecaBloco}>
              <h2>Conteúdo</h2>
              <Copiar texto={resultado.conteudo} />
            </div>
            <textarea
              className={estilos.area}
              value={resultado.conteudo}
              readOnly
              aria-label="Conteúdo decodificado"
            />
          </section>
        </>
      )}
      {!token.trim() && <p className={base.descricao}>Cole um token para ver o que tem dentro.</p>}
    </div>
  );
}
