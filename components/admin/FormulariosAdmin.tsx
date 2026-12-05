"use client";

import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import { Check, CircleAlert, Copy, Globe, Plus, Save, Trash2, UserPlus } from "lucide-react";
import {
  alterarPerfilUsuario,
  alternarAtivo,
  criarPerfil,
  criarUsuario,
  excluirPerfil,
  redefinirAcesso,
  salvarPaginasPublicas,
  salvarPerfil,
  type EstadoAdmin,
} from "@/app/admin/acoes";
import { ACOES, PAGINAS, ROTULO_ACAO, type Acao, type ChavePagina, type Permissoes } from "@/lib/paginas";
import { Avatar } from "@/components/Avatar";
import estilos from "@/components/Interno.module.css";

const inicial: EstadoAdmin = {};

function Enviar({
  children,
  icone,
  classe = estilos.botao,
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

function Mensagem({ estado }: { estado: EstadoAdmin }) {
  if (estado.erro) {
    return (
      <p className={estilos.erro} role="alert">
        <CircleAlert size={16} aria-hidden="true" />
        {estado.erro}
      </p>
    );
  }
  if (estado.ok && !estado.senha) {
    return (
      <p className={estilos.sucesso} role="status">
        <Check size={16} aria-hidden="true" />
        {estado.ok}
      </p>
    );
  }
  return null;
}

function SenhaGerada({ estado }: { estado: EstadoAdmin }) {
  const [copiada, setCopiada] = useState(false);
  if (!estado.senha) return null;
  return (
    <div className={estilos.sucesso} role="status">
      <Check size={16} aria-hidden="true" />
      <div>
        {estado.ok} Envie a senha temporária abaixo por um canal privado; ela aparece só agora. No primeiro login, a
        pessoa cria a própria senha e configura o app autenticador.
        <code className={estilos.senhaGerada}>{estado.senha}</code>
        <button
          type="button"
          className={estilos.botaoPequeno}
          style={{ marginTop: "var(--e-2)" }}
          onClick={async () => {
            await navigator.clipboard.writeText(estado.senha!);
            setCopiada(true);
          }}
        >
          {copiada ? <Check size={15} aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />}
          {copiada ? "Senha copiada" : "Copiar senha"}
        </button>
      </div>
    </div>
  );
}

/* ---------- Perfis ---------- */

export function NovoPerfil() {
  const [estado, acao] = useActionState(criarPerfil, inicial);
  return (
    <form action={acao} className={estilos.painel}>
      <div className={estilos.formLinha}>
        <label className={estilos.campo}>
          <span>Nome do novo perfil</span>
          <input name="nome" className={estilos.entrada} maxLength={40} required placeholder="Ex.: Convidado, Gestão" />
        </label>
        <Enviar icone={<Plus size={17} aria-hidden="true" />} pendente="Criando…">
          Criar perfil
        </Enviar>
      </div>
      {estado.erro && (
        <div style={{ padding: "0 var(--e-4) var(--e-4)" }}>
          <Mensagem estado={estado} />
        </div>
      )}
    </form>
  );
}

interface PerfilEditavel {
  id: number;
  nome: string;
  descricao: string;
  administrador: boolean;
  sistema: boolean;
  usuarios: number;
}

export function EditorPerfil({ perfil, permissoes }: { perfil: PerfilEditavel; permissoes: Permissoes }) {
  const [estado, acao] = useActionState(salvarPerfil, inicial);
  const [marcadas, setMarcadas] = useState(permissoes);

  function alternar(pagina: ChavePagina, acaoAlvo: Acao, valor: boolean) {
    setMarcadas((atual) => {
      const linha = { ...atual[pagina], [acaoAlvo]: valor };
      // Criar, editar ou configurar pressupõem ver; tirar o ver tira o resto.
      if (valor && acaoAlvo !== "ver") linha.ver = true;
      if (!valor && acaoAlvo === "ver") {
        linha.criar = false;
        linha.editar = false;
        linha.configurar = false;
      }
      return { ...atual, [pagina]: linha };
    });
  }

  return (
    <form action={acao}>
      <input type="hidden" name="perfilId" value={perfil.id} />

      <div className={estilos.painel}>
        <div className={estilos.formLinha}>
          <label className={estilos.campo}>
            <span>Nome</span>
            <input
              name="nome"
              className={estilos.entrada}
              defaultValue={perfil.nome}
              maxLength={40}
              required
              disabled={perfil.sistema}
            />
            {perfil.sistema && <small>Perfil do sistema: o nome não muda.</small>}
          </label>
          <label className={estilos.campo} style={{ flexGrow: 3 }}>
            <span>Descrição</span>
            <input
              name="descricao"
              className={estilos.entrada}
              defaultValue={perfil.descricao}
              maxLength={200}
              placeholder="Para quem é este perfil"
            />
          </label>
        </div>
      </div>

      <section className={estilos.secao} aria-labelledby="t-permissoes">
        <h2 id="t-permissoes">Permissões por página</h2>
        {perfil.administrador ? (
          <p>O perfil Administrador tem acesso total a todas as páginas, além de Usuários e Perfis de acesso.</p>
        ) : (
          <p>
            Marque o que este perfil pode fazer em cada página. Criar, editar ou configurar já incluem ver. Usuários e
            Perfis de acesso são exclusivos do Administrador.
          </p>
        )}

        <div className={`${estilos.painel} ${estilos.tabelaRolagem}`}>
          <table className={`${estilos.tabela} ${estilos.pilha}`}>
            <thead>
              <tr>
                <th scope="col">Página</th>
                {ACOES.map((a) => (
                  <th key={a} scope="col" className={estilos.centro}>
                    {ROTULO_ACAO[a]}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {PAGINAS.map((pagina) => (
                <tr key={pagina.chave}>
                  <th scope="row">{pagina.nome}</th>
                  {ACOES.map((a) => {
                    const descricao = pagina.acoes[a];
                    if (!descricao) {
                      return (
                        <td key={a} className={`${estilos.centro} ${estilos.naoAplica}`}>
                          <span className={estilos.secundario} aria-label="Não se aplica">
                            —
                          </span>
                        </td>
                      );
                    }
                    const marcado = perfil.administrador || marcadas[pagina.chave][a];
                    return (
                      <td key={a} className={`${estilos.centro} ${estilos.celulaAcao}`}>
                        <input
                          type="checkbox"
                          className={estilos.caixa}
                          id={`perm-${pagina.chave}-${a}`}
                          name={`${pagina.chave}:${a}`}
                          checked={marcado}
                          disabled={perfil.administrador}
                          onChange={(e) => alternar(pagina.chave, a, e.target.checked)}
                          aria-label={`${pagina.nome}: ${descricao}`}
                          title={descricao}
                        />
                        <label htmlFor={`perm-${pagina.chave}-${a}`} className={estilos.secundario}>
                          {descricao}
                        </label>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <div className={estilos.rodapeForm} style={{ borderTop: 0, padding: "var(--e-4) 0 0" }}>
        <Mensagem estado={estado} />
        <Enviar icone={<Save size={17} aria-hidden="true" />}>Salvar perfil</Enviar>
      </div>
    </form>
  );
}

export function ExcluirPerfil({ perfilId, usuarios }: { perfilId: number; usuarios: number }) {
  const [estado, acao] = useActionState(excluirPerfil, inicial);
  const [confirmando, setConfirmando] = useState(false);
  return (
    <form action={acao} className={estilos.painel}>
      <input type="hidden" name="perfilId" value={perfilId} />
      <div className={estilos.formLinha} style={{ justifyContent: "space-between", alignItems: "center" }}>
        <p style={{ flex: "1 1 280px", color: "var(--tinta-2)" }}>
          {usuarios > 0
            ? `${usuarios === 1 ? "1 pessoa usa" : `${usuarios} pessoas usam`} este perfil. Mova-as para outro antes de excluir.`
            : "Ninguém usa este perfil. Excluir apaga também as permissões dele."}
        </p>
        {confirmando ? (
          <span style={{ display: "flex", gap: "var(--e-2)" }}>
            <button type="button" className={estilos.botaoSecundario} onClick={() => setConfirmando(false)}>
              Cancelar
            </button>
            <Enviar classe={estilos.botaoPerigo} icone={<Trash2 size={17} aria-hidden="true" />} pendente="Excluindo…">
              Confirmar exclusão
            </Enviar>
          </span>
        ) : (
          <button
            type="button"
            className={estilos.botaoPerigo}
            disabled={usuarios > 0}
            onClick={() => setConfirmando(true)}
          >
            <Trash2 size={17} aria-hidden="true" />
            Excluir perfil
          </button>
        )}
      </div>
      {estado.erro && (
        <div style={{ padding: "0 var(--e-4) var(--e-4)" }}>
          <Mensagem estado={estado} />
        </div>
      )}
    </form>
  );
}

export function PaginasPublicas({ publicas }: { publicas: ChavePagina[] }) {
  const [estado, acao] = useActionState(salvarPaginasPublicas, inicial);
  return (
    <form action={acao} className={`${estilos.painel} ${estilos.tabelaRolagem}`}>
      <table className={estilos.tabela}>
        <thead>
          <tr>
            <th scope="col">Página</th>
            <th scope="col" className={estilos.centro}>
              Pública
            </th>
          </tr>
        </thead>
        <tbody>
          {PAGINAS.map((p) => (
            <tr key={p.chave}>
              <th scope="row">
                <label htmlFor={`publica-${p.chave}`}>{p.nome}</label>
                <span className={estilos.secundario}>{p.rota}</span>
              </th>
              <td className={estilos.centro}>
                <input
                  id={`publica-${p.chave}`}
                  type="checkbox"
                  className={estilos.caixa}
                  name={`publica:${p.chave}`}
                  defaultChecked={publicas.includes(p.chave)}
                />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className={estilos.rodapeForm}>
        <Mensagem estado={estado} />
        <Enviar icone={<Globe size={17} aria-hidden="true" />}>Salvar páginas públicas</Enviar>
      </div>
    </form>
  );
}

/* ---------- Usuários ---------- */

interface OpcaoPerfil {
  id: number;
  nome: string;
}

export function NovoUsuario({ perfis, perfilPadrao }: { perfis: OpcaoPerfil[]; perfilPadrao?: number }) {
  const [estado, acao] = useActionState(criarUsuario, inicial);
  return (
    <form action={acao} className={estilos.painel}>
      <div className={estilos.formLinha}>
        <label className={estilos.campo}>
          <span>Nome</span>
          <input name="nome" className={estilos.entrada} autoComplete="off" required />
        </label>
        <label className={estilos.campo}>
          <span>E-mail</span>
          <input name="email" type="email" className={estilos.entrada} autoComplete="off" required />
        </label>
        <label className={estilos.campo} style={{ flexGrow: 0, flexBasis: 180 }}>
          <span>Perfil</span>
          <select name="perfilId" className={estilos.entrada} defaultValue={perfilPadrao}>
            {perfis.map((p) => (
              <option key={p.id} value={p.id}>
                {p.nome}
              </option>
            ))}
          </select>
        </label>
        <Enviar icone={<UserPlus size={17} aria-hidden="true" />} pendente="Criando…">
          Criar conta
        </Enviar>
      </div>
      {(estado.erro || estado.senha) && (
        <div style={{ padding: "0 var(--e-4) var(--e-4)" }}>
          <Mensagem estado={estado} />
          <SenhaGerada estado={estado} />
        </div>
      )}
    </form>
  );
}

export interface LinhaUsuarioDados {
  id: string;
  nome: string;
  email: string;
  perfilId: number;
  ativo: boolean;
  totpAtivo: boolean;
  senhaTemporaria: boolean;
  bloqueado: boolean;
  ultimoAcesso: string | null;
  fotoVersao: number | null;
}

export function LinhaUsuario({
  usuario,
  perfis,
  eu,
}: {
  usuario: LinhaUsuarioDados;
  perfis: OpcaoPerfil[];
  eu: boolean;
}) {
  const [estadoPerfil, acaoPerfil] = useActionState(alterarPerfilUsuario, inicial);
  const [estadoAtivo, acaoAtivo] = useActionState(alternarAtivo, inicial);
  const [estadoAcesso, acaoAcesso] = useActionState(redefinirAcesso, inicial);
  const [confirmar, setConfirmar] = useState<"acesso" | "ativo" | null>(null);

  const situacao = !usuario.ativo ? (
    <span className={`${estilos.selo} ${estilos.seloCinza}`}>Desativado</span>
  ) : usuario.bloqueado ? (
    <span className={`${estilos.selo} ${estilos.seloAmarelo}`}>Bloqueado 15 min</span>
  ) : usuario.senhaTemporaria || !usuario.totpAtivo ? (
    <span className={`${estilos.selo} ${estilos.seloAmarelo}`}>Primeiro acesso pendente</span>
  ) : (
    <span className={`${estilos.selo} ${estilos.seloVerde}`}>Ativo, com 2 etapas</span>
  );

  const estados = [estadoPerfil, estadoAtivo, estadoAcesso].filter((e) => e.erro || e.ok);

  return (
    <>
      <tr>
        <th scope="row">
          <span style={{ display: "flex", alignItems: "center", gap: "var(--e-3)" }}>
            <Avatar usuarioId={usuario.id} nome={usuario.nome} fotoVersao={usuario.fotoVersao} tamanho={32} />
            <span>
              {usuario.nome}
              {eu && <span className={`${estilos.selo} ${estilos.seloRoxo}`} style={{ marginLeft: "var(--e-2)" }}>Você</span>}
              <span className={estilos.secundario}>{usuario.email}</span>
            </span>
          </span>
        </th>
        <td>
          {eu ? (
            perfis.find((p) => p.id === usuario.perfilId)?.nome
          ) : (
            <form action={acaoPerfil} style={{ display: "flex", gap: "var(--e-2)" }}>
              <input type="hidden" name="usuarioId" value={usuario.id} />
              <select
                name="perfilId"
                className={estilos.entrada}
                defaultValue={usuario.perfilId}
                aria-label={`Perfil de ${usuario.nome}`}
                style={{ minHeight: 34 }}
              >
                {perfis.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nome}
                  </option>
                ))}
              </select>
              <Enviar classe={estilos.botaoPequeno} pendente="…">
                Alterar
              </Enviar>
            </form>
          )}
        </td>
        <td>
          {situacao}
          <span className={estilos.secundario}>
            {usuario.ultimoAcesso ? `Último acesso ${usuario.ultimoAcesso}` : "Nunca entrou"}
          </span>
        </td>
        <td>
          {eu ? (
            <span className={estilos.secundario}>Sua conta</span>
          ) : confirmar ? (
            <form
              action={confirmar === "acesso" ? acaoAcesso : acaoAtivo}
              style={{ display: "flex", flexWrap: "wrap", gap: "var(--e-2)", alignItems: "center" }}
              onSubmit={() => setConfirmar(null)}
            >
              <input type="hidden" name="usuarioId" value={usuario.id} />
              <span className={estilos.secundario} style={{ flexBasis: "100%" }}>
                {confirmar === "acesso"
                  ? "Gera senha nova, apaga o app autenticador e encerra as sessões."
                  : usuario.ativo
                    ? "A pessoa sai na hora e não consegue mais entrar."
                    : "A pessoa volta a conseguir entrar."}
              </span>
              <button type="button" className={estilos.botaoPequeno} onClick={() => setConfirmar(null)}>
                Cancelar
              </button>
              <Enviar classe={estilos.botaoPequeno} pendente="…">
                Confirmar
              </Enviar>
            </form>
          ) : (
            <span style={{ display: "flex", flexWrap: "wrap", gap: "var(--e-2)" }}>
              <button type="button" className={estilos.botaoPequeno} onClick={() => setConfirmar("acesso")}>
                Redefinir acesso
              </button>
              <button type="button" className={estilos.botaoPequeno} onClick={() => setConfirmar("ativo")}>
                {usuario.ativo ? "Desativar" : "Reativar"}
              </button>
            </span>
          )}
        </td>
      </tr>
      {estados.length > 0 && (
        <tr>
          <td colSpan={4} style={{ paddingTop: 0 }}>
            {estados.map((e, i) => (
              <div key={i} style={{ display: "grid", gap: "var(--e-2)" }}>
                <Mensagem estado={e} />
                <SenhaGerada estado={e} />
              </div>
            ))}
          </td>
        </tr>
      )}
    </>
  );
}
