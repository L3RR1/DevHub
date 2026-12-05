import type { Noticia } from "@/lib/noticias";
import { haQuanto } from "@/lib/formatos";
import { Imagem } from "./Imagem";
import estilos from "./Noticias.module.css";

function Meta({ n, agora }: { n: Noticia; agora: Date }) {
  return (
    <span className={estilos.meta}>
      <span className={estilos.fonte}>{n.fonte}</span>
      <time dateTime={n.publicadaEm.toISOString()}>{haQuanto(n.publicadaEm, agora)}</time>
      {n.idioma && n.idioma !== "pt" && (
        <abbr className={estilos.idioma} title={n.idioma === "en" ? "Em inglês" : "Em espanhol"}>
          {n.idioma.toUpperCase()}
        </abbr>
      )}
    </span>
  );
}

const externo = { target: "_blank", rel: "noopener noreferrer" } as const;

export function ItemNoticia({ n, agora, imagem = true }: { n: Noticia; agora: Date; imagem?: boolean }) {
  return (
    <li className={estilos.item}>
      <div className={estilos.itemTexto}>
        <a href={n.link} className={estilos.titulo} {...externo}>
          {n.titulo}
        </a>
        {n.resumo && <p className={estilos.resumo}>{n.resumo}</p>}
        <Meta n={n} agora={agora} />
      </div>
      {imagem && n.imagem && (
        <Imagem src={n.imagem} className={estilos.miniatura} largura={120} altura={80} />
      )}
    </li>
  );
}

export function Manchete({ n, agora }: { n: Noticia; agora: Date }) {
  return (
    <article className={estilos.manchete}>
      {n.imagem && (
        <a href={n.link} tabIndex={-1} aria-hidden="true" {...externo}>
          <Imagem src={n.imagem} className={estilos.mancheteImagem} />
        </a>
      )}
      <h3 className={estilos.mancheteTitulo}>
        <a href={n.link} {...externo}>
          {n.titulo}
        </a>
      </h3>
      {n.resumo && <p className={estilos.resumo}>{n.resumo}</p>}
      <Meta n={n} agora={agora} />
    </article>
  );
}
