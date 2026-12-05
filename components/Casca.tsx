import { Suspense } from "react";
import { acessoAtual } from "@/lib/permissoes";
import { PAGINAS } from "@/lib/paginas";
import { Trilho } from "./Trilho";
import { BlocoUsuario } from "./BlocoUsuario";
import estilos from "./Casca.module.css";

/** Estrutura das páginas internas: trilho (filtrado pelo perfil) + conteúdo. */
export function Casca({ ativo, children }: { ativo: string; children: React.ReactNode }) {
  return (
    <div className={estilos.casca}>
      <Suspense fallback={<Trilho ativo={ativo} />}>
        <TrilhoDaSessao ativo={ativo} />
      </Suspense>
      {children}
    </div>
  );
}

async function TrilhoDaSessao({ ativo }: { ativo: string }) {
  const { usuario, permissoes } = await acessoAtual();
  return (
    <Trilho
      ativo={ativo}
      visiveis={PAGINAS.filter((p) => permissoes[p.chave].ver).map((p) => p.chave)}
      logado={!!usuario}
      administrador={usuario?.administrador}
      usuario={<BlocoUsuario usuario={usuario} ativo={ativo} />}
    />
  );
}
