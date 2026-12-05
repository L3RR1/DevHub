"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { Check, CircleAlert, Plus, RefreshCw } from "lucide-react";
import {
  adicionarFonte,
  atualizarNoticias,
  criarTema,
  removerFonte,
  removerTema,
  salvarFonte,
  salvarTema,
  type EstadoNoticias,
} from "@/app/noticias/acoes";
import base from "@/components/Interno.module.css";
import estilos from "./Noticias.module.css";

const inicial: EstadoNoticias = {};

function Enviar({
  children,
  icone,
  classe = base.botao,
  pendente = "Salvando…",
}: {
  children: React.ReactNode;
  icone?: React.ReactNode;
  classe?: string;
  pendente?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className={classe} disabled={pending} aria-busy={pending}>
      {icone}
      {pending ? pendente : children}
    </button>
  );
}

function Mensagem({ estado }: { estado: EstadoNoticias }) {
  if (estado.erro) {
    return (
      <p className={base.erro} role="alert">
        <CircleAlert size={16} aria-hidden="true" />
        {estado.erro}
      </p>
    );
  }
  if (estado.ok) {
    return (
      <p className={base.sucesso} role="status">
        <Check size={16} aria-hidden="true" />
        {estado.ok}
      </p>
    );
  }
  return null;
}

/* ---------- Leitura ---------- */

function BotaoAtualizar() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className={base.botaoSecundario} disabled={pending} aria-busy={pending}>
      <RefreshCw size={16} aria-hidden="true" style={pending ? { animation: "girar 900ms linear infinite" } : undefined} />
      {pending ? "Buscando…" : "Atualizar"}
    </button>
  );
}

export function AtualizarAgora() {
  const [estado, acao] = useActionState(atualizarNoticias, inicial);
  return (
    <form action={acao} style={{ display: "contents" }}>
      <BotaoAtualizar />
      <span className={estilos.atualizado} role="status">
        {estado.erro ?? (estado.ok?.startsWith("Já") ? estado.ok : "")}
      </span>
    </form>
  );
}

/* ---------- Fontes ---------- */

interface TemaOpcao {
  id: number;
  nome: string;
}

function EscolherTema({ temas, valor }: { temas: TemaOpcao[]; valor?: number }) {
  return (
    <label className={base.campo}>
      <span>Tema</span>
      <select name="temaId" className={base.entrada} defaultValue={valor ?? temas[0]?.id} required>
        {temas.map((t) => (
          <option key={t.id} value={t.id}>
            {t.nome}
          </option>
        ))}
      </select>
    </label>
  );
}

export function NovaFonte({ temas, temaInicial }: { temas: TemaOpcao[]; temaInicial?: number }) {
  const [estado, acao] = useActionState(adicionarFonte, inicial);
  return (
    <form action={acao} className={base.painel}>
      <div className={estilos.adicionar}>
        <label className={base.campo}>
          <span>Endereço do feed</span>
          <input
            name="url"
            className={base.entrada}
            inputMode="url"
            autoComplete="off"
            spellCheck={false}
            maxLength={500}
            required
            placeholder="https://site.com.br/feed"
          />
        </label>
        <EscolherTema temas={temas} valor={temaInicial} />
        <label className={base.campo}>
          <span>Nome (opcional)</span>
          <input name="nome" className={base.entrada} maxLength={60} placeholder="Usa o nome do feed" />
        </label>
        <Enviar icone={<Plus size={17} aria-hidden="true" />} pendente="Lendo o feed…">
          Adicionar
        </Enviar>
      </div>
      {estado.erro || estado.ok ? (
        <div className={base.formRodapeMensagem}>
          <Mensagem estado={estado} />
        </div>
      ) : (
        <p className={estilos.dica}>
          O feed é lido na hora para conferir se funciona. Muitos sites têm o feed em <code>/feed</code> ou{" "}
          <code>/rss</code>.
        </p>
      )}
    </form>
  );
}

export interface FonteLinha {
  id: number;
  temaId: number;
  nome: string;
  url: string;
  site: string | null;
  ativa: boolean;
  saude: { estado: "ok" | "erro" | "pausada" | "nova"; texto: string };
}

export function LinhaFonte({ fonte, temas }: { fonte: FonteLinha; temas: TemaOpcao[] }) {
  const [estado, acao] = useActionState(salvarFonte, inicial);
  const [estadoRemover, acaoRemover] = useActionState(removerFonte, inicial);
  return (
    <li>
      <form action={acao} className={estilos.fonteLinha}>
        <input type="hidden" name="fonteId" value={fonte.id} />
        <label className={base.campo}>
          <span>Nome</span>
          <input name="nome" className={base.entrada} defaultValue={fonte.nome} maxLength={60} required />
          <span className={estilos.saude} data-estado={fonte.saude.estado}>
            {fonte.saude.texto} ·{" "}
            <a href={fonte.url} target="_blank" rel="noopener noreferrer">
              feed
            </a>
          </span>
        </label>
        <EscolherTema temas={temas} valor={fonte.temaId} />
        <label className={estilos.marcar}>
          <input type="checkbox" name="ativa" className={base.caixa} defaultChecked={fonte.ativa} />
          Ativa
        </label>
        <Enviar classe={base.botaoPequeno} pendente="…">
          Salvar
        </Enviar>
        <button type="submit" formAction={acaoRemover} formNoValidate className={base.botaoPequeno}>
          Remover
        </button>
      </form>
      {(estado.erro || estado.ok || estadoRemover.erro) && (
        <div className={base.formRodapeMensagem}>
          <Mensagem estado={estadoRemover.erro ? estadoRemover : estado} />
        </div>
      )}
    </li>
  );
}

/* ---------- Temas ---------- */

export function CabecalhoTema({ tema }: { tema: { id: number; nome: string; fontes: number } }) {
  const [estado, acao] = useActionState(salvarTema, inicial);
  const [estadoRemover, acaoRemover] = useActionState(removerTema, inicial);
  return (
    <>
      <form action={acao} className={estilos.temaTopo}>
        <input type="hidden" name="temaId" value={tema.id} />
        <label className={base.campo}>
          <span>Tema</span>
          <input name="nome" className={base.entrada} defaultValue={tema.nome} maxLength={30} required />
        </label>
        <Enviar classe={base.botaoPequeno} pendente="…">
          Renomear
        </Enviar>
        <button
          type="submit"
          formAction={acaoRemover}
          formNoValidate
          className={base.botaoPequeno}
          disabled={tema.fontes > 0}
          title={tema.fontes > 0 ? "Mova ou remova as fontes deste tema antes" : "Remover tema"}
        >
          Remover tema
        </button>
      </form>
      {(estado.erro || estado.ok || estadoRemover.erro) && (
        <div style={{ marginBottom: "var(--e-3)" }}>
          <Mensagem estado={estadoRemover.erro ? estadoRemover : estado} />
        </div>
      )}
    </>
  );
}

export function NovoTema() {
  const [estado, acao] = useActionState(criarTema, inicial);
  return (
    <form action={acao} className={base.painel}>
      <div className={estilos.temaTopo} style={{ padding: "var(--e-4)", marginBottom: 0 }}>
        <label className={base.campo}>
          <span>Nome do novo tema</span>
          <input name="nome" className={base.entrada} maxLength={30} required placeholder="Ex.: Segurança, Design" />
        </label>
        <Enviar icone={<Plus size={17} aria-hidden="true" />} pendente="Criando…">
          Criar tema
        </Enviar>
      </div>
      {(estado.erro || estado.ok) && (
        <div className={base.formRodapeMensagem}>
          <Mensagem estado={estado} />
        </div>
      )}
    </form>
  );
}
