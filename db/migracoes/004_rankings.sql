-- Rankings configuráveis: cada um tem critérios com peso, itens (ex.: lugares) e avaliações.
CREATE TABLE rankings (
  id           smallserial PRIMARY KEY,
  slug         text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  nome         text NOT NULL,
  descricao    text NOT NULL DEFAULT '',
  -- Como chamar o que é avaliado: "lugar"/"lugares", "jogo"/"jogos"...
  item_singular text NOT NULL DEFAULT 'item',
  item_plural   text NOT NULL DEFAULT 'itens',
  ordem        smallint NOT NULL DEFAULT 0,
  criado_por   uuid REFERENCES usuarios (id) ON DELETE SET NULL,
  criado_em    timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE criterios (
  id         serial PRIMARY KEY,
  ranking_id smallint NOT NULL REFERENCES rankings (id) ON DELETE CASCADE,
  nome       text NOT NULL,
  peso       smallint NOT NULL CHECK (peso BETWEEN 1 AND 10),
  ordem      smallint NOT NULL DEFAULT 0
);
CREATE UNIQUE INDEX criterios_nome_unico ON criterios (ranking_id, lower(nome));

CREATE TABLE itens (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ranking_id smallint NOT NULL REFERENCES rankings (id) ON DELETE CASCADE,
  nome       text NOT NULL,
  categoria  text NOT NULL DEFAULT '',
  observacao text NOT NULL DEFAULT '',
  ativo      boolean NOT NULL DEFAULT true,
  criado_por uuid REFERENCES usuarios (id) ON DELETE SET NULL,
  criado_em  timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX itens_nome_unico ON itens (ranking_id, lower(nome)) WHERE ativo;

-- Uma avaliação por visita: a mesma pessoa pode avaliar o mesmo item várias vezes.
CREATE TABLE avaliacoes (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  item_id     uuid NOT NULL REFERENCES itens (id) ON DELETE CASCADE,
  usuario_id  uuid REFERENCES usuarios (id) ON DELETE SET NULL,
  data_visita date NOT NULL,
  comentario  text NOT NULL DEFAULT '',
  criada_em   timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX avaliacoes_item ON avaliacoes (item_id);

CREATE TABLE avaliacao_notas (
  avaliacao_id uuid NOT NULL REFERENCES avaliacoes (id) ON DELETE CASCADE,
  criterio_id  integer NOT NULL REFERENCES criterios (id) ON DELETE CASCADE,
  nota         smallint NOT NULL CHECK (nota BETWEEN 1 AND 10),
  PRIMARY KEY (avaliacao_id, criterio_id)
);

-- O primeiro ranking: almoço.
WITH r AS (
  INSERT INTO rankings (slug, nome, descricao, item_singular, item_plural)
  VALUES ('almoco', 'Almoço', 'Onde o time almoça, avaliado a cada visita.', 'lugar', 'lugares')
  RETURNING id
)
INSERT INTO criterios (ranking_id, nome, peso, ordem)
SELECT r.id, c.nome, c.peso, c.ordem
FROM r, (VALUES ('Comida', 3, 1), ('Preço', 2, 2), ('Atendimento', 1, 3), ('Tempo', 1, 4)) AS c (nome, peso, ordem);
