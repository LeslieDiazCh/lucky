-- Esquema de PostgreSQL. Se puede ejecutar varias veces sin perder datos.

CREATE TABLE IF NOT EXISTS docente (
  id          integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  usuario     text NOT NULL UNIQUE,
  nombre      text NOT NULL,
  clave_hash  text NOT NULL
);

CREATE TABLE IF NOT EXISTS aula (
  id          integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  docente_id  integer NOT NULL REFERENCES docente(id),
  nombre      text NOT NULL,
  grado       smallint NOT NULL CHECK (grado IN (4, 5)),
  codigo      text NOT NULL UNIQUE CHECK (codigo ~ '^[A-Z0-9]{6}$')
);

-- Solo se guarda un apodo: ningún dato personal del niño.
CREATE TABLE IF NOT EXISTS estudiante (
  id          integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  aula_id     integer NOT NULL REFERENCES aula(id),
  apodo       text NOT NULL,
  simulado    boolean NOT NULL DEFAULT false
);
CREATE UNIQUE INDEX IF NOT EXISTS estudiante_apodo ON estudiante (aula_id, lower(apodo));

CREATE TABLE IF NOT EXISTS partida (
  id                     integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  estudiante_id          integer NOT NULL REFERENCES estudiante(id),
  tipo                   text NOT NULL CHECK (tipo IN ('diagnostico', 'practica')),
  habilidad              text CHECK (habilidad IN ('representar', 'comparar', 'ubicar', 'calcular')),
  apoyo_visual           boolean NOT NULL DEFAULT false,
  inicio                 timestamptz NOT NULL DEFAULT now(),
  fin                    timestamptz,
  aciertos               smallint,
  nivel                  text CHECK (nivel IN ('inicio', 'proceso', 'esperado')),
  intervencion           text CHECK (intervencion IN ('avanzar', 'reforzar', 'acompañar')),
  intervencion_habilidad text,
  CHECK ((tipo = 'practica') = (habilidad IS NOT NULL))
);
-- Un estudiante no puede tener dos partidas abiertas del mismo tipo.
CREATE UNIQUE INDEX IF NOT EXISTS partida_abierta ON partida (estudiante_id, tipo) WHERE fin IS NULL;
CREATE INDEX IF NOT EXISTS partida_estudiante ON partida (estudiante_id, fin);

CREATE TABLE IF NOT EXISTS respuesta (
  id          integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  partida_id  integer NOT NULL REFERENCES partida(id),
  reto        text NOT NULL,
  habilidad   text NOT NULL,
  intento     smallint NOT NULL CHECK (intento IN (1, 2)),
  valor       text NOT NULL,
  error       text,
  ms          integer CHECK (ms >= 0),
  creada      timestamptz NOT NULL DEFAULT now(),
  UNIQUE (partida_id, reto, intento)
);

-- Momento en que el sistema detectó una dificultad, antes de terminar la partida.
CREATE TABLE IF NOT EXISTS alerta (
  partida_id  integer NOT NULL REFERENCES partida(id),
  habilidad   text NOT NULL,
  creada      timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (partida_id, habilidad)
);

CREATE TABLE IF NOT EXISTS sesion (
  token_hash  text PRIMARY KEY,
  rol         text NOT NULL CHECK (rol IN ('docente', 'estudiante')),
  persona_id  integer NOT NULL,
  vence       timestamptz NOT NULL
);
