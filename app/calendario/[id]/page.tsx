import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { exigirUsuario } from "@/lib/auth";
import { exigirVisualizacao } from "@/lib/permissoes";
import { listarTipos, marcacaoPorId } from "@/lib/calendario";
import { pessoasAtivas } from "@/lib/pessoas";
import { hojeEmSP, iso, quando } from "@/lib/datas";
import { ID_VALIDO } from "@/lib/rankings";
import { Casca } from "@/components/Casca";
import { ExcluirMarcacao, FormularioMarcacao } from "@/components/calendario/Formularios";
import base from "@/components/Interno.module.css";
import estilos from "@/components/calendario/Calendario.module.css";

export const metadata = { title: "Marcação · Calendário · DEVHub" };

type Params = Promise<{ id: string }>;

const fmtLongo = new Intl.DateTimeFormat("pt-BR", { weekday: "long", day: "numeric", month: "long", year: "numeric" });

export default function PaginaMarcacao({ params }: { params: Params }) {
  return (
    <Casca ativo="/calendario">
      <main className={base.principal}>
        <Suspense fallback={<p className={base.descricao}>Carregando…</p>}>
          <Conteudo params={params} />
        </Suspense>
      </main>
    </Casca>
  );
}

async function Conteudo({ params }: { params: Params }) {
  const { usuario: talvez, permissoes } = await exigirVisualizacao("calendario");
  // Detalhes de marcações (nomes, férias) só para quem tem conta.
  const usuario = talvez ?? (await exigirUsuario());
  const { id } = await params;
  if (!ID_VALIDO.test(id)) notFound();
  const m = await marcacaoPorId(id);
  if (!m) notFound();

  const dono = (m.criadoPor === usuario.id || m.pessoaId === usuario.id) && permissoes.calendario.criar;
  const pode = dono || permissoes.calendario.editar;
  const hoje = hojeEmSP();
  const umDia = iso(m.inicio) === iso(m.fim);

  return (
    <>
      <Link href={`/calendario?mes=${iso(m.inicio).slice(0, 7)}`} className={base.voltar}>
        <ChevronLeft size={16} aria-hidden="true" />
        Calendário
      </Link>
      <header className={base.topo}>
        <div>
          <h1 className={base.titulo}>{m.titulo}</h1>
          <div className={estilos.detalhe} style={{ marginTop: "var(--e-2)", marginBottom: 0 }} data-cor={m.cor}>
            <span className={estilos.etiqueta}>{m.rotulo}</span>
            <span className={estilos.periodo}>
              {umDia ? fmtLongo.format(m.inicio) : `${fmtLongo.format(m.inicio)} até ${fmtLongo.format(m.fim)}`} ·{" "}
              {quando(hoje, m.inicio, m.fim)}
            </span>
          </div>
          {m.descricao && <p className={base.descricao}>{m.descricao}</p>}
        </div>
      </header>

      {pode ? (
        <Editar marcacao={m} eu={usuario.id} />
      ) : (
        <p className={base.descricao}>
          Só quem criou a marcação, a pessoa dela ou quem pode editar o calendário consegue alterar.
        </p>
      )}
    </>
  );
}

async function Editar({
  marcacao: m,
  eu,
}: {
  marcacao: NonNullable<Awaited<ReturnType<typeof marcacaoPorId>>>;
  eu: string;
}) {
  const [tipos, pessoas] = await Promise.all([listarTipos(), pessoasAtivas()]);
  return (
    <section aria-labelledby="t-editar">
      <h2 id="t-editar" className={base.oculto}>
        Editar marcação
      </h2>
      <FormularioMarcacao
        tipos={tipos.map((t) => ({ id: t.id, nome: t.nome, porPessoa: t.porPessoa }))}
        pessoas={pessoas}
        eu={eu}
        valores={{
          id: m.marcacaoId,
          tipoId: m.tipoId,
          titulo: m.titulo,
          descricao: m.descricao,
          inicio: iso(m.inicio),
          fim: iso(m.fim),
          pessoaId: m.pessoaId,
        }}
      />
      <div style={{ marginTop: "var(--e-5)", maxWidth: 640 }}>
        <ExcluirMarcacao id={m.marcacaoId!} />
      </div>
    </section>
  );
}
