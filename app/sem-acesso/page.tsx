import { Suspense } from "react";
import Link from "next/link";
import { Emblema } from "@/components/Emblema";
import { usuarioOpcional } from "@/lib/auth";
import { Casca } from "@/components/Casca";
import estilos from "@/components/Interno.module.css";

export const metadata = { title: "Sem acesso · DEVHub" };

export default function SemAcesso() {
  return (
    <Casca ativo="">
      <main className={estilos.principal}>
        <Emblema nome="sem-acesso" tamanho={96} className={estilos.emblemaAviso} />
        <h1 className={estilos.titulo} style={{ marginTop: "var(--e-3)" }}>
          Seu perfil não tem acesso a esta página
        </h1>
        <Suspense fallback={null}>
          <Detalhe />
        </Suspense>
      </main>
    </Casca>
  );
}

async function Detalhe() {
  const usuario = await usuarioOpcional();
  return (
    <>
      <p className={estilos.descricao}>
        {usuario
          ? `Você entrou com o perfil ${usuario.perfil}. Se precisar desta página, peça a um administrador para liberar no seu perfil.`
          : "Esta página não é pública. Entre com a sua conta para continuar."}
      </p>
      <p style={{ marginTop: "var(--e-4)" }}>
        <Link href={usuario ? "/" : "/entrar"} className={estilos.botao}>
          {usuario ? "Voltar ao início" : "Entrar"}
        </Link>
      </p>
    </>
  );
}
