"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { Check, CircleAlert, Save } from "lucide-react";
import { salvarVisiveis, type EstadoFerramentas } from "@/app/ferramentas/acoes";
import { FERRAMENTAS } from "@/lib/ferramentas";
import base from "@/components/Interno.module.css";
import estilos from "./Ferramentas.module.css";

function Salvar() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className={base.botao} disabled={pending} aria-busy={pending}>
      <Save size={16} aria-hidden="true" />
      {pending ? "Salvando…" : "Salvar"}
    </button>
  );
}

export function ConfigurarFerramentas({ ocultas }: { ocultas: string[] }) {
  const [estado, acao] = useActionState<EstadoFerramentas, FormData>(salvarVisiveis, {});

  return (
    <form action={acao}>
      <div className={base.painel}>
        <ul className={estilos.listaConfig}>
          {FERRAMENTAS.map(({ slug, nome, descricao, Icone }) => (
            <li key={slug} className={estilos.itemConfig}>
              <label>
                <input
                  type="checkbox"
                  className={base.caixa}
                  name={`visivel:${slug}`}
                  defaultChecked={!ocultas.includes(slug)}
                />
                <span className={estilos.numero}>
                  <Icone size={18} aria-hidden="true" />
                </span>
                <span>
                  <strong>{nome}</strong>
                  <small>{descricao}</small>
                </span>
              </label>
            </li>
          ))}
        </ul>
      </div>
      <div className={base.rodapeForm}>
        {estado.erro && (
          <p className={base.erro} role="alert">
            <CircleAlert size={16} aria-hidden="true" />
            {estado.erro}
          </p>
        )}
        {estado.ok && (
          <p className={base.sucesso} role="status">
            <Check size={16} aria-hidden="true" />
            {estado.ok}
          </p>
        )}
        <Salvar />
      </div>
    </form>
  );
}
