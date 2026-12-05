"use client";

import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import {
  Check,
  CircleAlert,
  Download,
  ImageUp,
  KeyRound,
  LogOut,
  Monitor,
  RefreshCw,
  Save,
  ShieldCheck,
  Smartphone,
  Trash2,
} from "lucide-react";
import {
  apagarFoto,
  cancelarTrocaApp,
  confirmarTrocaApp,
  encerrarOutras,
  encerrarSessao,
  enviarFoto,
  iniciarTrocaApp,
  mudarSenha,
  novosCodigos,
  salvarDados,
  type EstadoConta,
} from "@/app/conta/acoes";
import { Avatar } from "@/components/Avatar";
import { Copiar } from "@/components/ferramentas/Comum";
import base from "@/components/Interno.module.css";
import estilos from "./Conta.module.css";

const inicial: EstadoConta = {};

/* ---------- Peças ---------- */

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

function Mensagem({ estado }: { estado: EstadoConta }) {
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

/** Limpa o formulário depois de um envio que deu certo (campos de senha não devem ficar preenchidos). */
function useLimparAoConcluir(estado: EstadoConta) {
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (estado.ok || estado.codigos) ref.current?.reset();
  }, [estado]);
  return ref;
}

/* ---------- Foto ---------- */

const LADO_FOTO = 256;

/** Recorta o centro em quadrado e reduz para 256x256 no próprio navegador. */
async function prepararFoto(arquivo: File): Promise<Blob> {
  const imagem = await createImageBitmap(arquivo, { imageOrientation: "from-image" });
  const lado = Math.min(imagem.width, imagem.height);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = LADO_FOTO;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#1a1724"; // fundo para imagens com transparência
  ctx.fillRect(0, 0, LADO_FOTO, LADO_FOTO);
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(imagem, (imagem.width - lado) / 2, (imagem.height - lado) / 2, lado, lado, 0, 0, LADO_FOTO, LADO_FOTO);
  imagem.close();

  const comoBlob = (tipo: string, qualidade: number) =>
    new Promise<Blob | null>((ok) => canvas.toBlob(ok, tipo, qualidade));
  const webp = await comoBlob("image/webp", 0.88);
  if (webp?.type === "image/webp") return webp;
  const jpeg = await comoBlob("image/jpeg", 0.9); // navegadores sem WebP
  if (!jpeg) throw new Error("falha ao gerar a imagem");
  return jpeg;
}

export function FotoPerfil({ usuarioId, nome, fotoVersao }: { usuarioId: string; nome: string; fotoVersao: number | null }) {
  const [estado, acao, enviando] = useActionState(enviarFoto, inicial);
  const [estadoRemover, remover, removendo] = useActionState(apagarFoto, inicial);
  const [previa, setPrevia] = useState<string | null>(null);
  const [erroLocal, setErroLocal] = useState<string | null>(null);
  const ocupado = enviando || removendo;

  // Libera a URL da prévia quando ela deixa de ser usada.
  useEffect(() => () => void (previa && URL.revokeObjectURL(previa)), [previa]);

  async function escolher(e: React.ChangeEvent<HTMLInputElement>) {
    const arquivo = e.target.files?.[0];
    e.target.value = "";
    if (!arquivo) return;
    setErroLocal(null);
    if (!arquivo.type.startsWith("image/")) {
      setErroLocal("Escolha um arquivo de imagem.");
      return;
    }
    let blob: Blob;
    try {
      blob = await prepararFoto(arquivo);
    } catch {
      setErroLocal("Não foi possível ler essa imagem. Tente uma foto em JPEG ou PNG.");
      return;
    }
    setPrevia(URL.createObjectURL(blob));
    const dados = new FormData();
    dados.set("foto", new File([blob], blob.type === "image/webp" ? "foto.webp" : "foto.jpg", { type: blob.type }));
    startTransition(() => acao(dados));
  }

  // Depois de salvar (ou remover), a foto do servidor substitui a prévia.
  const ultimo = estadoRemover.ok && !previa ? estadoRemover : estado;
  const mostrarPrevia = previa && !estado.erro ? previa : null;

  return (
    <div className={estilos.foto}>
      <Avatar usuarioId={usuarioId} nome={nome} fotoVersao={fotoVersao} tamanho={96} previa={mostrarPrevia} />
      <div className={estilos.fotoAcoes}>
        <div className={estilos.fotoBotoes}>
          <input
            id="foto-arquivo"
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif,image/avif,image/heic"
            className={estilos.arquivo}
            onChange={escolher}
            disabled={ocupado}
          />
          <label htmlFor="foto-arquivo" className={base.botaoSecundario} aria-disabled={ocupado}>
            <ImageUp size={16} aria-hidden="true" />
            {enviando ? "Enviando…" : fotoVersao !== null ? "Trocar foto" : "Escolher foto"}
          </label>
          {fotoVersao !== null && (
            <button
              type="button"
              className={base.botaoSecundario}
              disabled={ocupado}
              onClick={() => {
                setPrevia(null);
                startTransition(() => remover());
              }}
            >
              <Trash2 size={16} aria-hidden="true" />
              {removendo ? "Removendo…" : "Remover"}
            </button>
          )}
        </div>
        <p className={estilos.nota}>A foto é recortada em quadrado. Aparece para o time no DEVHub.</p>
        {erroLocal ? <Mensagem estado={{ erro: erroLocal }} /> : <Mensagem estado={ultimo} />}
      </div>
    </div>
  );
}

/* ---------- Dados ---------- */

export function Dados({ nome, email, perfil }: { nome: string; email: string; perfil: string }) {
  const [estado, acao] = useActionState(salvarDados, inicial);
  return (
    <form action={acao} className={estilos.form}>
      <label className={base.campo}>
        <span>Nome</span>
        <input name="nome" className={base.entrada} defaultValue={nome} required minLength={2} maxLength={80} />
      </label>
      <label className={base.campo}>
        <span>E-mail</span>
        <input className={`${base.entrada} ${estilos.somenteLeitura}`} value={email} readOnly />
        <small>
          Perfil de acesso: {perfil}. Para trocar o e-mail ou o perfil, fale com um administrador.
        </small>
      </label>
      <Mensagem estado={estado} />
      <div>
        <Enviar icone={<Save size={16} aria-hidden="true" />}>Salvar nome</Enviar>
      </div>
    </form>
  );
}

/* ---------- Senha ---------- */

export function TrocarSenha({ senhaMinimo }: { senhaMinimo: number }) {
  const [estado, acao] = useActionState(mudarSenha, inicial);
  const ref = useLimparAoConcluir(estado);
  return (
    <form ref={ref} action={acao} className={estilos.form}>
      <label className={base.campo}>
        <span>Senha atual</span>
        <input name="atual" type="password" className={base.entrada} autoComplete="current-password" required />
      </label>
      <label className={base.campo}>
        <span>Nova senha</span>
        <input
          name="senha"
          type="password"
          className={base.entrada}
          autoComplete="new-password"
          required
          minLength={senhaMinimo}
        />
        <small>Pelo menos {senhaMinimo} caracteres. Uma frase longa funciona bem.</small>
      </label>
      <label className={base.campo}>
        <span>Confirme a nova senha</span>
        <input name="confirmacao" type="password" className={base.entrada} autoComplete="new-password" required />
      </label>
      <Mensagem estado={estado} />
      <div>
        <Enviar icone={<KeyRound size={16} aria-hidden="true" />}>Trocar senha</Enviar>
      </div>
    </form>
  );
}

/* ---------- Códigos de recuperação ---------- */

function ListaCodigos({ codigos }: { codigos: string[] }) {
  const texto = codigos.join("\n");
  return (
    <>
      <p className={base.aviso} role="status">
        <CircleAlert size={16} aria-hidden="true" />
        Guarde estes códigos agora: eles não serão mostrados de novo, e os anteriores deixaram de valer.
      </p>
      <ol className={estilos.codigos}>
        {codigos.map((c) => (
          <li key={c}>{c}</li>
        ))}
      </ol>
      <div className={estilos.fotoBotoes}>
        <Copiar texto={texto} rotulo="Copiar códigos" />
        <button
          type="button"
          className={base.botaoPequeno}
          onClick={() => {
            const url = URL.createObjectURL(
              new Blob([`Códigos de recuperação do DEVHub\nCada um funciona uma única vez.\n\n${texto}\n`], {
                type: "text/plain;charset=utf-8",
              }),
            );
            const a = document.createElement("a");
            a.href = url;
            a.download = "devhub-codigos-de-recuperacao.txt";
            a.click();
            URL.revokeObjectURL(url);
          }}
        >
          <Download size={15} aria-hidden="true" />
          Baixar .txt
        </button>
      </div>
    </>
  );
}

function CampoCodigo({ rotulo }: { rotulo: string }) {
  return (
    <label className={base.campo}>
      <span>{rotulo}</span>
      <input
        name="codigo"
        className={`${base.entrada} ${estilos.codigoApp}`}
        inputMode="numeric"
        autoComplete="one-time-code"
        maxLength={9}
        required
        placeholder="000000"
      />
    </label>
  );
}

export function NovosCodigos() {
  const [estado, acao] = useActionState(novosCodigos, inicial);
  const ref = useLimparAoConcluir(estado);
  if (estado.codigos) return <ListaCodigos codigos={estado.codigos} />;
  return (
    <form ref={ref} action={acao} className={estilos.linha}>
      <CampoCodigo rotulo="Código do app (ou um código de recuperação)" />
      <Enviar icone={<RefreshCw size={16} aria-hidden="true" />} classe={base.botaoSecundario} pendente="Gerando…">
        Gerar novos códigos
      </Enviar>
      <div style={{ flexBasis: "100%" }}>
        <Mensagem estado={estado} />
      </div>
    </form>
  );
}

/* ---------- Troca do app autenticador ---------- */

export function TrocarApp() {
  const [aberto, setAberto] = useState(false);
  const [estado, iniciar] = useActionState(iniciarTrocaApp, inicial);

  if (estado.qrSvg && estado.chave) {
    return <ConfirmarApp qrSvg={estado.qrSvg} chave={estado.chave} />;
  }
  if (!aberto) {
    return (
      <div>
        <button type="button" className={base.botaoSecundario} onClick={() => setAberto(true)}>
          <Smartphone size={16} aria-hidden="true" />
          Trocar de celular ou de app
        </button>
      </div>
    );
  }
  return (
    <form action={iniciar} className={estilos.linha}>
      <label className={base.campo}>
        <span>Confirme com a sua senha</span>
        <input name="senha" type="password" className={base.entrada} autoComplete="current-password" required />
      </label>
      <Enviar icone={<ShieldCheck size={16} aria-hidden="true" />} pendente="Conferindo…">
        Continuar
      </Enviar>
      <button type="button" className={base.botaoSecundario} onClick={() => setAberto(false)}>
        Cancelar
      </button>
      <div style={{ flexBasis: "100%" }}>
        <Mensagem estado={estado} />
      </div>
    </form>
  );
}

function ConfirmarApp({ qrSvg, chave }: { qrSvg: string; chave: string }) {
  const [estado, confirmar] = useActionState(confirmarTrocaApp, { qrSvg, chave });
  const [cancelado, setCancelado] = useState(false);

  if (estado.codigos) {
    return (
      <>
        <Mensagem estado={{ ok: estado.ok }} />
        <ListaCodigos codigos={estado.codigos} />
      </>
    );
  }
  if (cancelado) return <TrocarApp />;

  return (
    <ol className={estilos.passos}>
      <li>
        <p>No app novo, adicione uma conta e escaneie o QR code.</p>
        {/* SVG gerado no servidor pela biblioteca qrcode a partir da URI otpauth:// do próprio DEVHub. */}
        <div
          className={estilos.qr}
          role="img"
          aria-label="QR code para o app autenticador"
          dangerouslySetInnerHTML={{ __html: qrSvg }}
          style={{ marginTop: "var(--e-3)" }}
        />
        <details style={{ marginTop: "var(--e-3)" }}>
          <summary className={estilos.nota}>Não consegue escanear? Digite a chave</summary>
          <code className={estilos.chave}>{chave}</code>
        </details>
      </li>
      <li>
        <p>Digite o código que o app novo mostrar. Só depois disso o app antigo deixa de funcionar.</p>
        <form action={confirmar} className={estilos.linha} style={{ marginTop: "var(--e-3)" }}>
          <CampoCodigo rotulo="Código do app novo" />
          <Enviar icone={<ShieldCheck size={16} aria-hidden="true" />} pendente="Conferindo…">
            Confirmar troca
          </Enviar>
          <button
            type="button"
            className={base.botaoSecundario}
            onClick={async () => {
              await cancelarTrocaApp();
              setCancelado(true);
            }}
          >
            Cancelar
          </button>
          <div style={{ flexBasis: "100%" }}>
            <Mensagem estado={{ erro: estado.erro }} />
          </div>
        </form>
      </li>
    </ol>
  );
}

/* ---------- Sessões ---------- */

export interface SessaoVista {
  id: string;
  dispositivo: string;
  movel: boolean;
  detalhe: string;
  atual: boolean;
}

export function Sessoes({ sessoes }: { sessoes: SessaoVista[] }) {
  const [estado, encerrar] = useActionState(encerrarSessao, inicial);
  const [estadoOutras, encerrarTodas] = useActionState(encerrarOutras, inicial);
  const outras = sessoes.filter((s) => !s.atual).length;

  return (
    <>
      <ul className={estilos.sessoes}>
        {sessoes.map((s) => {
          const Icone = s.movel ? Smartphone : Monitor;
          return (
            <li key={s.id} className={estilos.sessao}>
              <span className={estilos.sessaoIcone}>
                <Icone size={20} aria-hidden="true" />
              </span>
              <span className={estilos.sessaoTexto}>
                <strong>{s.dispositivo}</strong>{" "}
                {s.atual && <span className={`${base.selo} ${base.seloRoxo}`}>Esta sessão</span>}
                <small>{s.detalhe}</small>
              </span>
              {!s.atual && (
                <form action={encerrar}>
                  <input type="hidden" name="sessao" value={s.id} />
                  <Enviar
                    icone={<LogOut size={15} aria-hidden="true" />}
                    classe={base.botaoPequeno}
                    pendente="Encerrando…"
                  >
                    Encerrar
                  </Enviar>
                </form>
              )}
            </li>
          );
        })}
      </ul>
      <div className={estilos.rodapeSessoes}>
        <div>
          <Mensagem estado={estadoOutras.ok || estadoOutras.erro ? estadoOutras : estado} />
          {!estado.ok && !estado.erro && !estadoOutras.ok && (
            <p className={estilos.nota}>Não reconhece alguma? Encerre e troque a sua senha.</p>
          )}
        </div>
        {outras > 0 && (
          <form action={encerrarTodas}>
            <Enviar icone={<LogOut size={16} aria-hidden="true" />} classe={base.botaoPerigo} pendente="Encerrando…">
              Encerrar as outras {outras === 1 ? "sessão" : `${outras} sessões`}
            </Enviar>
          </form>
        )}
      </div>
    </>
  );
}
