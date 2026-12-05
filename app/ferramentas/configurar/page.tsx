import { Suspense } from "react";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { exigirPermissao } from "@/lib/permissoes";
import { ferramentasOcultas } from "@/lib/ferramentasOcultas";
import { Casca } from "@/components/Casca";
import { ConfigurarFerramentas } from "@/components/ferramentas/Configurar";
import base from "@/components/Interno.module.css";

export const metadata = { title: "Escolher ferramentas · DEVHub" };

export default function PaginaConfigurarFerramentas() {
  return (
    <Casca ativo="/ferramentas">
      <main className={base.principal}>
        <Link href="/ferramentas" className={base.voltar}>
          <ChevronLeft size={16} aria-hidden="true" />
          Ferramentas
        </Link>
        <header className={base.topo}>
          <div>
            <h1 className={base.titulo}>Escolher ferramentas</h1>
            <p className={base.descricao}>
              Desmarque o que o time não usa para deixar a caixa de ferramentas mais enxuta. Quem pode configurar
              ainda abre as escondidas pelo endereço direto.
            </p>
          </div>
        </header>
        <Suspense fallback={<p className={base.descricao}>Carregando…</p>}>
          <Conteudo />
        </Suspense>
      </main>
    </Casca>
  );
}

async function Conteudo() {
  await exigirPermissao("ferramentas", "configurar");
  const ocultas = await ferramentasOcultas();
  return <ConfigurarFerramentas ocultas={[...ocultas]} />;
}
