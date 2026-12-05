import Link from "next/link";
import { LogIn, LogOut } from "lucide-react";
import type { Usuario } from "@/lib/auth";
import { sair } from "@/app/(acesso)/acoes";
import estilos from "./Trilho.module.css";

function iniciais(nome: string) {
  const partes = nome.trim().split(/\s+/);
  return ((partes[0]?.[0] ?? "") + (partes.length > 1 ? partes[partes.length - 1][0] : "")).toUpperCase();
}

export function BlocoUsuario({ usuario }: { usuario: Usuario | null }) {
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
      <span className={estilos.avatar} aria-hidden="true">
        {iniciais(usuario.nome)}
      </span>
      <span className={estilos.usuarioTexto}>
        <strong>{usuario.nome}</strong>
        <small>{usuario.perfil}</small>
      </span>
      <form action={sair}>
        <button type="submit" className={estilos.sair} aria-label="Sair do DEVHub" title="Sair">
          <LogOut size={18} aria-hidden="true" />
        </button>
      </form>
    </>
  );
}
