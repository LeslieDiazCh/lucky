// Claves y sesiones. La clave se guarda como hash (scrypt) y el token de sesión también.
import { createHash, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import type { Consulta } from './bd.ts';

export type Rol = 'docente' | 'estudiante';
export interface Persona { rol: Rol; id: number }
const HORAS = 8;

export function cifrar(clave: string): string {
  const sal = randomBytes(16);
  return `${sal.toString('hex')}:${scryptSync(clave, sal, 32).toString('hex')}`;
}
export function coincide(clave: string, guardada: string): boolean {
  const [sal = '', hash = ''] = guardada.split(':');
  return timingSafeEqual(scryptSync(clave, Buffer.from(sal, 'hex'), 32), Buffer.from(hash, 'hex'));
}

const huella = (token: string) => createHash('sha256').update(token).digest('hex');

export async function crearSesion(bd: Consulta, p: Persona): Promise<string> {
  const token = randomBytes(32).toString('base64url');
  await bd.q('DELETE FROM sesion WHERE vence < now()');
  await bd.q(`INSERT INTO sesion VALUES ($1, $2, $3, now() + interval '${HORAS} hours')`, [huella(token), p.rol, p.id]);
  return token;
}
export async function leerSesion(bd: Consulta, token: string): Promise<Persona | null> {
  const [s] = await bd.q<{ rol: Rol; persona_id: number }>('SELECT rol, persona_id FROM sesion WHERE token_hash = $1 AND vence > now()', [huella(token)]);
  return s ? { rol: s.rol, id: s.persona_id } : null;
}
export const cerrarSesion = (bd: Consulta, token: string) => bd.q('DELETE FROM sesion WHERE token_hash = $1', [huella(token)]);
