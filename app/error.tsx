"use client";

import { useEffect } from "react";
import { TriangleAlert } from "lucide-react";
import interno from "@/components/Interno.module.css";
import estilos from "@/components/Erro.module.css";

export default function Erro({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  const codigo = error instanceof Error && "digest" in error ? String(error.digest) : null;

  return (
    <main className={estilos.tela}>
      <div className={estilos.cartao} role="alert">
        <TriangleAlert size={32} color="var(--amarelo-texto)" aria-hidden="true" />
        <h1 className={interno.titulo} style={{ marginTop: "var(--e-3)" }}>
          Algo deu errado ao abrir esta página
        </h1>
        <p className={interno.descricao}>
          Pode ser uma falha passageira, como o banco de dados fora do ar. Tente de novo; se continuar, avise o
          administrador{codigo ? " e passe o código abaixo" : ""}.
        </p>
        {codigo && (
          <p className={estilos.codigo}>
            Código do erro: <code>{codigo}</code>
          </p>
        )}
        <div className={estilos.acoes}>
          <button type="button" className={interno.botao} onClick={() => retry()}>
            Tentar de novo
          </button>
          {/* <a> em vez de <Link>: força um carregamento completo, que não depende do estado quebrado. */}
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
          <a href="/" className={interno.botaoSecundario}>
            Voltar ao início
          </a>
        </div>
      </div>
    </main>
  );
}
