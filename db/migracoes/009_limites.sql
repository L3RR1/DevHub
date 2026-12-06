-- Limites de tentativas (login e segundo fator). Cada tentativa é contada ANTES da conferência,
-- numa única instrução, então tentativas simultâneas não passam do limite.
-- Chaves: 'ip:<ip>', 'email-ip:<email>|<ip>', 'conta:<email>', 'mfa:<usuario>'.
-- As colunas usuarios.falhas_login e usuarios.bloqueado_ate deixam de ser usadas.
CREATE TABLE limites_tentativas (
  chave       text PRIMARY KEY,
  tentativas  integer NOT NULL,
  janela_ate  timestamptz NOT NULL
);

CREATE INDEX limites_tentativas_janela ON limites_tentativas (janela_ate);
