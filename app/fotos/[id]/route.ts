import { usuarioOpcional } from "@/lib/auth";
import { lerFoto } from "@/lib/conta";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Foto de perfil. Só para quem está logado. A URL leva ?v=<versão>, então pode ficar em cache por muito tempo:
 * uma foto nova muda a URL.
 */
export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const naoEncontrada = () => new Response(null, { status: 404, headers: { "Cache-Control": "no-store" } });
  if (!UUID.test(id) || !(await usuarioOpcional())) return naoEncontrada();

  const foto = await lerFoto(id);
  if (!foto) return naoEncontrada();

  return new Response(Buffer.from(foto.conteudo), {
    headers: {
      "Content-Type": foto.tipo,
      "Cache-Control": "private, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; sandbox",
    },
  });
}
