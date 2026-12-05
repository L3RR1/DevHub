import estilos from "./Avatar.module.css";

export function iniciais(nome: string) {
  const partes = nome.trim().split(/\s+/);
  return ((partes[0]?.[0] ?? "") + (partes.length > 1 ? partes[partes.length - 1][0] : "")).toUpperCase();
}

export function urlFoto(usuarioId: string, versao: number) {
  return `/fotos/${usuarioId}?v=${versao}`;
}

interface Props {
  usuarioId: string;
  nome: string;
  fotoVersao: number | null;
  /** Lado em pixels. */
  tamanho?: number;
  /** Mostra uma prévia local no lugar da foto salva (usado ao escolher uma foto nova). */
  previa?: string | null;
}

/** Foto de perfil ou, sem foto, as iniciais no círculo roxo. Decorativo: o nome sempre aparece ao lado. */
export function Avatar({ usuarioId, nome, fotoVersao, tamanho = 34, previa }: Props) {
  const src = previa ?? (fotoVersao !== null ? urlFoto(usuarioId, fotoVersao) : null);
  return (
    <span
      className={estilos.avatar}
      style={{ width: tamanho, height: tamanho, fontSize: Math.round(tamanho * 0.42) }}
      aria-hidden="true"
    >
      {src ? (
        // Imagem protegida por login: o otimizador do next/image não teria o cookie para buscá-la.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" width={tamanho} height={tamanho} className={estilos.foto} decoding="async" />
      ) : (
        iniciais(nome)
      )}
    </span>
  );
}
