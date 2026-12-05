-- O que cada perfil pode fazer em cada página. O perfil Administrador ignora esta tabela (acesso total).
CREATE TABLE permissoes (
  perfil_id  smallint NOT NULL REFERENCES perfis (id) ON DELETE CASCADE,
  pagina     text NOT NULL,
  ver        boolean NOT NULL DEFAULT false,
  criar      boolean NOT NULL DEFAULT false,
  editar     boolean NOT NULL DEFAULT false,
  configurar boolean NOT NULL DEFAULT false,
  PRIMARY KEY (perfil_id, pagina)
);

-- Páginas liberadas para visitantes sem login (só leitura).
CREATE TABLE paginas_publicas (
  pagina     text PRIMARY KEY,
  liberada_em timestamptz NOT NULL DEFAULT now()
);

-- Contas criadas pelo administrador recebem senha temporária, trocada no primeiro acesso.
ALTER TABLE usuarios ADD COLUMN senha_temporaria boolean NOT NULL DEFAULT false;

-- Padrão do perfil Membro: vê tudo, cria e edita nos rankings e no calendário.
INSERT INTO permissoes (perfil_id, pagina, ver, criar, editar, configurar)
SELECT p.id, v.pagina, v.ver, v.criar, v.editar, false
FROM perfis p,
     (VALUES ('rankings', true, true, true),
             ('calendario', true, true, true),
             ('noticias', true, false, false),
             ('ferramentas', true, false, false)) AS v (pagina, ver, criar, editar)
WHERE p.nome = 'Membro';

-- Membro deixa de ser perfil de sistema: pode ser renomeado ou excluído.
UPDATE perfis SET sistema = false WHERE nome = 'Membro';
