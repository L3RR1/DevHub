"use client";

// Cada ferramenta roda só no navegador (gera valores aleatórios e lê a hora local, que não batem com o servidor)
// e é baixada à parte, só quando aberta.

import dynamic from "next/dynamic";
import base from "@/components/Interno.module.css";

const carregando = () => <p className={base.descricao}>Carregando a ferramenta…</p>;

const COMPONENTES: Record<string, React.ComponentType> = {
  json: dynamic(() => import("./Json"), { ssr: false, loading: carregando }),
  jwt: dynamic(() => import("./Jwt"), { ssr: false, loading: carregando }),
  uuid: dynamic(() => import("./Uuid"), { ssr: false, loading: carregando }),
  senha: dynamic(() => import("./Senha"), { ssr: false, loading: carregando }),
  base64: dynamic(() => import("./Base64"), { ssr: false, loading: carregando }),
  url: dynamic(() => import("./Url"), { ssr: false, loading: carregando }),
  timestamp: dynamic(() => import("./Timestamp"), { ssr: false, loading: carregando }),
  hash: dynamic(() => import("./Hash"), { ssr: false, loading: carregando }),
};

export function Ferramenta({ slug }: { slug: string }) {
  const Componente = COMPONENTES[slug];
  return Componente ? <Componente /> : null;
}
