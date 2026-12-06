import Link from "next/link";
import { Emblema } from "@/components/Emblema";
import { Casca } from "@/components/Casca";
import estilos from "@/components/Interno.module.css";

export const metadata = { title: "Página não encontrada · DEVHub" };

export default function NaoEncontrada() {
  return (
    <Casca ativo="">
      <main className={estilos.principal}>
        <Emblema nome="nao-encontrado" tamanho={96} className={estilos.emblemaAviso} />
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
