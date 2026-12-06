import { Suspense } from "react";
import { redirect } from "next/navigation";
import QRCode from "qrcode";
import { exigirSessaoPendente, prepararTotp } from "@/lib/auth";
import { FormularioAtivarMfa } from "@/components/acesso/Formularios";
import { Emblema } from "@/components/Emblema";
import estilos from "../acesso.module.css";

export const metadata = { title: "Autenticação em duas etapas · DEVHub" };

export default function PaginaConfigurarMfa() {
  return (
    <>
      <Emblema nome="mfa" tamanho={72} className={estilos.emblema} />
      <h1 className={estilos.titulo}>Ative a autenticação em duas etapas</h1>
      <p className={estilos.ajuda}>
        Todo acesso ao DEVHub pede um código do app autenticador, além da senha. Use Google Authenticator, Microsoft
        Authenticator, Authy, 1Password ou outro app compatível.
      </p>
      <Suspense fallback={null}>
        <Configurar />
      </Suspense>
    </>
  );
}

async function Configurar() {
  const { usuario, totpAtivo } = await exigirSessaoPendente();
  if (totpAtivo) redirect("/entrar/verificacao");

  const { uri, chave } = await prepararTotp(usuario);
  const qr = await QRCode.toString(uri, {
    type: "svg",
    margin: 1,
    errorCorrectionLevel: "M",
    color: { dark: "#110f18", light: "#ffffff" },
  });

  return <FormularioAtivarMfa qrSvg={qr} chave={chave} />;
}
