import { Suspense } from "react";
import { redirect } from "next/navigation";
import { existeUsuario } from "@/lib/auth";
import { lerSessao } from "@/lib/sessao";
import { FormularioEntrar } from "@/components/acesso/Formularios";
import estilos from "../acesso.module.css";

export const metadata = { title: "Entrar · DEVHub" };

export default function PaginaEntrar() {
  return (
    <>
      <h1 className={estilos.titulo}>Entrar no DEVHub</h1>
      <p className={estilos.ajuda}>Use seu e-mail e senha. Depois, confirme com o código do app autenticador.</p>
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
