"use client";

import { useState } from "react";
import base from "@/components/Interno.module.css";
import estilos from "./Ferramentas.module.css";
import { Copiar, Erro } from "./Comum";

type Recuo = "2" | "4" | "tab";

/** Traduz o erro do JSON.parse para linha e coluna. */
function explicarErro(texto: string, e: unknown): string {
  const msg = e instanceof Error ? e.message : String(e);
  const informada = msg.match(/position (\d+)/i);
  // Em alguns erros o navegador não diz a posição: aí ela é procurada aqui.
  const posicao = informada ? Number(informada[1]) : posicaoDoErro(texto);
  if (posicao >= texto.length) {
    return "O JSON terminou antes da hora: falta fechar uma chave, colchete ou aspas.";
  }
  if (posicao >= 0) {
    const linhas = texto.slice(0, posicao).split("\n");
    return `JSON inválido na linha ${linhas.length}, coluna ${linhas[linhas.length - 1].length + 1}.`;
  }
  return "JSON inválido.";
}

/** Percorre o texto como JSON e devolve onde ele deixa de ser válido (-1 se não achar o problema). */
function posicaoDoErro(t: string): number {
  let i = 0;
  const espaco = () => {
    while (i < t.length && " \t\n\r".includes(t[i])) i++;
  };
  const falha = (): never => {
    throw i;
  };
  const literal = (p: string) => (t.startsWith(p, i) ? (i += p.length) : falha());
  const texto = () => {
    i++; // aspas de abertura
    while (i < t.length && t[i] !== '"') {
      if (t[i] === "\\") {
        i++;
        if (t[i] === "u") {
          if (!/^[0-9a-fA-F]{4}$/.test(t.slice(i + 1, i + 5))) falha();
          i += 4;
        } else if (!'"\\/bfnrt'.includes(t[i] ?? "")) falha();
      } else if (t.charCodeAt(i) < 0x20) falha();
      i++;
    }
    if (i >= t.length) falha();
    i++;
  };
  const valor = (): void => {
    espaco();
    const c = t[i];
    if (c === "{") {
      i++;
      espaco();
      if (t[i] === "}") return void i++;
      for (;;) {
        espaco();
        if (t[i] !== '"') falha();
        texto();
        espaco();
        if (t[i] !== ":") falha();
        i++;
        valor();
        espaco();
        if (t[i] === ",") i++;
        else if (t[i] === "}") return void i++;
        else falha();
      }
    }
    if (c === "[") {
      i++;
      espaco();
      if (t[i] === "]") return void i++;
      for (;;) {
        valor();
        espaco();
        if (t[i] === ",") i++;
        else if (t[i] === "]") return void i++;
        else falha();
      }
    }
    if (c === '"') return texto();
    if (c === "t") return void literal("true");
    if (c === "f") return void literal("false");
    if (c === "n") return void literal("null");
    const numero = t.slice(i).match(/^-?(0|[1-9]\d*)(\.\d+)?([eE][+-]?\d+)?/);
    if (!numero || !numero[0]) falha();
    i += numero![0].length;
  };
  try {
    valor();
    espaco();
    return i < t.length ? i : -1;
  } catch (pos) {
    return typeof pos === "number" ? pos : -1;
  }
}

export default function Json() {
  const [entrada, setEntrada] = useState("");
  const [saida, setSaida] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [recuo, setRecuo] = useState<Recuo>("2");
  const [ordenar, setOrdenar] = useState(false);

  function processar(minificar: boolean) {
    if (!entrada.trim()) {
      setSaida("");
      setErro(null);
      return;
    }
    try {
      let valor: unknown = JSON.parse(entrada);
      if (ordenar) valor = ordenarChaves(valor);
      const espaco = minificar ? undefined : recuo === "tab" ? "\t" : Number(recuo);
      setSaida(JSON.stringify(valor, null, espaco));
      setErro(null);
    } catch (e) {
      setSaida("");
      setErro(explicarErro(entrada, e));
    }
  }

  return (
    <div className={estilos.ferramenta}>
      <section className={estilos.bloco}>
        <div className={estilos.cabecaBloco}>
          <label htmlFor="json-entrada">JSON de entrada</label>
        </div>
        <textarea
          id="json-entrada"
          className={estilos.area}
          value={entrada}
          onChange={(e) => setEntrada(e.target.value)}
          spellCheck={false}
          placeholder='{"exemplo": true}'
        />
        <div className={estilos.barra}>
          <button type="button" className={base.botao} onClick={() => processar(false)}>
            Formatar
          </button>
          <button type="button" className={base.botaoSecundario} onClick={() => processar(true)}>
            Minificar
          </button>
          <label className={estilos.opcao}>
            Recuo
            <select className={base.entrada} value={recuo} onChange={(e) => setRecuo(e.target.value as Recuo)}>
              <option value="2">2 espaços</option>
              <option value="4">4 espaços</option>
              <option value="tab">Tab</option>
            </select>
          </label>
          <label className={estilos.opcao}>
            <input
              type="checkbox"
              className={base.caixa}
              checked={ordenar}
              onChange={(e) => setOrdenar(e.target.checked)}
            />
            Ordenar chaves
          </label>
        </div>
        {erro && <Erro>{erro}</Erro>}
      </section>

      {saida && (
        <section className={estilos.bloco}>
          <div className={estilos.cabecaBloco}>
            <label htmlFor="json-saida">Resultado</label>
            <Copiar texto={saida} />
          </div>
          <textarea id="json-saida" className={estilos.area} value={saida} readOnly spellCheck={false} />
        </section>
      )}
    </div>
  );
}

function ordenarChaves(valor: unknown): unknown {
  if (Array.isArray(valor)) return valor.map(ordenarChaves);
  if (valor && typeof valor === "object") {
    return Object.fromEntries(
      Object.keys(valor)
        .sort((a, b) => a.localeCompare(b))
        .map((k) => [k, ordenarChaves((valor as Record<string, unknown>)[k])]),
    );
  }
  return valor;
}
