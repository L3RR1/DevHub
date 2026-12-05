import { Suspense } from "react";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { exigirPermissao } from "@/lib/permissoes";
import { listarTipos } from "@/lib/calendario";
import { pessoasAtivas } from "@/lib/pessoas";
import { hojeEmSP, iso, isoValido } from "@/lib/datas";
import { Casca } from "@/components/Casca";
import { FormularioMarcacao } from "@/components/calendario/Formularios";
import base from "@/components/Interno.module.css";

export const metadata = { title: "Nova marcação · Calendário · DEVHub" };

type Busca = Promise<{ data?: string }>;

export default function PaginaNovaMarcacao({ searchParams }: { searchParams: Busca }) {
  return (
    <Casca ativo="/calendario">
      <main className={base.principal}>
        <Link href="/calendario" className={base.voltar}>
          <ChevronLeft size={16} aria-hidden="true" />
          Calendário
        </Link>
        <header className={base.topo}>
          <div>
            <h1 className={base.titulo}>Nova marcação</h1>
            <p className={base.descricao}>Férias, folgas, eventos: tudo o que o time precisa ver no calendário.</p>
          </div>
        </header>
        <Suspense fallback={<p className={base.descricao}>Carregando…</p>}>
          <Conteudo searchParams={searchParams} />
        </Suspense>
      </main>
    </Casca>
  );
}

async function Conteudo({ searchParams }: { searchParams: Busca }) {
  const usuario = await exigirPermissao("calendario", "criar");
  const { data } = await searchParams;
  const [tipos, pessoas] = await Promise.all([listarTipos(), pessoasAtivas()]);
  const inicio = data && isoValido(data) ? data : iso(hojeEmSP());

  if (tipos.length === 0) {
    return <p className={base.descricao}>Nenhum tipo de marcação existe ainda. Peça a quem configura o calendário.</p>;
  }
  return (
    <FormularioMarcacao
      tipos={tipos.map((t) => ({ id: t.id, nome: t.nome, porPessoa: t.porPessoa }))}
      pessoas={pessoas}
      eu={usuario.id}
      valores={{ inicio }}
    />
  );
}
