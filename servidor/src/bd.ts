// Acceso a datos. El mismo SQL corre en dos motores:
//  - PGlite: PostgreSQL embebido, sin instalación (por defecto, para la demostración).
//  - PostgreSQL: si existe la variable DATABASE_URL.
import { mkdirSync, readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import pg from 'pg';

export interface Consulta { q<T = Record<string, unknown>>(sql: string, valores?: unknown[]): Promise<T[]> }
export interface BaseDatos extends Consulta {
  motor: string;
  transaccion<T>(f: (c: Consulta) => Promise<T>): Promise<T>;
  cerrar(): Promise<void>;
}

const ESQUEMA = readFileSync(new URL('../bd/esquema.sql', import.meta.url), 'utf8');

export async function abrir({ url, carpeta }: { url?: string; carpeta?: string } = {}): Promise<BaseDatos> {
  const bd = url ? postgres(url) : await embebida(carpeta);
  if (url) await bd.q(ESQUEMA);
  return bd;
}

function postgres(url: string): BaseDatos {
  const pool = new pg.Pool({ connectionString: url, max: 10 });
  // Si la base se reinicia, se descarta la conexión y el servidor sigue en pie
  pool.on('error', e => console.error(`Conexión perdida con la base: ${e.message}`));
  return {
    motor: 'PostgreSQL',
    q: async (sql, v) => (await pool.query(sql, v)).rows,
    async transaccion(f) {
      const c = await pool.connect();
      try {
        await c.query('BEGIN');
        const r = await f({ q: async (sql, v) => (await c.query(sql, v)).rows });
        await c.query('COMMIT');
        return r;
      } catch (e) { await c.query('ROLLBACK'); throw e; } finally { c.release(); }
    },
    cerrar: () => pool.end()
  };
}

async function embebida(carpeta?: string): Promise<BaseDatos> {
  if (carpeta) mkdirSync(carpeta, { recursive: true });
  const pglite = new PGlite(carpeta);
  await pglite.exec(ESQUEMA);
  return {
    motor: 'PostgreSQL embebido (PGlite)',
    q: async <T>(sql: string, v?: unknown[]) => (await pglite.query<T>(sql, v)).rows,
    transaccion: f => pglite.transaction(t => f({ q: async <T>(sql: string, v?: unknown[]) => (await t.query<T>(sql, v)).rows })),
    cerrar: () => pglite.close()
  };
}
