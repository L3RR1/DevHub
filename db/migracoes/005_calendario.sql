-- Tipos de marcação do calendário (configuráveis). O vermelho fica reservado aos feriados.
CREATE TABLE tipos_marcacao (
  id         smallserial PRIMARY KEY,
  nome       text NOT NULL,
  cor        text NOT NULL CHECK (cor IN ('roxo', 'azul', 'amarelo', 'verde')),
  -- Marcação de uma pessoa específica (ex.: férias de um membro).
  por_pessoa boolean NOT NULL DEFAULT false,
  ordem      smallint NOT NULL DEFAULT 0
);
CREATE UNIQUE INDEX tipos_marcacao_nome ON tipos_marcacao (lower(nome));

INSERT INTO tipos_marcacao (nome, cor, por_pessoa, ordem) VALUES
  ('Férias gerais', 'verde', false, 1),
  ('Férias', 'amarelo', true, 2),
  ('Evento', 'azul', false, 3),
  ('Folga', 'roxo', true, 4);

CREATE TABLE marcacoes (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tipo_id    smallint NOT NULL REFERENCES tipos_marcacao (id),
  titulo     text NOT NULL,
  descricao  text NOT NULL DEFAULT '',
  inicio     date NOT NULL,
  fim        date NOT NULL,
  pessoa_id  uuid REFERENCES usuarios (id) ON DELETE CASCADE,
  criado_por uuid REFERENCES usuarios (id) ON DELETE SET NULL,
  criado_em  timestamptz NOT NULL DEFAULT now(),
  CHECK (fim >= inicio)
);
CREATE INDEX marcacoes_periodo ON marcacoes (inicio, fim);
