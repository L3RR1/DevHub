import { Suspense } from "react";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { exigirPermissao } from "@/lib/permissoes";
import { listarFontes, listarTemas, type Fonte } from "@/lib/noticias";
import { haQuanto } from "@/lib/formatos";
import { Casca } from "@/components/Casca";
import { CabecalhoTema, LinhaFonte, NovaFonte, NovoTema, type FonteLinha } from "@/components/noticias/Formularios";
import base from "@/components/Interno.module.css";
import estilos from "@/components/noticias/Noticias.module.css";

export const metadata = { title: "Fontes · Notícias · DEVHub" };

export default function PaginaFontes() {
  return (
    <Casca ativo="/noticias">
      <main className={base.principal}>
        <Link href="/noticias" className={base.voltar}>
          <ChevronLeft size={16} aria-hidden="true" />
          Notícias
        </Link>
        <header className={base.topo}>
          <div>
            <h1 className={base.titulo}>Fontes de notícias</h1>
            <p className={base.descricao}>
              Cada fonte é um feed RSS ou Atom. As notícias de todas as fontes ativas são buscadas a cada 15 minutos.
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

function saude(f: Fonte, agora: Date): FonteLinha["saude"] {
  if (!f.ativa) return { estado: "pausada", texto: "Pausada" };
  if (f.ultimoErro) {
    return { estado: "erro", texto: `${f.ultimoErro}${f.falhas > 1 ? ` (${f.falhas} tentativas seguidas)` : ""}` };
  }
  if (!f.verificadaEm) return { estado: "nova", texto: "Ainda não lida" };
  const qtd = `${f.noticias} ${f.noticias === 1 ? "notícia" : "notícias"}`;
  return { estado: "ok", texto: f.ultimaNoticia ? `${qtd} · última ${haQuanto(f.ultimaNoticia, agora)}` : qtd };
}

async function Conteudo() {
  await exigirPermissao("noticias", "configurar");
  const [temas, fontes] = await Promise.all([listarTemas(), listarFontes()]);
  const agora = new Date();
  const opcoes = temas.map((t) => ({ id: t.id, nome: t.nome }));

  return (
    <>
      <section aria-labelledby="t-adicionar" style={{ marginBottom: "var(--e-6)" }}>
        <h2 id="t-adicionar" className={base.oculto}>
          Adicionar fonte
        </h2>
        <NovaFonte temas={opcoes} />
      </section>

      {temas.map((t) => {
        const doTema = fontes.filter((f) => f.temaId === t.id);
        return (
          <section key={t.id} className={base.secao} aria-label={t.nome}>
            <CabecalhoTema tema={t} />
            {doTema.length === 0 ? (
              <p className={base.descricao}>Nenhuma fonte neste tema ainda. Adicione uma acima.</p>
            ) : (
              <div className={base.painel}>
                <ul className={estilos.fontes}>
                  {doTema.map((f) => (
                    <LinhaFonte
                      key={f.id}
                      temas={opcoes}
                      fonte={{ id: f.id, temaId: f.temaId, nome: f.nome, url: f.url, site: f.site, ativa: f.ativa, saude: saude(f, agora) }}
                    />
                  ))}
                </ul>
              </div>
            )}
          </section>
        );
      })}

      <section className={base.secao} aria-labelledby="t-novo-tema">
        <h2 id="t-novo-tema">Novo tema</h2>
        <div style={{ marginTop: "var(--e-4)" }}>
          <NovoTema />
        </div>
      </section>
    </>
  );
}
