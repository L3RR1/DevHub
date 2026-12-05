-- Último passo TOTP (janela de 30 s) aceito: impede reutilizar o mesmo código.
ALTER TABLE usuarios ADD COLUMN totp_ultimo_passo bigint;
