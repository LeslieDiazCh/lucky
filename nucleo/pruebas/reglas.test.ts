import assert from 'node:assert/strict';
import { test } from 'vitest';
import * as R from '../src/retos.ts';
import * as G from '../src/reglas.ts';
import * as P from '../src/perfiles.ts';
import type { PrimerIntento, Reto } from '../src/tipos.ts';

const TODOS = [...R.DIAGNOSTICO, ...R.PRACTICA];
const ORDEN = { inicio: 0, proceso: 1, esperado: 2 };
const valor = (f: string) => { const [a, b] = f.split('/').map(Number); return a! / b!; };
// Todas las respuestas que el estudiante puede dar en cada reto
const posibles = (r: Reto) => r.opciones ? r.opciones.map(o => o.valor) : Array.from({ length: r.n ?? 0 }, (_, i) => String(i + 1));
const patron = (bits: number): PrimerIntento[] => R.DIAGNOSTICO.map((r, i) => ({ habilidad: r.habilidad, error1: bits >> i & 1 ? null : 'conteo' }));

test('P01 Hay 8 retos de diagnóstico y 8 de práctica, dos por habilidad', () => {
  for (const b of [R.DIAGNOSTICO, R.PRACTICA]) {
    assert.equal(b.length, 8);
    for (const h of R.HABILIDADES) assert.equal(b.filter(r => r.habilidad === h.id).length, 2);
  }
});
test('P02 Cada reto tiene una sola respuesta correcta', () => {
  for (const r of TODOS) {
    const p = posibles(r);
    assert.equal(new Set(p).size, p.length, `${r.id}: opciones repetidas`);
    assert.equal(p.filter(v => R.clasificar(r, v) === null).length, 1, r.id);
  }
});
test('P03 Las respuestas correctas son matemáticamente correctas', () => {
  for (const r of TODOS) {
    const c = r.correcta;
    if (r.id === 'reconocer') assert.equal(valor(c), r.k! / r.n!);
    if (r.id === 'marcar' || r.id === 'recta') assert.equal(+c, r.k);
    if (r.id === 'comparar_igual') assert.equal(valor(c), Math.max(r.a!, r.b!) / r.d!);
    if (r.id === 'comparar_distinto') assert.equal(valor(c), Math.max(1 / r.a!, 1 / r.b!));
    if (r.id === 'equivalente') assert.equal(valor(c), 1 / r.d!);
    if (r.id === 'conjunto') assert.equal(+c * r.d!, r.total);
    if (r.id === 'suma') assert.equal(valor(c), (r.a! + r.b!) / r.d!);
  }
});
test('P04 Ninguna opción equivocada equivale a la correcta', () => {
  for (const r of TODOS.filter(r => r.opciones)) for (const o of r.opciones!)
    if (o.error && o.valor.includes('/')) assert.notEqual(valor(o.valor), valor(r.correcta), `${r.id} ${o.valor}`);
});
test('P05 Toda respuesta equivocada tiene tipo de error y explicación', () => {
  for (const r of TODOS) for (const v of posibles(r)) {
    const e = R.clasificar(r, v);
    if (e === null) continue;
    assert.ok(R.ERRORES[e] && R.FAMILIAS[R.ERRORES[e]![0]], `${r.id}/${v}: ${e}`);
    const t = R.explicar(r, e);
    assert.ok(t && !/undefined|NaN/.test(t), `${r.id}/${v}: ${t}`);
  }
  // Tras dos fallos, el cierre explica la respuesta de ese mismo reto
  for (const r of TODOS) {
    const c = R.cerrar(r);
    assert.ok(!/undefined|NaN/.test(c) && c.includes(r.correcta), `${r.id}: ${c}`);
  }
});
test('P06 Solo se usan denominadores del currículo de 4.º grado (2, 3, 4, 5, 6, 8 y 10)', () => {
  for (const r of TODOS) for (const d of [r.d, r.e, r.dibujo === 'galletas' ? null : r.n, r.id === 'comparar_distinto' ? r.a : null, r.id === 'comparar_distinto' ? r.b : null])
    if (d) assert.ok([2, 3, 4, 5, 6, 8, 10].includes(d), `${r.id}: ${d}`);
});
test('P07 Las 256 combinaciones de acierto y error dan un nivel y una intervención', () => {
  for (let b = 0; b < 256; b++) {
    const e = G.evaluar(patron(b));
    assert.ok(e.completo && e.nivel! in G.NIVELES);
    assert.ok(['avanzar', 'reforzar', 'acompañar'].includes(e.intervencion!.tipo));
  }
});
test('P08 Un acierto más nunca baja el nivel', () => {
  for (let b = 0; b < 256; b++) for (let i = 0; i < 8; i++) if (!(b >> i & 1))
    assert.ok(ORDEN[G.evaluar(patron(b | 1 << i)).nivel!] >= ORDEN[G.evaluar(patron(b)).nivel!]);
});
test('P09 Los cortes se respetan en sus límites (3, 4, 6 y 7 aciertos)', () => {
  assert.deepEqual([0, 3, 4, 6, 7, 8].map(G.general), ['inicio', 'inicio', 'proceso', 'proceso', 'esperado', 'esperado']);
  assert.ok(7 / 8 >= .8 && 6 / 8 < .8);
});
test('P10 La intervención apunta siempre a una de las habilidades más bajas', () => {
  for (let b = 0; b < 255; b++) {
    const e = G.evaluar(patron(b)), min = Math.min(...e.habilidades.map(h => h.aciertos));
    assert.equal(e.habilidades.find(h => h.id === e.intervencion!.habilidad)!.aciertos, min);
  }
  assert.equal(G.evaluar(patron(255)).intervencion!.tipo, 'avanzar');
});
test('P11 La alerta aparece al segundo fallo de una habilidad, sin esperar el final', () => {
  for (const h of R.HABILIDADES) {
    const uno: PrimerIntento[] = [{ habilidad: h.id, error1: 'conteo' }], dos = [...uno, ...uno];
    assert.equal(G.evaluar(uno).habilidades.some(x => x.alerta), false);
    assert.deepEqual(G.evaluar(dos).habilidades.filter(x => x.alerta).map(x => x.id), [h.id]);
  }
});
test('P12 El segundo intento no cambia el nivel', () => {
  for (let b = 0; b < 256; b++) {
    const con = patron(b).map(r => ({ ...r, error2: null })), sin = patron(b).map(r => ({ ...r, error2: 'conteo' }));
    assert.deepEqual(G.evaluar(con), G.evaluar(sin));
  }
});
test('P13 Los 4 estudiantes simulados reciben el diagnóstico esperado', () => {
  for (const p of P.PERFILES) {
    const e = G.evaluar(P.responder(p));
    assert.deepEqual({ nivel: e.nivel, foco: e.intervencion!.habilidad, tipo: e.intervencion!.tipo, repetida: e.repetidas[0] || null }, p.espera, p.id);
  }
});
test('P14 Responder al azar casi nunca da el nivel esperado (menos de 1 en 1000)', () => {
  const prob = R.DIAGNOSTICO.map(r => 1 / posibles(r).length);
  const dist = { inicio: 0, proceso: 0, esperado: 0 };
  for (let b = 0; b < 256; b++)
    dist[G.evaluar(patron(b)).nivel!] += prob.reduce((s, p, i) => s * (b >> i & 1 ? p : 1 - p), 1);
  console.info(`Al azar: esperado ${(dist.esperado * 100).toFixed(4)} %`);
  assert.ok(dist.esperado < .001);
});
