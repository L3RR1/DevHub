"use client";

import { useState } from "react";
import { RefreshCw } from "lucide-react";
import base from "@/components/Interno.module.css";
import estilos from "./Ferramentas.module.css";
import { Copiar, Erro, aleatorio } from "./Comum";

const CONJUNTOS = {
  minusculas: { rotulo: "Minúsculas (a-z)", chars: "abcdefghijklmnopqrstuvwxyz", ambiguos: "l" },
  maiusculas: { rotulo: "Maiúsculas (A-Z)", chars: "ABCDEFGHIJKLMNOPQRSTUVWXYZ", ambiguos: "IO" },
  numeros: { rotulo: "Números (0-9)", chars: "0123456789", ambiguos: "01" },
  simbolos: { rotulo: "Símbolos (!@#…)", chars: "!@#$%&*()-_=+[]{};:,.?/", ambiguos: "" },
} as const;

type Conjunto = keyof typeof CONJUNTOS;

interface Opcoes {
  tamanho: number;
  usar: Record<Conjunto, boolean>;
  semAmbiguos: boolean;
}

function alfabetos(o: Opcoes): string[] {
  return (Object.keys(CONJUNTOS) as Conjunto[])
    .filter((c) => o.usar[c])
    .map((c) => {
      const { chars, ambiguos } = CONJUNTOS[c];
      return o.semAmbiguos ? [...chars].filter((x) => !ambiguos.includes(x)).join("") : chars;
    });
}

/** Sorteia até ter pelo menos um caractere de cada conjunto marcado. */
function gerar(o: Opcoes): string {
  const grupos = alfabetos(o);
  if (grupos.length === 0) return "";
  const todos = grupos.join("");
  for (;;) {
    const s = Array.from({ length: o.tamanho }, () => todos[aleatorio(todos.length)]).join("");
    if (o.tamanho < grupos.length || grupos.every((g) => [...s].some((x) => g.includes(x)))) return s;
  }
}

const inicial: Opcoes = {
  tamanho: 20,
  usar: { minusculas: true, maiusculas: true, numeros: true, simbolos: true },
  semAmbiguos: false,
};

export default function Senha() {
  const [opcoes, setOpcoes] = useState(inicial);
  const [senha, setSenha] = useState(() => gerar(inicial));

  function mudar(novas: Opcoes) {
    setOpcoes(novas);
    setSenha(gerar(novas));
  }

  const tamanhoAlfabeto = alfabetos(opcoes).join("").length;
  const bits = tamanhoAlfabeto ? Math.round(opcoes.tamanho * Math.log2(tamanhoAlfabeto)) : 0;
  const forca = bits >= 100 ? "muito forte" : bits >= 75 ? "forte" : bits >= 50 ? "razoável" : "fraca";

  return (
    <div className={estilos.ferramenta}>
      <section className={estilos.bloco}>
        <div className={estilos.cabecaBloco}>
          <h2>Senha gerada</h2>
          <div className={estilos.barra}>
            <button
              type="button"
              className={base.botaoPequeno}
              onClick={() => setSenha(gerar(opcoes))}
              disabled={!tamanhoAlfabeto}
            >
              <RefreshCw size={15} aria-hidden="true" />
              Gerar outra
            </button>
            <Copiar texto={senha} />
          </div>
        </div>
        {senha ? (
          <p className={estilos.senha} aria-live="polite">
            {senha}
          </p>
        ) : (
          <Erro>Marque pelo menos um tipo de caractere.</Erro>
        )}
        {senha && (
          <p className={estilos.nota}>
            Cerca de {bits} bits de entropia: {forca}.
          </p>
        )}
      </section>

      <section className={estilos.bloco}>
        <h2>Opções</h2>
        <label className={base.campo}>
          <span>Tamanho: {opcoes.tamanho} caracteres</span>
          <input
            type="range"
            className={estilos.faixaNumero}
            min={6}
            max={128}
            value={opcoes.tamanho}
            onChange={(e) => mudar({ ...opcoes, tamanho: Number(e.target.value) })}
          />
        </label>
        <div className={estilos.barra}>
          {(Object.keys(CONJUNTOS) as Conjunto[]).map((c) => (
            <label key={c} className={estilos.opcao}>
              <input
                type="checkbox"
                className={base.caixa}
                checked={opcoes.usar[c]}
                onChange={(e) => mudar({ ...opcoes, usar: { ...opcoes.usar, [c]: e.target.checked } })}
              />
              {CONJUNTOS[c].rotulo}
            </label>
          ))}
        </div>
        <label className={estilos.opcao}>
          <input
            type="checkbox"
            className={base.caixa}
            checked={opcoes.semAmbiguos}
            onChange={(e) => mudar({ ...opcoes, semAmbiguos: e.target.checked })}
          />
          Evitar caracteres parecidos (l, I, O, 0, 1)
        </label>
      </section>
    </div>
  );
}
