// Catálogo das páginas que têm permissões configuráveis. Compartilhado entre servidor e cliente.

export const ACOES = ["ver", "criar", "editar", "configurar"] as const;
export type Acao = (typeof ACOES)[number];

export const ROTULO_ACAO: Record<Acao, string> = {
  ver: "Ver",
  criar: "Criar",
  editar: "Editar",
  configurar: "Configurar",
};

export interface Pagina {
  chave: ChavePagina;
  nome: string;
  rota: string;
  /** O que cada ação significa nesta página. Ações ausentes não se aplicam. */
  acoes: Partial<Record<Acao, string>>;
}

export type ChavePagina = "rankings" | "calendario" | "noticias" | "ferramentas";

export const PAGINAS: Pagina[] = [
  {
    chave: "rankings",
    nome: "Rankings",
    rota: "/rankings",
    acoes: {
      ver: "Ver rankings e notas",
      criar: "Cadastrar lugares e avaliar",
      editar: "Editar e remover lugares",
      configurar: "Criar rankings, critérios e pesos",
    },
  },
  {
    chave: "calendario",
    nome: "Calendário",
    rota: "/calendario",
    acoes: {
      ver: "Ver feriados e marcações",
      criar: "Adicionar marcações",
      editar: "Editar e remover marcações",
      configurar: "Configurar tipos de marcação",
    },
  },
  {
    chave: "noticias",
    nome: "Notícias",
    rota: "/noticias",
    acoes: {
      ver: "Ler as notícias",
      configurar: "Escolher fontes e temas",
    },
  },
  {
    chave: "ferramentas",
    nome: "Ferramentas",
    rota: "/ferramentas",
    acoes: {
      ver: "Usar as ferramentas",
      configurar: "Escolher quais ferramentas aparecem",
    },
  },
];

export type Permissoes = Record<ChavePagina, Record<Acao, boolean>>;

export function paginaPorChave(chave: string): Pagina | undefined {
  return PAGINAS.find((p) => p.chave === chave);
}
