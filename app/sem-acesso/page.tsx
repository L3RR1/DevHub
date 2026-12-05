import { Suspense } from "react";
import Link from "next/link";
import { ShieldOff } from "lucide-react";
import { usuarioOpcional } from "@/lib/auth";
import { Casca } from "@/components/Casca";
import estilos from "@/components/Interno.module.css";

export const metadata = { title: "Sem acesso · DEVHub" };

export default function SemAcesso() {
  return (
    <Casca ativo="">
      <main className={estilos.principal}>
        <ShieldOff size={32} color="var(--roxo-texto)" aria-hidden="true" />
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
