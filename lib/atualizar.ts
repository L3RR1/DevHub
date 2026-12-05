import "server-only";
import { revalidatePath } from "next/cache";

/**
 * Depois de mudar dados: invalida todas as páginas, inclusive as que o navegador já visitou.
 * Sem isso, um redirect para uma página já vista pode mostrar a versão antiga.
 */
export function atualizarPaginas() {
  revalidatePath("/", "layout");
}
