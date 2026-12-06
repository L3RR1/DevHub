import { Suspense } from "react";
import { sql } from "@/lib/db";
import { exigirAdministrador, MAX_FALHAS, MAX_TENTATIVAS_CONTA } from "@/lib/auth";
import { Casca } from "@/components/Casca";
import { LinhaUsuario, NovoUsuario, type LinhaUsuarioDados } from "@/components/admin/FormulariosAdmin";
import { Emblema } from "@/components/Emblema";
import estilos from "@/components/Interno.module.css";

export const metadata = { title: "Usuários · DEVHub" };

const fmtAcesso = new Intl.DateTimeFormat("pt-BR", {
  timeZone: "America/Sao_Paulo",
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
});

export default function PaginaUsuarios() {
  return (
    <Casca ativo="/admin/usuarios">
      <main className={estilos.principal}>
        <header className={estilos.topo}>
          <div className={estilos.comEmblema}>
            <Emblema nome="usuarios" />
            <h1 className={estilos.titulo}>Usuários</h1>
            <p className={estilos.descricao}>
              Crie as contas do time e escolha o perfil de cada pessoa. Quem recebe uma conta nova entra com uma senha
              temporária, cria a própria senha e configura o app autenticador.
            </p>
          </div>
        </header>
        <Suspense fallback={<p className={estilos.descricao}>Carregando usuários…</p>}>
          <Conteudo />
        </Suspense>
      </main>
    </Casca>
  );
}

async function Conteudo() {
  const admin = await exigirAdministrador();
  const [perfis, linhas] = await Promise.all([
    sql<{ id: number; nome: string }[]>`SELECT id, nome FROM perfis ORDER BY administrador DESC, nome`,
    sql<
      {
        id: string;
        nome: string;
        email: string;
        perfil_id: number;
        ativo: boolean;
        totp_ativo: boolean;
        senha_temporaria: boolean;
        bloqueado: boolean;
        ultimo_acesso: Date | null;
        foto_versao: number | null;
      }[]
    >`
      SELECT u.id, u.nome, u.email, u.perfil_id, u.ativo, u.totp_ativo, u.senha_temporaria,
             EXISTS (
               SELECT 1 FROM limites_tentativas l
               WHERE l.janela_ate > now()
                 AND ((l.chave = 'mfa:' || u.id AND l.tentativas > ${MAX_FALHAS})
                   OR (l.chave = 'conta:' || lower(u.email) AND l.tentativas > ${MAX_TENTATIVAS_CONTA}))
             ) AS bloqueado,
             (SELECT max(s.criada_em) FROM sessoes s WHERE s.usuario_id = u.id AND s.mfa_ok) AS ultimo_acesso,
             floor(extract(epoch FROM f.atualizada_em))::int AS foto_versao
      FROM usuarios u
      LEFT JOIN fotos_usuario f ON f.usuario_id = u.id
      ORDER BY u.ativo DESC, lower(u.nome)
    `,
  ]);

  const usuarios: LinhaUsuarioDados[] = linhas.map((l) => ({
    id: l.id,
    nome: l.nome,
    email: l.email,
    perfilId: l.perfil_id,
    ativo: l.ativo,
    totpAtivo: l.totp_ativo,
    senhaTemporaria: l.senha_temporaria,
    bloqueado: l.bloqueado,
    ultimoAcesso: l.ultimo_acesso ? fmtAcesso.format(l.ultimo_acesso) : null,
    fotoVersao: l.foto_versao,
  }));
  const membro = perfis.find((p) => p.nome === "Membro")?.id ?? perfis.find((p) => p.nome !== "Administrador")?.id;

  return (
    <>
      <section aria-labelledby="t-nova">
        <h2 id="t-nova" className={estilos.oculto}>
          Nova conta
        </h2>
        <NovoUsuario perfis={perfis} perfilPadrao={membro} />
      </section>

      <section className={estilos.secao} aria-labelledby="t-time">
        <h2 id="t-time">
          Time <span className={estilos.secundario} style={{ display: "inline" }}>· {usuarios.length} {usuarios.length === 1 ? "conta" : "contas"}</span>
        </h2>
        <div className={`${estilos.painel} ${estilos.tabelaRolagem}`}>
          <table className={`${estilos.tabela} ${estilos.pilha}`}>
            <thead>
              <tr>
                <th scope="col">Pessoa</th>
                <th scope="col">Perfil</th>
                <th scope="col">Situação</th>
                <th scope="col">Ações</th>
              </tr>
            </thead>
            <tbody>
              {usuarios.map((u) => (
                <LinhaUsuario key={u.id} usuario={u} perfis={perfis} eu={u.id === admin.id} />
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
