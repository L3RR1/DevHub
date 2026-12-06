import { Suspense } from "react";
import { redirect } from "next/navigation";
import { codigosRestantes, exigirUsuario, SENHA_MINIMO } from "@/lib/auth";
import { listarSessoes } from "@/lib/conta";
import { lerSessao } from "@/lib/sessao";
import { haQuanto } from "@/lib/formatos";
import { Casca } from "@/components/Casca";
import {
  Dados,
  FotoPerfil,
  NovosCodigos,
  Sessoes,
  TrocarApp,
  TrocarSenha,
  type SessaoVista,
} from "@/components/conta/Formularios";
import { Emblema } from "@/components/Emblema";
import base from "@/components/Interno.module.css";
import estilos from "@/components/conta/Conta.module.css";

export const metadata = { title: "Minha conta · DEVHub" };

const fmtDesde = new Intl.DateTimeFormat("pt-BR", {
  timeZone: "America/Sao_Paulo",
  day: "numeric",
  month: "short",
  year: "numeric",
});

export default function PaginaConta() {
  return (
    <Casca ativo="/conta">
      <main className={base.principal}>
        <header className={base.topo}>
          <div className={base.comEmblema}>
            <Emblema nome="conta" />
            <h1 className={base.titulo}>Minha conta</h1>
            <p className={base.descricao}>Seus dados, sua senha, a autenticação em duas etapas e onde você está conectado.</p>
          </div>
        </header>
        <Suspense fallback={<p className={base.descricao}>Carregando…</p>}>
          <Conteudo />
        </Suspense>
      </main>
    </Casca>
  );
}

async function Conteudo() {
  const usuario = await exigirUsuario();
  const sessao = await lerSessao();
  if (!sessao) redirect("/entrar");

  const [restantes, sessoes] = await Promise.all([
    codigosRestantes(usuario.id),
    listarSessoes(usuario.id, sessao.tokenHash),
  ]);
  const agora = new Date();
  const vistas: SessaoVista[] = sessoes.map((s) => ({
    id: s.id,
    dispositivo: s.dispositivo,
    movel: /iOS|Android/.test(s.dispositivo),
    detalhe: [
      s.ip ? `IP ${s.ip}` : null,
      s.atual ? "em uso agora" : `último uso ${haQuanto(s.ultimoUso, agora)}`,
      `entrou em ${fmtDesde.format(s.criadaEm).replace(".", "")}`,
    ]
      .filter(Boolean)
      .join(" · "),
    atual: s.atual,
  }));

  return (
    <>
      <section className={base.secao} aria-labelledby="t-perfil">
        <h2 id="t-perfil">Perfil</h2>
        <div className={base.painel}>
          <div className={estilos.bloco}>
            <FotoPerfil usuarioId={usuario.id} nome={usuario.nome} fotoVersao={usuario.fotoVersao} />
          </div>
          <div className={estilos.bloco}>
            <Dados nome={usuario.nome} email={usuario.email} perfil={usuario.perfil} />
          </div>
        </div>
      </section>

      <section className={base.secao} aria-labelledby="t-senha">
        <h2 id="t-senha">Senha</h2>
        <p>Ao trocar a senha, todas as suas outras sessões são encerradas.</p>
        <div className={base.painel}>
          <div className={estilos.bloco}>
            <TrocarSenha senhaMinimo={SENHA_MINIMO} />
          </div>
        </div>
      </section>

      <section className={base.secao} aria-labelledby="t-mfa">
        <h2 id="t-mfa">Autenticação em duas etapas</h2>
        <p>Todo acesso pede um código do app autenticador, além da senha.</p>
        <div className={base.painel}>
          <div className={estilos.bloco}>
            <h3>Códigos de recuperação</h3>
            <p>Servem para entrar se você perder o celular. Cada um funciona uma única vez.</p>
            <div className={estilos.status}>
              <span>
                <span className={`${estilos.contagem} ${restantes <= 3 ? estilos.alerta : ""}`}>{restantes}</span> de
                10 ainda não usados
              </span>
              {restantes <= 3 && (
                <span className={estilos.alerta}>
                  {restantes === 0 ? "Você não tem mais códigos." : "Estão acabando."} Gere novos abaixo.
                </span>
              )}
            </div>
            <NovosCodigos />
          </div>
          <div className={estilos.bloco}>
            <h3>App autenticador</h3>
            <p>Trocou de celular? Cadastre o app novo. O antigo para de funcionar assim que o novo for confirmado.</p>
            <TrocarApp />
          </div>
        </div>
      </section>

      <section className={base.secao} aria-labelledby="t-sessoes">
        <h2 id="t-sessoes">Sessões abertas</h2>
        <p>Navegadores e aparelhos onde a sua conta está conectada. Cada sessão dura até 30 dias.</p>
        <div className={base.painel}>
          <Sessoes sessoes={vistas} />
        </div>
      </section>
    </>
  );
}
