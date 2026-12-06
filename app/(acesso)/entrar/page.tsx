import { Suspense } from "react";
import { redirect } from "next/navigation";
import { existeUsuario } from "@/lib/auth";
import { lerSessao } from "@/lib/sessao";
import { FormularioEntrar } from "@/components/acesso/Formularios";
import { Emblema } from "@/components/Emblema";
import estilos from "../acesso.module.css";

export const metadata = { title: "Entrar · DEVHub" };

export default function PaginaEntrar() {
  return (
    <>
      <Emblema nome="entrar" tamanho={72} className={estilos.emblema} />
      <h1 className={estilos.titulo}>Entrar</h1>
      <p className={estilos.ajuda}>Informe suas credenciais para continuar.</p>
      <Suspense fallback={null}>
        <Entrar />
      </Suspense>
    </>
  );
}

async function Entrar() {
  if (!(await existeUsuario())) redirect("/cadastro");
  if ((await lerSessao())?.mfaOk) redirect("/");
  return <FormularioEntrar />;
}
