"use client";

// Substitui o layout raiz quando ele próprio falha: precisa trazer <html>, <body> e os estilos globais.
import { useEffect } from "react";
import "./globals.css";
import interno from "@/components/Interno.module.css";
import estilos from "@/components/Erro.module.css";

export default function ErroGeral({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  const codigo = error instanceof Error && "digest" in error ? String(error.digest) : null;

  return (
    <html lang="pt-BR">
      <body>
        <title>Erro · DEVHub</title>
        <main className={estilos.tela}>
          <div className={estilos.cartao} role="alert">
            <h1 className={interno.titulo}>O DEVHub não conseguiu carregar</h1>
            <p className={interno.descricao}>
              Tente de novo em instantes. Se continuar, avise o administrador
              {codigo ? " e passe o código abaixo" : ""}.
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
            </div>
          </div>
        </main>
      </body>
    </html>
  );
}
