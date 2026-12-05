import Link from "next/link";
import { LogIn, LogOut } from "lucide-react";
import type { Usuario } from "@/lib/auth";
import { sair } from "@/app/(acesso)/acoes";
import { Avatar } from "./Avatar";
import estilos from "./Trilho.module.css";

export function BlocoUsuario({ usuario, ativo }: { usuario: Usuario | null; ativo?: string }) {
  if (!usuario) {
    return (
      <Link href="/entrar" className={estilos.entrar}>
        <LogIn size={17} aria-hidden="true" />
        Entrar
      </Link>
    );
  }
  return (
    <>
      <Link
        href="/conta"
        className={estilos.conta}
        title="Minha conta"
        aria-current={ativo === "/conta" ? "page" : undefined}
      >
        <Avatar usuarioId={usuario.id} nome={usuario.nome} fotoVersao={usuario.fotoVersao} />
        <span className={estilos.usuarioTexto}>
          <strong>{usuario.nome}</strong>
          <small>{usuario.perfil}</small>
        </span>
        <span className={estilos.oculto}>Minha conta</span>
      </Link>
      <form action={sair}>
        <button type="submit" className={estilos.sair} aria-label="Sair do DEVHub" title="Sair">
          <LogOut size={18} aria-hidden="true" />
        </button>
      </form>
    </>
  );
}
