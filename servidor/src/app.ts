// API REST. Valida la entrada, comprueba la sesión y delega en los casos de uso.
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import * as aulas from './aulas.ts';
import type { BaseDatos } from './bd.ts';
import { Falla } from './falla.ts';
import { empezar, historial, responder } from './partidas.ts';
import { cerrarSesion, cifrar, coincide, crearSesion, leerSesion } from './sesiones.ts';
import type { Persona, Rol } from './sesiones.ts';

const GALLETA = 'feria_sesion';
const tokenDe = (req: Request) => req.headers.cookie?.split(';').map(c => c.trim().split('=')).find(([k]) => k === GALLETA)?.[1];
const numero = (x: unknown) => z.coerce.number().int().positive().max(2147483647).parse(x);

const Entrada = {
  docente: z.object({ usuario: z.string().trim().toLowerCase().min(1).max(40), clave: z.string().min(1).max(100) }),
  estudiante: z.object({
    codigo: z.string().trim().toUpperCase().regex(/^[A-Z0-9]{6}$/, 'El código tiene 6 letras o números'),
    apodo: z.string().trim().min(2, 'El apodo necesita al menos 2 letras').max(20, 'El apodo es muy largo').regex(/^[\p{L}\p{N} ]+$/u, 'Usa solo letras y números')
  }),
  aula: z.object({ nombre: z.string().trim().min(1, 'Escribe el nombre del aula').max(40), grado: z.union([z.literal(4), z.literal(5)]) }),
  partida: z.object({ tipo: z.enum(['diagnostico', 'practica']) }),
  respuesta: z.object({ reto: z.string().max(30), intento: z.union([z.literal(1), z.literal(2)]), valor: z.string().max(20), ms: z.number().int().min(0).max(3600000) })
};

export function crearApp(bd: BaseDatos, web?: string) {
  const app = express();
  app.disable('x-powered-by');
  app.use((_q, s, n) => {
    s.set({ 'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'DENY', 'Referrer-Policy': 'no-referrer',
      'Content-Security-Policy': "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:" });
    n();
  });
  app.use(express.json({ limit: '10kb' }));

  // Límite de intentos de ingreso por dirección: 10 fallos cada 5 minutos
  const fallos = new Map<string, { n: number; hasta: number }>();
  const frenar = (ip: string) => { const f = fallos.get(ip); if (f && f.hasta > Date.now() && f.n >= 10) throw new Falla(429, 'Demasiados intentos. Espera unos minutos.'); };
  const fallo = (ip: string) => { const f = fallos.get(ip); fallos.set(ip, f && f.hasta > Date.now() ? { ...f, n: f.n + 1 } : { n: 1, hasta: Date.now() + 300000 }); };
  const hashFalso = cifrar('sin uso'); // iguala el tiempo de respuesta cuando el usuario no existe

  const iniciar = async (s: Response, p: Persona) => {
    s.cookie(GALLETA, await crearSesion(bd, p), { httpOnly: true, sameSite: 'strict', maxAge: 8 * 3600000, path: '/' });
  };
  const exigir = (rol: Rol) => async (q: Request, s: Response, n: NextFunction) => {
    const t = tokenDe(q), p = t ? await leerSesion(bd, t) : null;
    if (p?.rol !== rol) throw new Falla(401, 'Necesitas ingresar');
    s.locals.id = p.id; n();
  };
  const yo = (s: Response) => s.locals.id as number;

  const api = express.Router();
  api.use((_q, s, n) => { s.set('Cache-Control', 'no-store'); n(); });

  api.post('/docentes/ingreso', async (q, s) => {
    const ip = q.ip ?? ''; frenar(ip);
    const { usuario, clave } = Entrada.docente.parse(q.body);
    const [d] = await bd.q<{ id: number; nombre: string; clave_hash: string }>('SELECT * FROM docente WHERE usuario = $1', [usuario]);
    if (!coincide(clave, d?.clave_hash ?? hashFalso) || !d) { fallo(ip); throw new Falla(401, 'Usuario o clave incorrectos'); }
    fallos.delete(ip); await iniciar(s, { rol: 'docente', id: d.id }); s.json({ nombre: d.nombre });
  });
  api.post('/estudiantes/ingreso', async (q, s) => {
    const ip = q.ip ?? ''; frenar(ip);
    const { codigo, apodo } = Entrada.estudiante.parse(q.body);
    const [a] = await bd.q<{ id: number }>('SELECT id FROM aula WHERE codigo = $1', [codigo]);
    if (!a) { fallo(ip); throw new Falla(404, 'Ese código no existe. Pídelo a tu docente.'); }
    await bd.q('INSERT INTO estudiante (aula_id, apodo) VALUES ($1, $2) ON CONFLICT (aula_id, lower(apodo)) DO NOTHING', [a.id, apodo]);
    const [e] = await bd.q<{ id: number; apodo: string; simulado: boolean }>('SELECT id, apodo, simulado FROM estudiante WHERE aula_id = $1 AND lower(apodo) = lower($2)', [a.id, apodo]);
    if (e!.simulado) throw new Falla(409, 'Ese apodo ya está en uso. Elige otro.');
    await iniciar(s, { rol: 'estudiante', id: e!.id }); s.json({ apodo: e!.apodo });
  });
  api.post('/salir', async (q, s) => { const t = tokenDe(q); if (t) await cerrarSesion(bd, t); s.clearCookie(GALLETA, { path: '/' }); s.status(204).end(); });
  api.get('/yo', async (q, s) => {
    const t = tokenDe(q), p = t ? await leerSesion(bd, t) : null;
    if (!p) { s.json(null); return; }
    const [x] = p.rol === 'docente' ? await bd.q<{ nombre: string }>('SELECT nombre FROM docente WHERE id = $1', [p.id])
      : await bd.q<{ nombre: string }>('SELECT apodo AS nombre FROM estudiante WHERE id = $1', [p.id]);
    s.json(x ? { rol: p.rol, nombre: x.nombre } : null);
  });

  const alumno = exigir('estudiante'), docente = exigir('docente');
  api.post('/partidas', alumno, async (q, s) => { s.status(201).json(await empezar(bd, yo(s), Entrada.partida.parse(q.body).tipo)); });
  api.post('/partidas/:id/respuestas', alumno, async (q, s) => { s.status(201).json(await responder(bd, yo(s), numero(q.params.id), Entrada.respuesta.parse(q.body))); });
  api.get('/mi-progreso', alumno, async (_q, s) => { s.json(await historial(bd, yo(s))); });

  api.get('/aulas', docente, async (_q, s) => { s.json(await aulas.listar(bd, yo(s))); });
  api.post('/aulas', docente, async (q, s) => { const { nombre, grado } = Entrada.aula.parse(q.body); s.status(201).json(await aulas.crear(bd, yo(s), nombre, grado)); });
  api.get('/aulas/:id', docente, async (q, s) => { s.json(await aulas.resumen(bd, yo(s), numero(q.params.id))); });
  api.get('/aulas/:id/respuestas.csv', docente, async (q, s) => { s.type('text/csv').attachment('respuestas_aula.csv').send(await aulas.exportar(bd, yo(s), numero(q.params.id))); });
  api.get('/estudiantes/:id', docente, async (q, s) => { s.json(await aulas.detalle(bd, yo(s), numero(q.params.id))); });
  api.use(() => { throw new Falla(404, 'La ruta no existe'); });
  app.use('/api', api);

  if (web && existsSync(web)) {
    app.use(express.static(web));
    app.get('/{*ruta}', (_q, s) => { s.sendFile(join(web, 'index.html')); });
  }
  app.use((e: unknown, _q: Request, s: Response, _n: NextFunction) => {
    if (e instanceof Falla) { s.status(e.estado).json({ mensaje: e.message }); return; }
    if (e instanceof z.ZodError) { s.status(400).json({ mensaje: e.issues[0]?.message ?? 'Datos no válidos' }); return; }
    const estado = (e as { status?: number }).status;
    if (estado && estado < 500) { s.status(estado).json({ mensaje: 'La solicitud no es válida' }); return; }
    console.error(e); s.status(500).json({ mensaje: 'Ocurrió un error en el servidor' });
  });
  return app;
}
