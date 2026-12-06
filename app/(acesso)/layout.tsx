import estilos from "./acesso.module.css";

export default function LayoutAcesso({ children }: { children: React.ReactNode }) {
  return (
    <div className={estilos.casca}>
      <aside className={estilos.capa} aria-hidden="true">
        <div className={estilos.marca}>
          <svg width="34" height="34" viewBox="0 0 30 30">
            <rect x="4" y="3" width="22" height="24" rx="3" fill="var(--roxo-texto)" transform="rotate(-6 15 15)" />
            <rect x="7.5" y="6.5" width="15" height="17" rx="1.5" fill="none" stroke="var(--trilho)" strokeWidth="1.6" transform="rotate(-6 15 15)" />
            <path d="M11 19.5V10.5h3.2a4.5 4.5 0 0 1 0 9Z" fill="var(--trilho)" transform="rotate(-6 15 15)" />
          </svg>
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
