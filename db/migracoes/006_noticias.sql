-- Notícias: temas e fontes (feeds RSS/Atom) configuráveis; as notícias são coletadas dos feeds.
CREATE TABLE temas_noticia (
  id    smallserial PRIMARY KEY,
  slug  text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  nome  text NOT NULL,
  ordem smallint NOT NULL DEFAULT 0
);
CREATE UNIQUE INDEX temas_noticia_nome ON temas_noticia (lower(nome));

INSERT INTO temas_noticia (slug, nome, ordem) VALUES
  ('desenvolvimento', 'Desenvolvimento', 1),
  ('ia', 'IA', 2),
  ('negocios', 'Negócios', 3),
  ('futebol', 'Futebol', 4),
  ('jogos', 'Jogos', 5);

CREATE TABLE fontes_noticia (
  id            serial PRIMARY KEY,
  tema_id       smallint NOT NULL REFERENCES temas_noticia (id),
  nome          text NOT NULL,
  url           text NOT NULL CHECK (url ~ '^https?://'),
  site          text,
  idioma        text CHECK (idioma IN ('pt', 'en', 'es')),
  ativa         boolean NOT NULL DEFAULT true,
  -- Estado da última coleta.
  verificada_em timestamptz,
  ultimo_erro   text,
  falhas        smallint NOT NULL DEFAULT 0,
  criado_em     timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX fontes_noticia_url ON fontes_noticia (lower(url));

-- Seleção inicial: feeds ativos e rápidos, testados em 03/12/2026.
INSERT INTO fontes_noticia (tema_id, nome, url, site, idioma)
SELECT t.id, f.nome, f.url, f.site, f.idioma
FROM (VALUES
  ('desenvolvimento', 'Hacker News', 'https://hnrss.org/frontpage?points=150', 'https://news.ycombinator.com', 'en'),
  ('desenvolvimento', 'TabNews', 'https://www.tabnews.com.br/recentes/rss', 'https://www.tabnews.com.br', 'pt'),
  ('desenvolvimento', 'GitHub Blog', 'https://github.blog/feed/', 'https://github.blog', 'en'),
  ('desenvolvimento', 'The Pragmatic Engineer', 'https://newsletter.pragmaticengineer.com/feed', 'https://newsletter.pragmaticengineer.com', 'en'),
  ('desenvolvimento', 'InfoQ', 'https://feed.infoq.com/', 'https://www.infoq.com', 'en'),
  ('desenvolvimento', 'Tecnoblog', 'https://tecnoblog.net/feed/', 'https://tecnoblog.net', 'pt'),
  ('ia', 'OpenAI', 'https://openai.com/news/rss.xml', 'https://openai.com/news', 'en'),
  ('ia', 'Google AI', 'https://blog.google/technology/ai/rss/', 'https://blog.google/technology/ai', 'en'),
  ('ia', 'Hugging Face', 'https://huggingface.co/blog/feed.xml', 'https://huggingface.co/blog', 'en'),
  ('ia', 'Simon Willison', 'https://simonwillison.net/atom/everything/', 'https://simonwillison.net', 'en'),
  ('ia', 'The Decoder', 'https://the-decoder.com/feed/', 'https://the-decoder.com', 'en'),
  ('ia', 'TechCrunch IA', 'https://techcrunch.com/category/artificial-intelligence/feed/', 'https://techcrunch.com/category/artificial-intelligence', 'en'),
  ('negocios', 'Brazil Journal', 'https://braziljournal.com/feed/', 'https://braziljournal.com', 'pt'),
  ('negocios', 'NeoFeed', 'https://neofeed.com.br/feed/', 'https://neofeed.com.br', 'pt'),
  ('negocios', 'InfoMoney', 'https://www.infomoney.com.br/feed/', 'https://www.infomoney.com.br', 'pt'),
  ('negocios', 'Bloomberg Línea', 'https://www.bloomberglinea.com.br/arc/outboundfeeds/rss/?outputType=xml', 'https://www.bloomberglinea.com.br', 'pt'),
  ('negocios', 'Valor Investe', 'https://valorinveste.globo.com/rss/valorinveste', 'https://valorinveste.globo.com', 'pt'),
  ('negocios', 'TechCrunch', 'https://techcrunch.com/feed/', 'https://techcrunch.com', 'en'),
  ('futebol', 'ge', 'https://ge.globo.com/rss/ge/futebol/', 'https://ge.globo.com/futebol', 'pt'),
  ('futebol', 'Trivela', 'https://trivela.com.br/feed/', 'https://trivela.com.br', 'pt'),
  ('futebol', 'Placar', 'https://placar.com.br/feed/', 'https://placar.com.br', 'pt'),
  ('futebol', 'ESPN Brasil', 'https://www.espn.com.br/rss/futebol', 'https://www.espn.com.br/futebol', 'pt'),
  ('futebol', 'Gazeta Esportiva', 'https://www.gazetaesportiva.com/feed/', 'https://www.gazetaesportiva.com', 'pt'),
  ('jogos', 'IGN Brasil', 'https://br.ign.com/feed.xml', 'https://br.ign.com', 'pt'),
  ('jogos', 'Polygon', 'https://www.polygon.com/rss/index.xml', 'https://www.polygon.com', 'en'),
  ('jogos', 'Eurogamer', 'https://www.eurogamer.net/feed', 'https://www.eurogamer.net', 'en'),
  ('jogos', 'PC Gamer', 'https://www.pcgamer.com/rss/', 'https://www.pcgamer.com', 'en'),
  ('jogos', 'Game Developer', 'https://www.gamedeveloper.com/rss.xml', 'https://www.gamedeveloper.com', 'en'),
  ('jogos', 'MeuPlayStation', 'https://meups.com.br/feed/', 'https://meups.com.br', 'pt')
) AS f (tema, nome, url, site, idioma)
JOIN temas_noticia t ON t.slug = f.tema;

CREATE TABLE noticias (
  id           bigserial PRIMARY KEY,
  fonte_id     integer NOT NULL REFERENCES fontes_noticia (id) ON DELETE CASCADE,
  guid         text NOT NULL,
  titulo       text NOT NULL,
  link         text NOT NULL CHECK (link ~ '^https?://'),
  resumo       text NOT NULL DEFAULT '',
  imagem       text CHECK (imagem ~ '^https://'),
  publicada_em timestamptz NOT NULL,
  coletada_em  timestamptz NOT NULL DEFAULT now(),
  UNIQUE (fonte_id, guid)
);
CREATE INDEX noticias_publicada ON noticias (publicada_em DESC);

-- Uma linha só: controla para que apenas uma coleta rode por vez e quando foi a última.
CREATE TABLE noticias_coleta (
  id           boolean PRIMARY KEY DEFAULT true CHECK (id),
  iniciada_em  timestamptz,
  concluida_em timestamptz
);
INSERT INTO noticias_coleta DEFAULT VALUES;

-- Notícias têm só ver e configurar; o Membro já tem "ver" (migração 003).
