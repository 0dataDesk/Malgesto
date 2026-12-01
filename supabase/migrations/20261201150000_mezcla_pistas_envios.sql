-- Envíos de cada pista a los retornos: [{retorno, nivel}]. Un solo elemento con retorno "Ninguno" = confirmado sin envíos.
ALTER TABLE malgesto_app.mezcla_pistas ADD COLUMN IF NOT EXISTS envios jsonb NOT NULL DEFAULT '[]';
