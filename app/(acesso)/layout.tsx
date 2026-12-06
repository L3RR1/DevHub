import { Emblema } from "@/components/Emblema";
import estilos from "./acesso.module.css";

export default function LayoutAcesso({ children }: { children: React.ReactNode }) {
  return (
    <div className={estilos.casca}>
      <aside className={estilos.capa} aria-hidden="true">
        <div className={estilos.marca}>
          <Emblema nome="marca" tamanho={34} />
          DEVHub
        </div>

        {/* Composição abstrata: não revela o que existe depois do login. */}
        <div className={estilos.pilha}>
          <span className={estilos.lamina} />
          <span className={estilos.lamina} />
          <span className={estilos.lamina} />
          <span className={estilos.lamina} />
        </div>

        <p className={estilos.lema}>Acesso restrito.</p>
      </aside>

      <main className={estilos.area}>
        <div className={estilos.coluna}>{children}</div>
      </main>
    </div>
  );
}
