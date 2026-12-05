"use client";

import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import { Check, Copy, KeyRound, LogIn, ShieldCheck, UserPlus } from "lucide-react";
import {
  ativarMfa,
  cadastrar,
  concluirAtivacao,
  entrar,
  trocarMinhaSenha,
  verificar,
  type EstadoFormulario,
} from "@/app/(acesso)/acoes";
import estilos from "@/app/(acesso)/acesso.module.css";

const inicial: EstadoFormulario = {};

function Enviar({ children, icone }: { children: React.ReactNode; icone: React.ReactNode }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className={estilos.botao} disabled={pending} aria-busy={pending}>
      {icone}
      {pending ? "Aguarde…" : children}
    </button>
  );
}

function Erro({ mensagem }: { mensagem?: string }) {
  if (!mensagem) return null;
  return (
    <p className={estilos.erro} role="alert">
      {mensagem}
    </p>
  );
}

export function FormularioCadastro({ senhaMinimo }: { senhaMinimo: number }) {
  const [estado, acao] = useActionState(cadastrar, inicial);
  return (
    <form action={acao} className={estilos.form} noValidate>
      <Erro mensagem={estado.erro} />
      <label className={estilos.campo}>
        <span>Nome</span>
        <input name="nome" autoComplete="name" required defaultValue={estado.campos?.nome} />
      </label>
      <label className={estilos.campo}>
        <span>E-mail</span>
        <input name="email" type="email" autoComplete="email" required defaultValue={estado.campos?.email} />
      </label>
      <label className={estilos.campo}>
        <span>Senha</span>
        <input name="senha" type="password" autoComplete="new-password" required minLength={senhaMinimo} />
        <small>Pelo menos {senhaMinimo} caracteres. Uma frase longa funciona bem.</small>
      </label>
      <label className={estilos.campo}>
        <span>Confirme a senha</span>
        <input name="confirmacao" type="password" autoComplete="new-password" required />
      </label>
      <Enviar icone={<UserPlus size={17} aria-hidden="true" />}>Criar conta de administrador</Enviar>
    </form>
  );
}

export function FormularioEntrar() {
  const [estado, acao] = useActionState(entrar, inicial);
  return (
    <form action={acao} className={estilos.form} noValidate>
      <Erro mensagem={estado.erro} />
      <label className={estilos.campo}>
        <span>E-mail</span>
        <input name="email" type="email" autoComplete="username" required autoFocus defaultValue={estado.campos?.email} />
      </label>
      <label className={estilos.campo}>
        <span>Senha</span>
        <input name="senha" type="password" autoComplete="current-password" required />
      </label>
      <Enviar icone={<LogIn size={17} aria-hidden="true" />}>Entrar</Enviar>
    </form>
  );
}

export function FormularioVerificacao() {
  const [estado, acao] = useActionState(verificar, inicial);
  return (
    <form action={acao} className={estilos.form} noValidate>
      <Erro mensagem={estado.erro} />
      <label className={estilos.campo}>
        <span>Código do app autenticador</span>
        <input
          name="codigo"
          className={estilos.codigo}
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={9}
          required
          autoFocus
          placeholder="000000"
        />
        <small>Perdeu o celular? Digite um dos seus códigos de recuperação (formato xxxx-xxxx).</small>
      </label>
      <Enviar icone={<ShieldCheck size={17} aria-hidden="true" />}>Verificar</Enviar>
    </form>
  );
}

export function FormularioAtivarMfa({ qrSvg, chave }: { qrSvg: string; chave: string }) {
  const [estado, acao] = useActionState(ativarMfa, inicial);
  const [copiado, setCopiado] = useState(false);

  if (estado.codigosRecuperacao) {
    const lista = estado.codigosRecuperacao.join("\n");
    return (
      <div className={estilos.form}>
        <p className={estilos.sucesso} role="status">
          <Check size={17} aria-hidden="true" />
          Autenticação em duas etapas ativada.
        </p>
        <div>
          <h2 className={estilos.subtitulo}>Guarde seus códigos de recuperação</h2>
          <p className={estilos.ajuda}>
            Cada código funciona uma única vez, caso você perca o acesso ao app autenticador. Eles não serão
            mostrados de novo.
          </p>
        </div>
        <ol className={estilos.codigos}>
          {estado.codigosRecuperacao.map((c) => (
            <li key={c}>{c}</li>
          ))}
        </ol>
        <button
          type="button"
          className={estilos.botaoSecundario}
          onClick={async () => {
            await navigator.clipboard.writeText(lista);
            setCopiado(true);
          }}
        >
          {copiado ? <Check size={17} aria-hidden="true" /> : <Copy size={17} aria-hidden="true" />}
          {copiado ? "Códigos copiados" : "Copiar códigos"}
        </button>
        <form action={concluirAtivacao}>
          <Enviar icone={<KeyRound size={17} aria-hidden="true" />}>Já guardei, entrar no DEVHub</Enviar>
        </form>
      </div>
    );
  }

  return (
    <ol className={estilos.passos}>
      <li>
        <span className={estilos.passoTexto}>No app, adicione uma conta e escaneie o QR code.</span>
        {/* SVG gerado no servidor pela biblioteca qrcode a partir da URI otpauth:// do próprio DEVHub. */}
        <div
          className={estilos.qr}
          role="img"
          aria-label="QR code para o app autenticador"
          dangerouslySetInnerHTML={{ __html: qrSvg }}
        />
        <details className={estilos.manual}>
          <summary>Não consegue escanear? Digite a chave</summary>
          <code>{chave}</code>
        </details>
      </li>
      <li>
        <span className={estilos.passoTexto}>Digite o código de 6 dígitos que o app mostrar.</span>
        <form action={acao} className={estilos.form} noValidate>
          <Erro mensagem={estado.erro} />
          <label className={estilos.campo}>
            <span className={estilos.oculto}>Código do app</span>
            <input
              name="codigo"
              className={estilos.codigo}
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={7}
              required
              placeholder="000000"
            />
          </label>
          <Enviar icone={<ShieldCheck size={17} aria-hidden="true" />}>Ativar e continuar</Enviar>
        </form>
      </li>
    </ol>
  );
}

export function FormularioTrocarSenha({ pedirAtual, senhaMinimo }: { pedirAtual: boolean; senhaMinimo: number }) {
  const [estado, acao] = useActionState(trocarMinhaSenha, inicial);
  return (
    <form action={acao} className={estilos.form} noValidate>
      <Erro mensagem={estado.erro} />
      {pedirAtual && (
        <label className={estilos.campo}>
          <span>Senha atual</span>
          <input name="atual" type="password" autoComplete="current-password" required />
        </label>
      )}
      <label className={estilos.campo}>
        <span>Nova senha</span>
        <input name="senha" type="password" autoComplete="new-password" required minLength={senhaMinimo} autoFocus={!pedirAtual} />
        <small>Pelo menos {senhaMinimo} caracteres. Uma frase longa funciona bem.</small>
      </label>
      <label className={estilos.campo}>
        <span>Confirme a nova senha</span>
        <input name="confirmacao" type="password" autoComplete="new-password" required />
      </label>
      <Enviar icone={<KeyRound size={17} aria-hidden="true" />}>Salvar senha e entrar</Enviar>
    </form>
  );
}
