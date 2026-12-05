-- Ferramentas embutidas: o catálogo fica no código (lib/ferramentas.ts).
-- Aqui ficam só as que quem configura escondeu do time.
CREATE TABLE ferramentas_ocultas (
  slug        text PRIMARY KEY CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  ocultada_em timestamptz NOT NULL DEFAULT now()
);
