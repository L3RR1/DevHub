import { Suspense } from "react";
import { redirect } from "next/navigation";
import { exigirSessaoPendente } from "@/lib/auth";
import { FormularioVerificacao } from "@/components/acesso/Formularios";
import estilos from "../../acesso.module.css";

export const metadata = { title: "Verificação · DEVHub" };

export default function PaginaVerificacao() {
  return (
    <>
      <h1 className={estilos.titulo}>Confirme que é você</h1>
      <Suspense fallback={null}>
        <Verificacao />
      </Suspense>
    </>
  );
}

async function Verificacao() {
  const { usuario, totpAtivo } = await exigirSessaoPendente();
  if (!totpAtivo) redirect("/configurar-mfa");
  return (
    <>
      <p className={estilos.ajuda}>
        Abra o app autenticador e digite o código do DEVHub para <strong>{usuario.email}</strong>.
      </p>
      <FormularioVerificacao />
    </>
  );
}
