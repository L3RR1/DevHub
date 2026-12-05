"use client";

import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import { ArrowDown, ArrowUp, Check, CircleAlert, Plus, Save, Star, Trash2, X } from "lucide-react";
import {
  avaliar,
  cadastrarItem,
  criarRanking,
  editarItem,
  excluirAvaliacao,
  excluirRanking,
  removerItem,
  salvarRanking,
  type EstadoRanking,
} from "@/app/rankings/acoes";
import base from "@/components/Interno.module.css";
import estilos from "./Rankings.module.css";

const inicial: EstadoRanking = {};
const fmtNota = new Intl.NumberFormat("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

function Enviar({
  children,
  icone,
  classe = base.botao,
  pendente = "Salvando…",
  name,
  value,
}: {
  children: React.ReactNode;
  icone?: React.ReactNode;
  classe?: string;
  pendente?: string;
  name?: string;
  value?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className={classe} disabled={pending} aria-busy={pending} name={name} value={value}>
      {icone}
      {pending ? pendente : children}
    </button>
  );
}

function Mensagem({ estado }: { estado: EstadoRanking }) {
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

/* ---------- Novo ranking ---------- */

export function NovoRanking() {
  const [estado, acao] = useActionState(criarRanking, inicial);
  return (
    <form action={acao} className={base.painel}>
      <div className={base.formLinha}>
        <label className={base.campo} style={{ flexGrow: 2 }}>
          <span>Nome do ranking</span>
          <input name="nome" className={base.entrada} maxLength={60} required placeholder="Ex.: Café da tarde, Jogos" />
        </label>
        <label className={base.campo}>
          <span>O que é avaliado (singular)</span>
          <input name="itemSingular" className={base.entrada} maxLength={30} placeholder="lugar" />
        </label>
        <label className={base.campo}>
          <span>No plural</span>
          <input name="itemPlural" className={base.entrada} maxLength={30} placeholder="lugares" />
        </label>
        <Enviar icone={<Plus size={17} aria-hidden="true" />} pendente="Criando…">
          Criar ranking
        </Enviar>
      </div>
      {estado.erro && (
        <div className={base.formRodapeMensagem}>
          <Mensagem estado={estado} />
        </div>
      )}
    </form>
  );
}

/* ---------- Configurar ranking ---------- */

interface CriterioEditavel {
  chave: string;
  id: number | null;
  nome: string;
  peso: number;
}

export function ConfigurarRanking({
  slug,
  nome,
  descricao,
  itemSingular,
  itemPlural,
  criterios,
  avaliacoes,
}: {
  slug: string;
  nome: string;
  descricao: string;
  itemSingular: string;
  itemPlural: string;
  criterios: { id: number; nome: string; peso: number }[];
  avaliacoes: number;
}) {
  const [estado, acao] = useActionState(salvarRanking, inicial);
  const [lista, setLista] = useState<CriterioEditavel[]>(
    criterios.map((c) => ({ chave: String(c.id), id: c.id, nome: c.nome, peso: c.peso })),
  );
  const [proximaChave, setProximaChave] = useState(1);
  const somaPesos = lista.reduce((s, c) => s + (Number.isFinite(c.peso) ? c.peso : 0), 0);
  const removidosComNotas = avaliacoes > 0 && criterios.some((c) => !lista.find((l) => l.id === c.id));

  function mover(i: number, delta: number) {
    setLista((atual) => {
      const nova = [...atual];
      const [item] = nova.splice(i, 1);
      nova.splice(i + delta, 0, item);
      return nova;
    });
  }

  return (
    <form action={acao}>
      <input type="hidden" name="slug" value={slug} />

      <div className={base.painel}>
        <div className={base.formLinha}>
          <label className={base.campo} style={{ flexGrow: 2 }}>
            <span>Nome</span>
            <input name="nome" className={base.entrada} defaultValue={nome} maxLength={60} required />
            <small>O endereço continua /rankings/{slug}.</small>
          </label>
          <label className={base.campo}>
            <span>O que é avaliado</span>
            <input name="itemSingular" className={base.entrada} defaultValue={itemSingular} maxLength={30} required />
          </label>
          <label className={base.campo}>
            <span>No plural</span>
            <input name="itemPlural" className={base.entrada} defaultValue={itemPlural} maxLength={30} required />
          </label>
        </div>
        <div className={base.formLinha} style={{ paddingTop: 0 }}>
          <label className={base.campo}>
            <span>Descrição</span>
            <input
              name="descricao"
              className={base.entrada}
              defaultValue={descricao}
              maxLength={200}
              placeholder="Uma frase sobre o ranking"
            />
          </label>
        </div>
      </div>

      <section className={base.secao} aria-labelledby="t-criterios">
        <h2 id="t-criterios">Critérios e pesos</h2>
        <p>
          Cada avaliação dá uma nota de 1 a 10 para cada critério. A nota final é a média ponderada pelos pesos: um
          critério com peso 3 vale três vezes mais que um com peso 1.
        </p>

        <div className={base.painel}>
          <ul className={estilos.listaCriterios}>
            {lista.map((c, i) => (
              <li key={c.chave}>
                <input type="hidden" name="criterioId" value={c.id ?? ""} />
                <label className={base.campo} style={{ flex: "1 1 200px" }}>
                  <span className={i > 0 ? base.oculto : undefined}>Critério</span>
                  <input
                    name="criterioNome"
                    className={base.entrada}
                    value={c.nome}
                    maxLength={40}
                    required
                    onChange={(e) =>
                      setLista((atual) => atual.map((o) => (o.chave === c.chave ? { ...o, nome: e.target.value } : o)))
                    }
                  />
                </label>
                <label className={base.campo} style={{ flex: "0 0 96px" }}>
                  <span className={i > 0 ? base.oculto : undefined}>Peso</span>
                  <input
                    name="criterioPeso"
                    type="number"
                    min={1}
                    max={10}
                    className={base.entrada}
                    value={Number.isFinite(c.peso) ? c.peso : ""}
                    required
                    onChange={(e) =>
                      setLista((atual) =>
                        atual.map((o) => (o.chave === c.chave ? { ...o, peso: e.target.valueAsNumber } : o)),
                      )
                    }
                  />
                </label>
                <span className={estilos.parte} aria-label={`${c.nome || "Este critério"} vale esta parte da nota`}>
                  {somaPesos > 0 && Number.isFinite(c.peso) ? `${Math.round((c.peso / somaPesos) * 100)}%` : "—"}
                </span>
                <span className={estilos.botoesCriterio}>
                  <button
                    type="button"
                    className={base.botaoIcone}
                    onClick={() => mover(i, -1)}
                    disabled={i === 0}
                    aria-label={`Subir ${c.nome}`}
                  >
                    <ArrowUp size={16} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    className={base.botaoIcone}
                    onClick={() => mover(i, 1)}
                    disabled={i === lista.length - 1}
                    aria-label={`Descer ${c.nome}`}
                  >
                    <ArrowDown size={16} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    className={base.botaoIcone}
                    onClick={() => setLista((atual) => atual.filter((o) => o.chave !== c.chave))}
                    disabled={lista.length === 1}
                    aria-label={`Remover ${c.nome}`}
                  >
                    <X size={16} aria-hidden="true" />
                  </button>
                </span>
              </li>
            ))}
          </ul>
          <div className={base.rodapeForm} style={{ justifyContent: "space-between" }}>
            <button
              type="button"
              className={base.botaoPequeno}
              onClick={() => {
                setLista((atual) => [...atual, { chave: `novo-${proximaChave}`, id: null, nome: "", peso: 1 }]);
                setProximaChave((n) => n + 1);
              }}
            >
              <Plus size={15} aria-hidden="true" />
              Adicionar critério
            </button>
            <span className={base.secundario}>A % mostra quanto cada critério pesa na nota final.</span>
          </div>
        </div>

        {removidosComNotas && (
          <p className={base.aviso} style={{ marginTop: "var(--e-3)" }}>
            <CircleAlert size={16} aria-hidden="true" />
            Ao salvar, as notas já dadas aos critérios removidos são apagadas e a nota final passa a usar só os
            critérios restantes.
          </p>
        )}
      </section>

      <div className={base.rodapeForm} style={{ borderTop: 0, padding: "var(--e-4) 0 0" }}>
        <Mensagem estado={estado} />
        <Enviar icone={<Save size={17} aria-hidden="true" />}>Salvar ranking</Enviar>
      </div>
    </form>
  );
}

export function ExcluirRanking({ slug, nome, itens }: { slug: string; nome: string; itens: number }) {
  const [estado, acao] = useActionState(excluirRanking, inicial);
  return (
    <form action={acao} className={base.painel}>
      <input type="hidden" name="slug" value={slug} />
      <div className={base.formLinha}>
        <label className={base.campo}>
          <span>Digite “{nome}” para confirmar</span>
          <input name="confirmacao" className={base.entrada} autoComplete="off" required />
          <small>
            Apaga o ranking, {itens === 1 ? "o item cadastrado" : `os ${itens} itens cadastrados`} e todas as
            avaliações. Não dá para desfazer.
          </small>
        </label>
        <Enviar classe={base.botaoPerigo} icone={<Trash2 size={17} aria-hidden="true" />} pendente="Excluindo…">
          Excluir ranking
        </Enviar>
      </div>
      {estado.erro && (
        <div className={base.formRodapeMensagem}>
          <Mensagem estado={estado} />
        </div>
      )}
    </form>
  );
}

/* ---------- Itens ---------- */

export function CadastrarItem({
  slug,
  itemSingular,
  categorias,
}: {
  slug: string;
  itemSingular: string;
  categorias: string[];
}) {
  const [estado, acao] = useActionState(cadastrarItem, inicial);
  return (
    <form action={acao} className={`${base.painel} ${estilos.formCartao}`}>
      <input type="hidden" name="slug" value={slug} />
      <Mensagem estado={estado} />
      <label className={base.campo}>
        <span>Nome</span>
        <input name="nome" className={base.entrada} maxLength={80} required autoFocus />
      </label>
      <label className={base.campo}>
        <span>Categoria</span>
        <input
          name="categoria"
          className={base.entrada}
          maxLength={40}
          list="categorias"
          placeholder="Ex.: Italiana, Por quilo, Japonesa"
        />
        <small>Aparece na faixa da figurinha. Opcional.</small>
        <datalist id="categorias">
          {categorias.map((c) => (
            <option key={c} value={c} />
          ))}
        </datalist>
      </label>
      <label className={base.campo}>
        <span>Observação</span>
        <textarea
          name="observacao"
          className={`${base.entrada} ${estilos.textoLongo}`}
          maxLength={300}
          rows={3}
          placeholder="Endereço, como chegar, dica de prato… Opcional."
        />
      </label>
      <div className={estilos.botoesForm}>
        <Enviar classe={base.botaoSecundario} name="depois" value="ver" pendente="Cadastrando…">
          Só cadastrar
        </Enviar>
        <Enviar icone={<Star size={17} aria-hidden="true" />} name="depois" value="avaliar" pendente="Cadastrando…">
          Cadastrar e avaliar
        </Enviar>
      </div>
      <p className={base.secundario}>Ao avaliar, você cola a figurinha deste {itemSingular} no álbum.</p>
    </form>
  );
}

export function EditarItem({
  slug,
  item,
  itemSingular,
}: {
  slug: string;
  item: { id: string; nome: string; categoria: string; observacao: string };
  itemSingular: string;
}) {
  const [estado, acao] = useActionState(editarItem, inicial);
  const [estadoRemover, acaoRemover] = useActionState(removerItem, inicial);
  const [confirmando, setConfirmando] = useState(false);
  return (
    <div className={`${base.painel} ${estilos.formCartao}`}>
      <form action={acao} className={estilos.formCartaoInterno}>
        <input type="hidden" name="slug" value={slug} />
        <input type="hidden" name="itemId" value={item.id} />
        <label className={base.campo}>
          <span>Nome</span>
          <input name="nome" className={base.entrada} defaultValue={item.nome} maxLength={80} required />
        </label>
        <label className={base.campo}>
          <span>Categoria</span>
          <input name="categoria" className={base.entrada} defaultValue={item.categoria} maxLength={40} />
        </label>
        <label className={base.campo}>
          <span>Observação</span>
          <textarea
            name="observacao"
            className={`${base.entrada} ${estilos.textoLongo}`}
            defaultValue={item.observacao}
            maxLength={300}
            rows={3}
          />
        </label>
        <Mensagem estado={estado} />
        <div className={estilos.botoesForm}>
          <Enviar icone={<Save size={17} aria-hidden="true" />}>Salvar alterações</Enviar>
        </div>
      </form>

      <form action={acaoRemover} className={estilos.remover}>
        <input type="hidden" name="slug" value={slug} />
        <input type="hidden" name="itemId" value={item.id} />
        <p className={base.secundario}>
          Remover tira o {itemSingular} do ranking, junto com a figurinha. As avaliações deixam de contar.
        </p>
        <Mensagem estado={estadoRemover} />
        {confirmando ? (
          <span className={estilos.botoesForm}>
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
            Remover {itemSingular}
          </button>
        )}
      </form>
    </div>
  );
}

/* ---------- Avaliar ---------- */

export function FormularioAvaliacao({
  slug,
  itens,
  itemInicial,
  itemSingular,
  criterios,
  hoje,
}: {
  slug: string;
  itens: { id: string; nome: string }[];
  itemInicial?: string;
  itemSingular: string;
  criterios: { id: number; nome: string; peso: number }[];
  hoje: string;
}) {
  const [estado, acao] = useActionState(avaliar, inicial);
  const [notas, setNotas] = useState<Record<number, number>>({});

  const somaPesos = criterios.reduce((s, c) => s + c.peso, 0);
  const preenchidas = criterios.filter((c) => notas[c.id] !== undefined);
  const completa = preenchidas.length === criterios.length;
  const parcial =
    preenchidas.length > 0
      ? preenchidas.reduce((s, c) => s + notas[c.id] * c.peso, 0) / preenchidas.reduce((s, c) => s + c.peso, 0)
      : null;

  return (
    <form action={acao} className={estilos.avaliacao}>
      <input type="hidden" name="slug" value={slug} />

      <div className={`${base.painel} ${estilos.formCartao}`}>
        <div className={estilos.duasColunas}>
          <label className={base.campo}>
            <span className={estilos.capitalizar}>{itemSingular}</span>
            <select name="itemId" className={base.entrada} defaultValue={itemInicial ?? ""} required>
              <option value="" disabled>
                Escolha…
              </option>
              {itens.map((i) => (
                <option key={i.id} value={i.id}>
                  {i.nome}
                </option>
              ))}
            </select>
          </label>
          <label className={base.campo}>
            <span>Data da visita</span>
            <input name="dataVisita" type="date" className={base.entrada} defaultValue={hoje} max={hoje} required />
          </label>
        </div>
      </div>

      <fieldset className={`${base.painel} ${estilos.notas}`}>
        <legend className={base.oculto}>Notas por critério</legend>
        <p className={estilos.escala}>
          <span>1 = muito ruim</span>
          <span>10 = perfeito</span>
        </p>
        {criterios.map((c) => (
          <div key={c.id} className={estilos.criterio} role="radiogroup" aria-labelledby={`crit-${c.id}`}>
            <p className={estilos.criterioNome} id={`crit-${c.id}`}>
              {c.nome}
              <span>
                peso {c.peso} · {Math.round((c.peso / somaPesos) * 100)}% da nota
              </span>
            </p>
            <div className={estilos.segmentos}>
              {Array.from({ length: 10 }, (_, k) => k + 1).map((n) => (
                <label key={n} className={estilos.segmento}>
                  <input
                    type="radio"
                    name={`nota:${c.id}`}
                    value={n}
                    required
                    checked={notas[c.id] === n}
                    onChange={() => setNotas((atual) => ({ ...atual, [c.id]: n }))}
                    aria-label={`${c.nome}: ${n}`}
                  />
                  <span aria-hidden="true">{n}</span>
                </label>
              ))}
            </div>
          </div>
        ))}
      </fieldset>

      <div className={`${base.painel} ${estilos.formCartao}`}>
        <label className={base.campo}>
          <span>Comentário</span>
          <textarea
            name="comentario"
            className={`${base.entrada} ${estilos.textoLongo}`}
            maxLength={500}
            rows={3}
            placeholder="O que valeu a pena, o que pedir, o que evitar… Opcional."
          />
        </label>
      </div>

      <div className={estilos.resultado}>
        <p className={estilos.previa} aria-live="polite">
          <span className={estilos.previaRotulo}>{completa ? "Nota desta visita" : "Nota até agora"}</span>
          <span className={estilos.previaNumero}>{parcial === null ? "—" : fmtNota.format(parcial)}</span>
          {!completa && (
            <span className={estilos.previaFalta}>
              {criterios.length - preenchidas.length === 1
                ? "Falta 1 critério"
                : `Faltam ${criterios.length - preenchidas.length} critérios`}
            </span>
          )}
        </p>
        <div className={estilos.resultadoAcoes}>
          <Mensagem estado={estado} />
          <Enviar icone={<Star size={17} aria-hidden="true" />} pendente="Colando figurinha…">
            Salvar avaliação
          </Enviar>
        </div>
      </div>
    </form>
  );
}

export function ExcluirAvaliacao({ avaliacaoId }: { avaliacaoId: string }) {
  const [estado, acao] = useActionState(excluirAvaliacao, inicial);
  const [confirmando, setConfirmando] = useState(false);
  return (
    <form action={acao} className={estilos.excluirAvaliacao}>
      <input type="hidden" name="avaliacaoId" value={avaliacaoId} />
      {estado.erro && <Mensagem estado={estado} />}
      {confirmando ? (
        <>
          <button type="button" className={base.botaoPequeno} onClick={() => setConfirmando(false)}>
            Manter
          </button>
          <Enviar classe={base.botaoPequeno} pendente="Apagando…">
            Apagar mesmo
          </Enviar>
        </>
      ) : (
        <button type="button" className={base.botaoLink} onClick={() => setConfirmando(true)}>
          Apagar
        </button>
      )}
    </form>
  );
}
