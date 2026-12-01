-- Biblioteca de mezcla (memoria de WaveFactory): artista > canción > pista (instrumento) > cadena > plug.
-- Se captura desde las conversaciones de Cosmo; la app es solo consulta (RLS activa, sin políticas: solo servidor).
-- Los valores de cada plug son jsonb ([{control, valor, nota}]) para agregar campos sin migrar.
CREATE TABLE IF NOT EXISTS malgesto_app.mezcla_artistas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  banda_id uuid NOT NULL REFERENCES malgesto_app.bandas(id) ON DELETE CASCADE,
  nombre text NOT NULL,
  notas text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS malgesto_app.mezcla_canciones (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  artista_id uuid NOT NULL REFERENCES malgesto_app.mezcla_artistas(id) ON DELETE CASCADE,
  nombre text NOT NULL,
  notas text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS malgesto_app.plugs_catalogo (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  banda_id uuid NOT NULL REFERENCES malgesto_app.bandas(id) ON DELETE CASCADE,
  nombre text NOT NULL,
  origen text NOT NULL DEFAULT 'live' CHECK (origen IN ('live','izotope','arturia','otro')),
  tipo text NOT NULL DEFAULT '',
  descripcion text NOT NULL DEFAULT '',
  controles jsonb NOT NULL DEFAULT '[]',
  UNIQUE (banda_id, nombre, origen)
);
CREATE TABLE IF NOT EXISTS malgesto_app.mezcla_pistas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  cancion_id uuid NOT NULL REFERENCES malgesto_app.mezcla_canciones(id) ON DELETE CASCADE,
  bus_id uuid REFERENCES malgesto_app.mezcla_pistas(id) ON DELETE SET NULL,
  orden integer NOT NULL DEFAULT 0,
  nombre text NOT NULL,
  tipo text NOT NULL DEFAULT 'pista' CHECK (tipo IN ('pista','bus','retorno')),
  color text NOT NULL DEFAULT '#9aa3b2',
  paneo text NOT NULL DEFAULT '',
  notas text NOT NULL DEFAULT ''
);
CREATE TABLE IF NOT EXISTS malgesto_app.mezcla_cadena (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  pista_id uuid NOT NULL REFERENCES malgesto_app.mezcla_pistas(id) ON DELETE CASCADE,
  plug_id uuid NOT NULL REFERENCES malgesto_app.plugs_catalogo(id),
  orden integer NOT NULL DEFAULT 0,
  activo boolean NOT NULL DEFAULT true,
  valores jsonb NOT NULL DEFAULT '[]',
  notas text NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS mezcla_canciones_artista_idx ON malgesto_app.mezcla_canciones (artista_id);
CREATE INDEX IF NOT EXISTS mezcla_pistas_cancion_idx ON malgesto_app.mezcla_pistas (cancion_id);
CREATE INDEX IF NOT EXISTS mezcla_cadena_pista_idx ON malgesto_app.mezcla_cadena (pista_id);
ALTER TABLE malgesto_app.mezcla_artistas ENABLE ROW LEVEL SECURITY;
ALTER TABLE malgesto_app.mezcla_canciones ENABLE ROW LEVEL SECURITY;
ALTER TABLE malgesto_app.plugs_catalogo ENABLE ROW LEVEL SECURITY;
ALTER TABLE malgesto_app.mezcla_pistas ENABLE ROW LEVEL SECURITY;
ALTER TABLE malgesto_app.mezcla_cadena ENABLE ROW LEVEL SECURITY;
