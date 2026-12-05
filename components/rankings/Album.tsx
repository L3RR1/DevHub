import Link from "next/link";
import { Plus } from "lucide-react";
import type { Criterio, ItemPontuado } from "@/lib/rankings";
import { fmtNota, plural } from "@/lib/formatos";
import estilos from "./Album.module.css";

interface Props {
  slug: string;
  itens: ItemPontuado[];
  criterios: Criterio[];
  itemSingular: string;
  podeCriar: boolean;
  /** Página do ranking: grade mais larga. */
  amplo?: boolean;
  /** Na home: quantas figurinhas coladas e quantas vazias mostrar. */
  maxAvaliados?: number;
  maxVazios?: number;
}

export function Album({
  slug,
  itens,
  criterios,
  itemSingular,
  podeCriar,
  amplo = false,
  maxAvaliados = Infinity,
  maxVazios = Infinity,
}: Props) {
  const avaliados = itens.filter((i) => i.pontos !== null).slice(0, maxAvaliados);
  const vazios = itens.filter((i) => i.pontos === null).slice(0, maxVazios);
  const [lider, ...demais] = avaliados;
  const base = `/rankings/${slug}`;

  return (
    <ol className={`${estilos.album} ${amplo ? estilos.amplo : ""}`}>
      {lider && (
        <li className={estilos.lider}>
          <Link href={`${base}/${lider.id}`} className={estilos.figurinha}>
            <span className={estilos.faixa}>
              <span className={estilos.numero} aria-label="1º lugar">
                1
              </span>
              {lider.categoria}
            </span>
            <span className={estilos.figCorpo}>
              <span className={estilos.figNome}>{lider.nome}</span>
              <span className={estilos.figPontos}>
                {fmtNota.format(lider.pontos!)}
                <span>pontos</span>
              </span>
              <span className={estilos.criterios}>
                {criterios
                  .filter((c) => lider.medias[c.id] !== undefined)
                  .map((c) => (
                    <span key={c.id}>
                      <span>{c.nome}</span>
                      <strong>{fmtNota.format(lider.medias[c.id])}</strong>
                    </span>
                  ))}
              </span>
              <span className={estilos.figRodape}>{plural(lider.avaliacoes, "avaliação", "avaliações")}</span>
            </span>
          </Link>
        </li>
      )}

      {demais.map((item, i) => (
        <li key={item.id}>
          <Link href={`${base}/${item.id}`} className={estilos.figurinha}>
            <span className={estilos.faixa}>
              <span className={estilos.numero} aria-label={`${i + 2}º lugar`}>
                {i + 2}
              </span>
              {item.categoria}
            </span>
            <span className={estilos.figCorpo}>
              <span className={estilos.figNome}>{item.nome}</span>
              <span className={estilos.figPontosPequeno}>
                {fmtNota.format(item.pontos!)}
                <span>pontos</span>
              </span>
              <span className={estilos.figRodape}>{plural(item.avaliacoes, "avaliação", "avaliações")}</span>
            </span>
          </Link>
        </li>
      ))}

      {vazios.map((item, i) => {
        const posicao = avaliados.length + i + 1;
        return (
          <li key={item.id} className={estilos.vazia}>
            <span className={estilos.numeroVazio} aria-label={`Figurinha ${posicao}, ainda não colada`}>
              {posicao}
            </span>
            <Link href={`${base}/${item.id}`} className={estilos.figNome}>
              {item.nome}
            </Link>
            <span className={estilos.figRodape}>Falta colar: sem avaliações</span>
            {podeCriar && (
              <Link href={`${base}/avaliar?item=${item.id}`} className={estilos.botaoContorno}>
                Ser o primeiro
              </Link>
            )}
          </li>
        );
      })}

      {podeCriar && (
        <li className={estilos.celulaCadastrar}>
          <Link href={`${base}/novo`} className={estilos.cadastrar}>
            <Plus size={16} aria-hidden="true" />
            Cadastrar {itemSingular}
          </Link>
        </li>
      )}
    </ol>
  );
}
