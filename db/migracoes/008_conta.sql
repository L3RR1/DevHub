-- Foto de perfil. Fica numa tabela à parte para que as consultas de usuário não carreguem os bytes.
-- O navegador já recorta e reduz a imagem para 256x256 antes de enviar; o servidor só aceita PNG, JPEG ou WebP.
CREATE TABLE fotos_usuario (
  usuario_id    uuid PRIMARY KEY REFERENCES usuarios (id) ON DELETE CASCADE,
  conteudo      bytea NOT NULL CHECK (octet_length(conteudo) <= 512 * 1024),
  tipo          text NOT NULL CHECK (tipo IN ('image/png', 'image/jpeg', 'image/webp')),
  atualizada_em timestamptz NOT NULL DEFAULT now()
);
