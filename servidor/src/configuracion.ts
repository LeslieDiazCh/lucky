import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const raiz = (r: string) => fileURLToPath(new URL(`../../${r}`, import.meta.url));

/** Lee las variables de entorno (o el archivo .env de la raíz, si existe). */
export function configuracion() {
  if (existsSync(raiz('.env'))) process.loadEnvFile(raiz('.env'));
  return {
    puerto: Number(process.env.PUERTO ?? 4000),
    anfitrion: process.env.ANFITRION ?? '127.0.0.1', // solo este equipo; usar 0.0.0.0 para abrirlo a las tablets del aula
    url: process.env.DATABASE_URL || undefined,
    carpeta: process.env.CARPETA_DATOS ?? raiz('datos'),
    web: raiz('web/dist')
  };
}
