import { Suspense } from "react";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { exigirPermissao } from "@/lib/permissoes";
import { listarTipos } from "@/lib/calendario";
import { Casca } from "@/components/Casca";
import { LinhaTipo, NovoTipo } from "@/components/calendario/Formularios";
import base from "@/components/Interno.module.css";
import estilos from "@/components/calendario/Calendario.module.css";

export const metadata = { title: "Tipos de marcação · Calendário · DEVHub" };

export default function PaginaTipos() {
  return (
    <Casca ativo="/calendario">
      <main className={base.principal}>
        <Link href="/calendario" className={base.voltar}>
          <ChevronLeft size={16} aria-hidden="true" />
          Calendário
        </Link>
        <header className={base.topo}>
          <div>
            <h1 className={base.titulo}>Tipos de marcação</h1>
            <p className={base.descricao}>
              Cada tipo tem uma cor no calendário. “De uma pessoa” liga a marcação a alguém do time, como as férias de
              cada membro. O tom ameixa é reservado aos feriados.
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
  await exigirPermissao("calendario", "configurar");
  const tipos = await listarTipos();
  return (
    <>
      <div className={base.painel}>
        <ul className={estilos.tipos}>
          {tipos.map((t) => (
            <LinhaTipo key={t.id} tipo={t} />
          ))}
        </ul>
      </div>
      <section className={base.secao} aria-labelledby="t-novo">
        <h2 id="t-novo">Novo tipo</h2>
        <div style={{ marginTop: "var(--e-4)" }}>
          <NovoTipo />
        </div>
      </section>
    </>
  );
}
