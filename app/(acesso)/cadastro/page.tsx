import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { existeUsuario, SENHA_MINIMO } from "@/lib/auth";
import { lerSessao } from "@/lib/sessao";
import { FormularioCadastro } from "@/components/acesso/Formularios";
import { Emblema } from "@/components/Emblema";
import estilos from "../acesso.module.css";

export const metadata = { title: "Criar conta · DEVHub" };

export default function PaginaCadastro() {
  return (
    <Suspense fallback={<p className={estilos.ajuda}>Carregando…</p>}>
      <Cadastro />
    </Suspense>
  );
}

async function Cadastro() {
  if ((await lerSessao())?.mfaOk) redirect("/");

  if (await existeUsuario()) {
    return (
      <>
        <h1 className={estilos.titulo}>Cadastro fechado</h1>
        <p className={estilos.ajuda}>
          O DEVHub já tem um administrador. Novas contas são criadas por ele, em Usuários.
        </p>
        <Link href="/entrar" className={estilos.link}>
          Ir para o login
        </Link>
      </>
    );
  }

  return (
    <>
      <Emblema nome="conta" tamanho={72} className={estilos.emblema} />
      <h1 className={estilos.titulo}>Criar o primeiro acesso</h1>
      <p className={estilos.ajuda}>
        Esta conta será a de administrador. Depois dela, o cadastro aberto se fecha e as próximas contas são criadas
        por você.
      </p>
      <FormularioCadastro senhaMinimo={SENHA_MINIMO} />
    </>
  );
}
