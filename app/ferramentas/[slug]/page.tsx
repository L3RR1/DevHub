import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { exigirVisualizacao } from "@/lib/permissoes";
import { ferramentaPorSlug } from "@/lib/ferramentas";
import { ferramentasOcultas } from "@/lib/ferramentasOcultas";
import { Casca } from "@/components/Casca";
import { Ferramenta } from "@/components/ferramentas/Ferramenta";
import { Emblema, type NomeEmblema } from "@/components/Emblema";
import base from "@/components/Interno.module.css";

export async function generateMetadata({ params }: PageProps<"/ferramentas/[slug]">) {
  const ferramenta = ferramentaPorSlug((await params).slug);
  return { title: ferramenta ? `${ferramenta.nome} · Ferramentas · DEVHub` : "Ferramentas · DEVHub" };
}

export default function PaginaFerramenta({ params }: PageProps<"/ferramentas/[slug]">) {
  return (
    <Casca ativo="/ferramentas">
      <main className={base.principal}>
        <Link href="/ferramentas" className={base.voltar}>
          <ChevronLeft size={16} aria-hidden="true" />
          Ferramentas
        </Link>
        <Suspense fallback={<p className={base.descricao}>Carregando…</p>}>
          <Conteudo params={params} />
        </Suspense>
      </main>
    </Casca>
  );
}

async function Conteudo({ params }: { params: Promise<{ slug: string }> }) {
  const { permissoes } = await exigirVisualizacao("ferramentas");
  const ferramenta = ferramentaPorSlug((await params).slug);
  if (!ferramenta) notFound();
  // Escondida pelo time: só quem configura ainda abre (para conferir antes de mostrar de novo).
  const oculta = (await ferramentasOcultas()).has(ferramenta.slug);
  if (oculta && !permissoes.ferramentas.configurar) notFound();

  return (
    <>
      <header className={base.topo}>
        <div className={base.comEmblema}>
          <Emblema nome={ferramenta.slug as NomeEmblema} />
          <h1 className={base.titulo}>{ferramenta.nome}</h1>
          <p className={base.descricao}>
            {ferramenta.descricao}
            {oculta && " Esta ferramenta está escondida do time."}
          </p>
        </div>
      </header>
      <Ferramenta slug={ferramenta.slug} />
    </>
  );
}
