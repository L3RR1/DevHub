"use client";

import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import { CalendarPlus, Check, CircleAlert, Plus, Save, Trash2 } from "lucide-react";
import {
  criarMarcacao,
  criarTipo,
  editarMarcacao,
  excluirMarcacao,
  excluirTipo,
  salvarTipo,
  type EstadoCalendario,
} from "@/app/calendario/acoes";
import { CORES, NOME_COR, type Cor } from "@/lib/datas";
import base from "@/components/Interno.module.css";
import rk from "@/components/rankings/Rankings.module.css";
import estilos from "./Calendario.module.css";

const inicial: EstadoCalendario = {};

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

function Mensagem({ estado }: { estado: EstadoCalendario }) {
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

/* ---------- Marcação ---------- */

interface TipoOpcao {
  id: number;
  nome: string;
  porPessoa: boolean;
}

interface Pessoa {
  id: string;
  nome: string;
}

interface ValoresMarcacao {
  id?: string;
  tipoId?: number;
  titulo?: string;
  descricao?: string;
  inicio: string;
  fim?: string;
  pessoaId?: string | null;
}

export function FormularioMarcacao({
  tipos,
  pessoas,
  eu,
  valores,
}: {
  tipos: TipoOpcao[];
  pessoas: Pessoa[];
  eu: string;
  valores: ValoresMarcacao;
}) {
  const editando = !!valores.id;
  const [estado, acao] = useActionState(editando ? editarMarcacao : criarMarcacao, inicial);
  const [tipoId, setTipoId] = useState<number>(valores.tipoId ?? tipos[0]?.id);
  const [inicio, setInicio] = useState(valores.inicio);
  const [fim, setFim] = useState(valores.fim ?? valores.inicio);
  const tipo = tipos.find((t) => t.id === tipoId);

  return (
    <form action={acao} className={`${base.painel} ${rk.formCartao}`}>
      {valores.id && <input type="hidden" name="marcacaoId" value={valores.id} />}
      <Mensagem estado={estado} />

      <label className={base.campo}>
        <span>Tipo</span>
        <select
          name="tipoId"
          className={base.entrada}
          value={tipoId}
          onChange={(e) => setTipoId(Number(e.target.value))}
        >
          {tipos.map((t) => (
            <option key={t.id} value={t.id}>
              {t.nome}
            </option>
          ))}
        </select>
      </label>

      {tipo?.porPessoa && (
        <label className={base.campo}>
          <span>De quem</span>
          <select name="pessoaId" className={base.entrada} defaultValue={valores.pessoaId ?? eu}>
            {pessoas.map((p) => (
              <option key={p.id} value={p.id}>
                {p.id === eu ? `${p.nome} (você)` : p.nome}
              </option>
            ))}
          </select>
        </label>
      )}

      <label className={base.campo}>
        <span>Título</span>
        <input
          name="titulo"
          className={base.entrada}
          defaultValue={valores.titulo}
          maxLength={80}
          required={!tipo?.porPessoa}
          placeholder={tipo?.porPessoa ? `Se ficar vazio: “${tipo.nome} de …”` : "Ex.: Confraternização do time"}
        />
      </label>

      <div className={rk.duasColunas} style={{ gridTemplateColumns: "1fr 1fr" }}>
        <label className={base.campo}>
          <span>Início</span>
          <input
            name="inicio"
            type="date"
            className={base.entrada}
            value={inicio}
            required
            onChange={(e) => {
              setInicio(e.target.value);
              if (!fim || e.target.value > fim) setFim(e.target.value);
            }}
          />
        </label>
        <label className={base.campo}>
          <span>Fim</span>
          <input
            name="fim"
            type="date"
            className={base.entrada}
            value={fim}
            min={inicio}
            required
            onChange={(e) => setFim(e.target.value)}
          />
          <small>Igual ao início para um dia só.</small>
        </label>
      </div>

      <label className={base.campo}>
        <span>Detalhes</span>
        <textarea
          name="descricao"
          className={`${base.entrada} ${rk.textoLongo}`}
          defaultValue={valores.descricao}
          maxLength={400}
          rows={3}
          placeholder="Local, horário, quem cobre quem… Opcional."
        />
      </label>

      <div className={rk.botoesForm}>
        <Enviar icone={editando ? <Save size={17} aria-hidden="true" /> : <CalendarPlus size={17} aria-hidden="true" />}>
          {editando ? "Salvar alterações" : "Marcar no calendário"}
        </Enviar>
      </div>
    </form>
  );
}

export function ExcluirMarcacao({ id }: { id: string }) {
  const [estado, acao] = useActionState(excluirMarcacao, inicial);
  const [confirmando, setConfirmando] = useState(false);
  return (
    <form action={acao} className={rk.remover} style={{ borderTop: 0, paddingTop: 0 }}>
      <input type="hidden" name="marcacaoId" value={id} />
      <Mensagem estado={estado} />
      {confirmando ? (
        <span className={rk.botoesForm}>
          <button type="button" className={base.botaoSecundario} onClick={() => setConfirmando(false)}>
            Cancelar
          </button>
          <Enviar classe={base.botaoPerigo} icone={<Trash2 size={17} aria-hidden="true" />} pendente="Removendo…">
            Confirmar remoção
          </Enviar>
        </span>
      ) : (
        <button type="button" className={base.botaoPerigo} onClick={() => setConfirmando(true)}>
          <Trash2 size={17} aria-hidden="true" />
          Remover marcação
        </button>
      )}
    </form>
  );
}

/* ---------- Tipos ---------- */

function EscolherCor({ nome, valor }: { nome: string; valor: Cor }) {
  return (
    <fieldset className={estilos.cores}>
      <legend>Cor</legend>
      {CORES.map((c) => (
        <label key={c} className={estilos.corOpcao} data-cor={c}>
          <input type="radio" name={nome} value={c} defaultChecked={c === valor} aria-label={NOME_COR[c]} />
          <span aria-hidden="true" />
        </label>
      ))}
    </fieldset>
  );
}

export function LinhaTipo({ tipo }: { tipo: { id: number; nome: string; cor: Cor; porPessoa: boolean; uso: number } }) {
  const [estado, acao] = useActionState(salvarTipo, inicial);
  const [estadoExcluir, acaoExcluir] = useActionState(excluirTipo, inicial);
  return (
    <li>
      <form action={acao} className={estilos.tipoLinha}>
        <input type="hidden" name="tipoId" value={tipo.id} />
        <label className={base.campo}>
          <span>Nome</span>
          <input name="nome" className={base.entrada} defaultValue={tipo.nome} maxLength={40} required />
          <small>{tipo.uso === 0 ? "Nenhuma marcação" : tipo.uso === 1 ? "1 marcação" : `${tipo.uso} marcações`}</small>
        </label>
        <EscolherCor nome="cor" valor={tipo.cor} />
        <label className={estilos.marcar}>
          <input type="checkbox" name="porPessoa" className={base.caixa} defaultChecked={tipo.porPessoa} />
          De uma pessoa
        </label>
        <Enviar classe={base.botaoPequeno} pendente="…">
          Salvar
        </Enviar>
        <button
          type="submit"
          formAction={acaoExcluir}
          className={base.botaoPequeno}
          disabled={tipo.uso > 0}
          title={tipo.uso > 0 ? "Em uso: mude ou remova as marcações antes" : "Remover tipo"}
        >
          Remover
        </button>
      </form>
      {(estado.erro || estado.ok || estadoExcluir.erro) && (
        <div className={base.formRodapeMensagem}>
          <Mensagem estado={estadoExcluir.erro ? estadoExcluir : estado} />
        </div>
      )}
    </li>
  );
}

export function NovoTipo() {
  const [estado, acao] = useActionState(criarTipo, inicial);
  return (
    <form action={acao} className={base.painel}>
      <div className={estilos.tipoLinha}>
        <label className={base.campo}>
          <span>Nome do novo tipo</span>
          <input name="nome" className={base.entrada} maxLength={40} required placeholder="Ex.: Plantão, Aniversário" />
        </label>
        <EscolherCor nome="cor" valor="roxo" />
        <label className={estilos.marcar}>
          <input type="checkbox" name="porPessoa" className={base.caixa} />
          De uma pessoa
        </label>
        <Enviar icone={<Plus size={17} aria-hidden="true" />} pendente="Criando…">
          Criar tipo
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
