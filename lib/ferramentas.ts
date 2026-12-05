// Catálogo das ferramentas embutidas. Compartilhado entre servidor e cliente.
// Uma ferramenta nova entra aqui e ganha o seu componente em components/ferramentas.

import { Binary, Braces, Clock, Fingerprint, Hash, KeyRound, KeySquare, Link2 } from "lucide-react";

export interface Ferramenta {
  slug: string;
  nome: string;
  descricao: string;
  Icone: typeof Braces;
}

export const FERRAMENTAS: Ferramenta[] = [
  {
    slug: "json",
    nome: "Formatar JSON",
    descricao: "Valida, indenta ou minifica um JSON e aponta onde está o erro.",
    Icone: Braces,
  },
  {
    slug: "jwt",
    nome: "Decodificar JWT",
    descricao: "Mostra o cabeçalho e o conteúdo de um token, com as datas de validade.",
    Icone: KeySquare,
  },
  {
    slug: "uuid",
    nome: "Gerar UUID",
    descricao: "Gera um ou vários UUIDs v4, com ou sem hífens.",
    Icone: Fingerprint,
  },
  {
    slug: "senha",
    nome: "Gerar senha",
    descricao: "Senhas aleatórias com o tamanho e os caracteres que você escolher.",
    Icone: KeyRound,
  },
  {
    slug: "base64",
    nome: "Base64",
    descricao: "Codifica e decodifica texto em Base64, inclusive a variante para URL.",
    Icone: Binary,
  },
  {
    slug: "url",
    nome: "Codificar URL",
    descricao: "Codifica e decodifica texto para URL e separa os parâmetros de um link.",
    Icone: Link2,
  },
  {
    slug: "timestamp",
    nome: "Converter timestamp",
    descricao: "Converte timestamp Unix em data no horário de São Paulo e vice-versa.",
    Icone: Clock,
  },
  {
    slug: "hash",
    nome: "Gerar hash",
    descricao: "Calcula SHA-1, SHA-256, SHA-384 e SHA-512 de um texto.",
    Icone: Hash,
  },
];

export function ferramentaPorSlug(slug: string): Ferramenta | undefined {
  return FERRAMENTAS.find((f) => f.slug === slug);
}
