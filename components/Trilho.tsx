import Link from "next/link";
import {
  CalendarDays,
  House,
  Newspaper,
  ShieldCheck,
  Trophy,
  Users,
  Wrench,
} from "lucide-react";
import type { ChavePagina } from "@/lib/paginas";
import estilos from "./Trilho.module.css";

const secoes: { href: string; rotulo: string; Icone: typeof House; cor: string; pagina?: ChavePagina }[] = [
  { href: "/", rotulo: "Início", Icone: House, cor: "var(--trilho-texto)" },
  { href: "/rankings", rotulo: "Rankings", Icone: Trophy, cor: "var(--verde-texto)", pagina: "rankings" },
  { href: "/calendario", rotulo: "Calendário", Icone: CalendarDays, cor: "var(--vermelho-texto)", pagina: "calendario" },
  { href: "/noticias", rotulo: "Notícias", Icone: Newspaper, cor: "var(--azul-texto)", pagina: "noticias" },
  { href: "/ferramentas", rotulo: "Ferramentas", Icone: Wrench, cor: "var(--amarelo)", pagina: "ferramentas" },
];

const administracao = [
  { href: "/admin/usuarios", rotulo: "Usuários", Icone: Users },
  { href: "/admin/perfis", rotulo: "Perfis de acesso", Icone: ShieldCheck },
];

interface Props {
  ativo: string;
  /** Páginas que quem navega pode ver. Ausente enquanto a sessão carrega. */
  visiveis?: ChavePagina[];
  /** Usuário logado (o Início só aparece para ele). */
  logado?: boolean;
  administrador?: boolean;
  usuario?: React.ReactNode;
}

export function Trilho({ ativo, visiveis, logado = false, administrador = false, usuario }: Props) {
  const itens = visiveis
    ? secoes.filter((s) => (s.pagina ? visiveis.includes(s.pagina) : logado))
    : [];

  return (
    <nav className={estilos.trilho} aria-label="Navegação principal">
      <Link href="/" className={estilos.marca} aria-label="DEVHub, início">
        <svg width="30" height="30" viewBox="0 0 30 30" aria-hidden="true">
          <rect x="4" y="3" width="22" height="24" rx="3" fill="var(--roxo-texto)" transform="rotate(-6 15 15)" />
          <rect x="7.5" y="6.5" width="15" height="17" rx="1.5" fill="none" stroke="var(--trilho)" strokeWidth="1.6" transform="rotate(-6 15 15)" />
          <path d="M11 19.5V10.5h3.2a4.5 4.5 0 0 1 0 9Z" fill="var(--trilho)" transform="rotate(-6 15 15)" />
        </svg>
        <span>DEVHub</span>
      </Link>

      <ul className={estilos.lista}>
        {itens.map(({ href, rotulo, Icone, cor }) => (
          <li key={href}>
            <Link href={href} className={estilos.item} aria-current={ativo === href ? "page" : undefined}>
              <Icone size={18} strokeWidth={2} color={cor} aria-hidden="true" />
              {rotulo}
            </Link>
          </li>
        ))}
      </ul>

      {administrador && (
        <>
          <p className={estilos.grupo} id="grupo-admin">
            Administração
          </p>
          <ul className={estilos.lista} aria-labelledby="grupo-admin">
            {administracao.map(({ href, rotulo, Icone }) => (
              <li key={href}>
                <Link
                  href={href}
                  className={estilos.item}
                  aria-current={ativo.startsWith(href) ? "page" : undefined}
                >
                  <Icone size={18} strokeWidth={2} aria-hidden="true" />
                  {rotulo}
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}

      <div className={estilos.usuario}>{usuario}</div>
    </nav>
  );
}
