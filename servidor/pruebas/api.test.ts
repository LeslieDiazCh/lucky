// Pruebas de integración: API y base de datos reales, sin simular ninguna capa.
// Por defecto usa PGlite en memoria. Con BD_PRUEBAS=postgres://... usa un servidor PostgreSQL vacío.
import assert from 'node:assert/strict';
import request from 'supertest';
import { afterAll, beforeAll, test } from 'vitest';
import { DIAGNOSTICO, PERFILES, PRACTICA } from '@feria/nucleo';
import type { Perfil } from '@feria/nucleo';
import { crearApp } from '../src/app.ts';
import { abrir } from '../src/bd.ts';
import type { BaseDatos } from '../src/bd.ts';
import { DEMO, renovar, sembrar } from '../src/semilla.ts';
import { cifrar } from '../src/sesiones.ts';

let bd: BaseDatos, app: ReturnType<typeof crearApp>;
beforeAll(async () => { bd = await abrir({ url: process.env.BD_PRUEBAS }); await sembrar(bd); app = crearApp(bd); console.info(`Motor: ${bd.motor}`); });
afterAll(() => bd.cerrar());

type Agente = ReturnType<typeof request.agent>;
async function alumno(apodo: string, codigo = DEMO.vacia) {
  const a = request.agent(app); await a.post('/api/estudiantes/ingreso').send({ codigo, apodo }).expect(200); return a;
}
async function docente() {
  const a = request.agent(app); await a.post('/api/docentes/ingreso').send({ usuario: DEMO.usuario, clave: DEMO.clave }).expect(200); return a;
}
const contestar = (a: Agente, id: number, reto: string, intento: number, valor: string | number) =>
  a.post(`/api/partidas/${id}/respuestas`).send({ reto, intento, valor: String(valor), ms: 1200 });
/** Juega el diagnóstico completo: el segundo intento siempre es correcto. */
async function jugar(a: Agente, p: Perfil) {
  const { body } = await a.post('/api/partidas').send({ tipo: 'diagnostico' }).expect(201);
  const apoyos: string[] = []; let ultima;
  for (const [i, r] of DIAGNOSTICO.entries()) {
    ultima = (await contestar(a, body.id, r.id, 1, p.respuestas[i]!).expect(201)).body;
    if (!ultima.correcto) { assert.ok(ultima.explicacion); ultima = (await contestar(a, body.id, r.id, 2, r.correcta).expect(201)).body; }
    if (ultima.apoyo) apoyos.push(ultima.apoyo);
  }
  return { id: body.id as number, ultima, apoyos };
}

test('S01 Los 4 perfiles reciben por la API el mismo diagnóstico que en el núcleo', async () => {
  for (const p of PERFILES) {
    const { ultima } = await jugar(await alumno(`Perfil ${p.id}`), p);
    assert.equal(ultima.terminada, true);
    const e = ultima.evaluacion;
    assert.deepEqual({ nivel: e.nivel, foco: e.intervencion.habilidad, tipo: e.intervencion.tipo, repetida: e.repetidas[0] ?? null }, p.espera);
  }
});
test('S02 La alerta se guarda antes de que termine la partida', async () => {
  const a = await alumno('Alerta'), { body } = await a.post('/api/partidas').send({ tipo: 'diagnostico' });
  for (const [r, v] of [['reconocer', '1/4'], ['marcar', 1]] as const) { await contestar(a, body.id, r, 1, v).expect(201); if (r === 'reconocer') await contestar(a, body.id, r, 2, '3/4').expect(201); }
  const filas = await bd.q<{ habilidad: string; fin: Date | null }>('SELECT x.habilidad, p.fin FROM alerta x JOIN partida p ON p.id = x.partida_id WHERE p.id = $1', [body.id]);
  assert.deepEqual(filas, [{ habilidad: 'representar', fin: null }]);
});
test('S03 Una partida interrumpida se retoma en el mismo reto e intento', async () => {
  const a = await alumno('Retoma'), { body } = await a.post('/api/partidas').send({ tipo: 'diagnostico' });
  await contestar(a, body.id, 'reconocer', 1, '3/4').expect(201); await contestar(a, body.id, 'marcar', 1, 6).expect(201);
  const { body: b } = await (await alumno('retoma')).post('/api/partidas').send({ tipo: 'diagnostico' }).expect(201);
  assert.deepEqual([b.id, b.posicion, b.intento, typeof b.explicacion, b.logros], [body.id, 1, 2, 'string', [1]]);
  // Si falla los dos intentos, el reto se cierra con la respuesta correcta y la partida sigue
  const { body: c } = await contestar(a, body.id, 'marcar', 2, 1).expect(201);
  assert.deepEqual([c.correcto, c.cerrado, c.correcta, c.explicacion], [false, true, '5', null]);
  assert.deepEqual((await a.post('/api/partidas').send({ tipo: 'diagnostico' }).expect(201)).body.logros, [1, 0]);
});
test('S04 No se puede repetir, saltar ni inventar una respuesta', async () => {
  const a = await alumno('Orden'), { body } = await a.post('/api/partidas').send({ tipo: 'diagnostico' });
  await contestar(a, body.id, 'suma', 1, '3/5').expect(409);
  await contestar(a, body.id, 'reconocer', 2, '3/4').expect(409);
  await contestar(a, body.id, 'reconocer', 1, '9/9').expect(400);
  const dos = await Promise.all([contestar(a, body.id, 'reconocer', 1, '1/4'), contestar(a, body.id, 'reconocer', 1, '1/4')]);
  assert.deepEqual(dos.map(x => x.status).sort(), [201, 409]);
});
test('S05 La práctica usa la habilidad sugerida y no cambia el nivel', async () => {
  const p = PERFILES[2]!, a = await alumno('Practica'); await jugar(a, p);
  const { body } = await a.post('/api/partidas').send({ tipo: 'practica' }).expect(201);
  assert.equal(body.habilidad, p.espera.foco);
  for (const r of PRACTICA.filter(x => x.habilidad === p.espera.foco)) await contestar(a, body.id, r.id, 1, r.correcta).expect(201);
  const h = (await a.get('/api/mi-progreso').expect(200)).body;
  assert.deepEqual(h.map((x: { tipo: string }) => x.tipo), ['diagnostico', 'practica']);
  const [d] = await bd.q<{ nivel: string }>('SELECT nivel FROM partida WHERE id = $1', [h[0].id]);
  assert.equal(d!.nivel, 'esperado');
});
test('S06 El docente ve a sus estudiantes con nivel, alerta e intervención', async () => {
  const d = await docente(), lista = (await d.get('/api/aulas').expect(200)).body, aula = lista.find((x: { codigo: string }) => x.codigo === DEMO.vacia);
  const r = (await d.get(`/api/aulas/${aula.id}`).expect(200)).body, a = r.estudiantes.find((x: { apodo: string }) => x.apodo === 'Perfil A');
  assert.equal(a.evaluacion.nivel, 'inicio'); assert.equal(a.evaluacion.intervencion.habilidad, 'comparar'); assert.equal(a.simulado, false);
  // Las estadísticas del aula coinciden con las filas de sus estudiantes
  const con = r.estudiantes.filter((x: { evaluacion: unknown }) => x.evaluacion), suma = (l: number[]) => l.reduce((s, x) => s + x, 0);
  assert.equal(r.retos.length, 8); assert.ok(r.retos.every((x: { respondieron: number }) => x.respondieron === con.length));
  assert.equal(suma(r.retos.map((x: { primero: number }) => x.primero)), suma(con.map((x: { evaluacion: { aciertos: number } }) => x.evaluacion.aciertos)));
  for (const x of r.retos) assert.equal(suma(x.errores.map((e: { n: number }) => e.n)), x.respondieron - x.primero);
  assert.ok(con.every((x: { sesiones: { aciertos: number }[]; evaluacion: { aciertos: number } }) => x.sesiones.at(-1)!.aciertos === x.evaluacion.aciertos));
  const det = (await d.get(`/api/estudiantes/${a.id}`).expect(200)).body;
  assert.equal(det.partidas[0].respuestas.filter((x: { intento: number }) => x.intento === 1).length, 8);
});
test('S07 Nadie entra a datos que no le corresponden', async () => {
  await request(app).get('/api/aulas').expect(401);
  const a = await alumno('Curioso'); await a.get('/api/aulas').expect(401); await a.get('/api/estudiantes/1').expect(401);
  const b = await alumno('Vecino'), { body } = await b.post('/api/partidas').send({ tipo: 'diagnostico' });
  await contestar(a, body.id, 'reconocer', 1, '3/4').expect(404);
  // Otro docente no ve las aulas del primero
  await bd.q('INSERT INTO docente (usuario, nombre, clave_hash) VALUES ($1, $1, $2) ON CONFLICT DO NOTHING', ['otro', cifrar('prueba-otro')]);
  const o = request.agent(app); await o.post('/api/docentes/ingreso').send({ usuario: 'otro', clave: 'prueba-otro' }).expect(200);
  await o.get('/api/aulas/1').expect(404); await o.get('/api/aulas/1/respuestas.csv').expect(404); await o.get('/api/estudiantes/1').expect(404);
});
test('S08 Las claves y sesiones no se guardan en texto y salir invalida la sesión', async () => {
  const [x] = await bd.q<{ clave_hash: string }>('SELECT clave_hash FROM docente WHERE usuario = $1', [DEMO.usuario]);
  assert.ok(!x!.clave_hash.includes(DEMO.clave));
  const r = await request(app).post('/api/docentes/ingreso').send({ usuario: DEMO.usuario, clave: DEMO.clave }), g = r.headers['set-cookie']![0]!;
  assert.match(g, /HttpOnly/); assert.match(g, /SameSite=Strict/);
  const galleta = g.split(';')[0]!, token = galleta.split('=')[1]!;
  assert.equal((await bd.q('SELECT 1 FROM sesion WHERE token_hash = $1', [token])).length, 0);
  await request(app).get('/api/aulas').set('Cookie', galleta).expect(200);
  await request(app).post('/api/salir').set('Cookie', galleta).expect(204);
  await request(app).get('/api/aulas').set('Cookie', galleta).expect(401);
});
test('S09 El ingreso valida el código y el apodo, y frena los intentos repetidos', async () => {
  const limpia = crearApp(bd), ir = (codigo: string, apodo: string) => request(limpia).post('/api/estudiantes/ingreso').send({ codigo, apodo });
  await ir('corto', 'Ana').expect(400); await ir(DEMO.vacia, '<b>x</b>').expect(400); await ir(DEMO.aula, 'Panda').expect(409);
  for (let i = 0; i < 10; i++) await request(limpia).post('/api/docentes/ingreso').send({ usuario: DEMO.usuario, clave: 'mala' }).expect(401);
  await request(limpia).post('/api/docentes/ingreso').send({ usuario: DEMO.usuario, clave: DEMO.clave }).expect(429);
});
test('S10 La exportación abre en Excel y marca los datos simulados', async () => {
  const d = await docente(), r = await d.get('/api/aulas/1/respuestas.csv').expect(200);
  const l = r.text.split('\r\n'); assert.ok(l[0]!.includes('"apodo";"simulado"')); assert.ok(l.length > 200);
  assert.ok(l.slice(1).every(x => x.includes(';"si";'))); assert.ok(!/;"\d+\/\d+";/.test(r.text));
  // Renovar la demostración cambia solo a los simulados
  const reales = () => bd.q('SELECT e.id, count(p.id)::int AS partidas FROM estudiante e LEFT JOIN partida p ON p.estudiante_id = e.id WHERE NOT e.simulado GROUP BY e.id ORDER BY e.id');
  await alumno('Visita', DEMO.aula); const antes = await reales(); assert.equal(await renovar(bd), true);
  assert.deepEqual(await reales(), antes); assert.equal((await bd.q('SELECT id FROM estudiante WHERE simulado')).length, 54);
});
test('S11 El docente crea un aula y recibe un código que funciona', async () => {
  const d = await docente(), { body } = await d.post('/api/aulas').send({ nombre: '4.º C', grado: 4 }).expect(201);
  assert.match(body.codigo, /^[A-Z2-9]{6}$/); await alumno('Nuevo', body.codigo);
  await d.post('/api/aulas').send({ nombre: 'Otra', grado: 2 }).expect(400);
});
