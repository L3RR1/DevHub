-- Perfis de acesso. As permissões por página entram numa migração própria.
CREATE TABLE perfis (
  id            smallserial PRIMARY KEY,
  nome          text NOT NULL UNIQUE,
  descricao     text NOT NULL DEFAULT '',
  administrador boolean NOT NULL DEFAULT false,
  sistema       boolean NOT NULL DEFAULT false,
  criado_em     timestamptz NOT NULL DEFAULT now()
);

INSERT INTO perfis (nome, descricao, administrador, sistema) VALUES
  ('Administrador', 'Acesso total, incluindo usuários e perfis.', true, true),
  ('Membro', 'Acesso padrão do time.', false, true);

CREATE TABLE usuarios (
  id                     uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nome                   text NOT NULL,
  email                  text NOT NULL,
  senha_hash             text NOT NULL,
  perfil_id              smallint NOT NULL REFERENCES perfis (id),
  -- Segredo TOTP cifrado (AES-256-GCM). O pendente vale só durante a configuração.
  totp_segredo           text,
  totp_segredo_pendente  text,
  totp_ativo             boolean NOT NULL DEFAULT false,
  falhas_login           smallint NOT NULL DEFAULT 0,
  bloqueado_ate          timestamptz,
  ativo                  boolean NOT NULL DEFAULT true,
  criado_em              timestamptz NOT NULL DEFAULT now(),
  atualizado_em          timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX usuarios_email_unico ON usuarios (lower(email));

-- O cookie guarda um token aleatório; o banco guarda só o hash SHA-256 dele.
CREATE TABLE sessoes (
  token_hash  text PRIMARY KEY,
  usuario_id  uuid NOT NULL REFERENCES usuarios (id) ON DELETE CASCADE,
  mfa_ok      boolean NOT NULL DEFAULT false,
  criada_em   timestamptz NOT NULL DEFAULT now(),
  expira_em   timestamptz NOT NULL,
  ultimo_uso  timestamptz NOT NULL DEFAULT now(),
  ip          text,
  user_agent  text
);

CREATE INDEX sessoes_usuario ON sessoes (usuario_id);
CREATE INDEX sessoes_expira ON sessoes (expira_em);

CREATE TABLE codigos_recuperacao (
  id           bigserial PRIMARY KEY,
  usuario_id   uuid NOT NULL REFERENCES usuarios (id) ON DELETE CASCADE,
  codigo_hash  text NOT NULL,
  usado_em     timestamptz
);

CREATE INDEX codigos_recuperacao_usuario ON codigos_recuperacao (usuario_id);
