import Link from "next/link";
import { MapPinOff } from "lucide-react";
import { Casca } from "@/components/Casca";
import estilos from "@/components/Interno.module.css";

export const metadata = { title: "Página não encontrada · DEVHub" };

export default function NaoEncontrada() {
  return (
    <Casca ativo="">
      <main className={estilos.principal}>
        <MapPinOff size={32} color="var(--roxo-texto)" aria-hidden="true" />
        <h1 className={estilos.titulo} style={{ marginTop: "var(--e-3)" }}>
          Esta página não existe
        </h1>
        <p className={estilos.descricao}>
          O endereço pode estar errado, ou o que estava aqui foi removido. Confira o link ou volte ao início.
        </p>
        <p style={{ marginTop: "var(--e-4)" }}>
          <Link href="/" className={estilos.botao}>
            Voltar ao início
          </Link>
        </p>
      </main>
    </Casca>
  );
}
