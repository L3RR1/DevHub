import { Suspense } from "react";
import Link from "next/link";
import { Settings2 } from "lucide-react";
import { exigirVisualizacao } from "@/lib/permissoes";
import { FERRAMENTAS } from "@/lib/ferramentas";
import { ferramentasOcultas } from "@/lib/ferramentasOcultas";
import { Casca } from "@/components/Casca";
import { Emblema, type NomeEmblema } from "@/components/Emblema";
import base from "@/components/Interno.module.css";
import estilos from "@/components/ferramentas/Ferramentas.module.css";

export const metadata = { title: "Ferramentas · DEVHub" };

export default function PaginaFerramentas() {
  return (
    <Casca ativo="/ferramentas">
      <main className={base.principal}>
        <Suspense fallback={<p className={base.descricao}>Carregando ferramentas…</p>}>
          <Conteudo />
        </Suspense>
      </main>
    </Casca>
  );
}

async function Conteudo() {
  const { permissoes } = await exigirVisualizacao("ferramentas");
  const ocultas = await ferramentasOcultas();
  const visiveis = FERRAMENTAS.filter((f) => !ocultas.has(f.slug));

  return (
    <>
      <header className={base.topo}>
        <div className={base.comEmblema}>
          <Emblema nome="ferramentas" />
          <h1 className={base.titulo}>Ferramentas</h1>
          <p className={base.descricao}>
            Utilitários do dia a dia de desenvolvimento. Tudo roda no seu navegador: o que você cola aqui não vai para o
            servidor.
          </p>
        </div>
        {permissoes.ferramentas.configurar && (
          <Link href="/ferramentas/configurar" className={base.botaoSecundario}>
            <Settings2 size={16} aria-hidden="true" />
            Escolher ferramentas
          </Link>
        )}
      </header>

      <section className={estilos.painelAlbum} aria-labelledby="t-ferramentas">
        <div className={estilos.faixaAmarela}>
          <h2 id="t-ferramentas">Caixa de ferramentas</h2>
          <p className={estilos.contador}>
            <strong>{visiveis.length}</strong> {visiveis.length === 1 ? "ferramenta" : "ferramentas"}
          </p>
        </div>
        {visiveis.length === 0 ? (
          <p className={estilos.vazio}>Nenhuma ferramenta está visível agora.</p>
        ) : (
          <ul className={estilos.grade}>
            {visiveis.map(({ slug, nome, descricao }) => (
              <li key={slug}>
                <Link href={`/ferramentas/${slug}`} className={estilos.figurinha}>
                  <Emblema nome={slug as NomeEmblema} tamanho={48} />
                  <strong>{nome}</strong>
                  <p>{descricao}</p>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
