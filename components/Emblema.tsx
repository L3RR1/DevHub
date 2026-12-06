import Image from "next/image";

// Emblemas ilustrados da marca (fantasma + raio roxo), em public/emblemas.
// São decorativos: o texto ao lado sempre diz o que é, por isso alt vazio.
// Para ícones pequenos de interface (menu, botões) continue usando lucide-react.

export type NomeEmblema =
  | "marca"
  | "inicio"
  | "rankings"
  | "calendario"
  | "noticias"
  | "ferramentas"
  | "conta"
  | "usuarios"
  | "perfis"
  | "entrar"
  | "mfa"
  | "sem-acesso"
  | "erro"
  | "nao-encontrado"
  | "json"
  | "jwt"
  | "uuid"
  | "senha"
  | "base64"
  | "url"
  | "timestamp"
  | "hash";

interface Props {
  nome: NomeEmblema;
  tamanho?: number;
  className?: string;
}

export function Emblema({ nome, tamanho = 56, className }: Props) {
  return (
    <Image
      src={`/emblemas/${nome}.webp`}
      alt=""
      aria-hidden="true"
      width={tamanho}
      height={tamanho}
      className={className}
    />
  );
}
