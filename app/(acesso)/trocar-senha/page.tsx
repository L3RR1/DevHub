import { Suspense } from "react";
import { exigirUsuario, SENHA_MINIMO } from "@/lib/auth";
import { FormularioTrocarSenha } from "@/components/acesso/Formularios";
import { Emblema } from "@/components/Emblema";
import estilos from "../acesso.module.css";

export const metadata = { title: "Trocar senha · DEVHub" };

export default function PaginaTrocarSenha() {
  return (
    <Suspense fallback={null}>
      <TrocarSenha />
    </Suspense>
  );
}

async function TrocarSenha() {
  const usuario = await exigirUsuario({ permitirSenhaTemporaria: true });
  return (
    <>
      <Emblema nome="senha" tamanho={72} className={estilos.emblema} />
      <h1 className={estilos.titulo}>{usuario.senhaTemporaria ? "Crie a sua senha" : "Trocar senha"}</h1>
      <p className={estilos.ajuda}>
        {usuario.senhaTemporaria
          ? `Olá, ${usuario.nome.split(" ")[0]}. Você entrou com uma senha temporária; troque por uma só sua para continuar.`
          : "Ao trocar a senha, as suas outras sessões abertas são encerradas."}
      </p>
      <FormularioTrocarSenha pedirAtual={!usuario.senhaTemporaria} senhaMinimo={SENHA_MINIMO} />
    </>
  );
}
