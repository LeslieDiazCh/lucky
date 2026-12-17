// Casos de uso del docente: resumen del aula, detalle y exportación.
import { randomInt } from 'node:crypto';
import { DIAGNOSTICO, ERRORES, evaluar } from '@feria/nucleo';
import type { Evaluacion, Nivel } from '@feria/nucleo';
import type { Consulta } from './bd.ts';
import { Falla } from './falla.ts';
import { historial, primeros } from './partidas.ts';
import type { FilaRespuesta } from './partidas.ts';

export interface Aula { id: number; nombre: string; grado: number; codigo: string }
/** Un diagnóstico terminado, resumido para ver la evolución. */
export interface SesionResumen { fecha: Date; aciertos: number; nivel: Nivel; habilidades: number[] }
/** Una práctica terminada: dos retos de una habilidad. */
export interface PracticaResumen { fecha: Date; habilidad: string; aciertos: number }
export interface FilaResumen { id: number; apodo: string; simulado: boolean; practicas: PracticaResumen[]; sesiones: SesionResumen[]; evaluacion: Evaluacion | null }
/** Resultado de un reto en el último diagnóstico de cada estudiante. */
export interface RetoResumen { reto: string; respondieron: number; primero: number; segundo: number; errores: { error: string; n: number }[]; segundos: number | null }

export const listar = (bd: Consulta, docente: number) =>
  bd.q<Aula & { estudiantes: number }>(`SELECT a.id, a.nombre, a.grado, a.codigo, count(e.id)::int AS estudiantes
    FROM aula a LEFT JOIN estudiante e ON e.aula_id = a.id WHERE a.docente_id = $1 GROUP BY a.id ORDER BY a.id`, [docente]);

const LETRAS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // sin 0, O, 1 ni I, para que no se confundan
export async function crear(bd: Consulta, docente: number, nombre: string, grado: number): Promise<Aula> {
  for (let i = 0; i < 5; i++) {
    const codigo = Array.from({ length: 6 }, () => LETRAS[randomInt(LETRAS.length)]).join('');
    const [a] = await bd.q<Aula>('INSERT INTO aula (docente_id, nombre, grado, codigo) VALUES ($1, $2, $3, $4) ON CONFLICT (codigo) DO NOTHING RETURNING id, nombre, grado, codigo', [docente, nombre, grado, codigo]);
    if (a) return a;
  }
  throw new Falla(500, 'No se pudo crear el código del aula');
}

async function propia(bd: Consulta, docente: number, aula: number): Promise<Aula> {
  const [a] = await bd.q<Aula>('SELECT id, nombre, grado, codigo FROM aula WHERE id = $1 AND docente_id = $2', [aula, docente]);
  if (!a) throw new Falla(404, 'El aula no existe');
  return a;
}

export async function resumen(bd: Consulta, docente: number, id: number) {
  const aula = await propia(bd, docente, id);
  const estudiantes = await bd.q<{ id: number; apodo: string; simulado: boolean }>('SELECT id, apodo, simulado FROM estudiante WHERE aula_id = $1 ORDER BY lower(apodo)', [id]);
  const partidas = await bd.q<{ id: number; estudiante_id: number; tipo: string; habilidad: string | null; aciertos: number; fin: Date }>(
    'SELECT p.id, p.estudiante_id, p.tipo, p.habilidad, p.aciertos, p.fin FROM partida p JOIN estudiante e ON e.id = p.estudiante_id WHERE e.aula_id = $1 AND p.fin IS NOT NULL ORDER BY p.fin, p.id', [id]);
  const respuestas = Map.groupBy(await bd.q<FilaRespuesta>(
    `SELECT r.* FROM respuesta r JOIN partida p ON p.id = r.partida_id JOIN estudiante e ON e.id = p.estudiante_id
     WHERE e.aula_id = $1 AND p.fin IS NOT NULL AND p.tipo = 'diagnostico'`, [id]), r => r.partida_id);
  const ultimas: FilaRespuesta[] = [];
  const filas: FilaResumen[] = estudiantes.map(e => {
    const suyas = partidas.filter(p => p.estudiante_id === e.id), d = suyas.filter(p => p.tipo === 'diagnostico');
    const evs = d.map(p => ({ fecha: p.fin, ev: evaluar(primeros(respuestas.get(p.id) ?? [])) })), u = d.at(-1);
    if (u) ultimas.push(...respuestas.get(u.id) ?? []);
    return { ...e, practicas: suyas.filter(p => p.tipo === 'practica').map(p => ({ fecha: p.fin, habilidad: p.habilidad!, aciertos: p.aciertos })), evaluacion: evs.at(-1)?.ev ?? null,
      sesiones: evs.map(({ fecha, ev }) => ({ fecha, aciertos: ev.aciertos, nivel: ev.nivel!, habilidades: ev.habilidades.map(h => h.aciertos) })) };
  });
  return { aula, estudiantes: filas, retos: DIAGNOSTICO.map(r => porReto(r.id, ultimas.filter(x => x.reto === r.id))) };
}

function porReto(reto: string, r: FilaRespuesta[]): RetoResumen {
  const uno = r.filter(x => x.intento === 1), ms = uno.flatMap(x => x.ms ?? []).sort((a, b) => a - b), medio = ms.length >> 1;
  const errores = [...Map.groupBy(uno.filter(x => x.error), x => x.error!)].map(([error, l]) => ({ error, n: l.length })).sort((a, b) => b.n - a.n);
  const mediana = ms.length % 2 ? ms[medio]! : (ms[medio - 1]! + ms[medio]!) / 2;
  return { reto, respondieron: uno.length, primero: uno.filter(x => !x.error).length, segundo: r.filter(x => x.intento === 2 && !x.error).length,
    errores, segundos: ms.length ? Math.round(mediana / 1000) : null };
}

export async function detalle(bd: Consulta, docente: number, estudiante: number) {
  const [e] = await bd.q<{ id: number; apodo: string; simulado: boolean; aula_id: number }>(
    'SELECT e.id, e.apodo, e.simulado, e.aula_id FROM estudiante e JOIN aula a ON a.id = e.aula_id WHERE e.id = $1 AND a.docente_id = $2', [estudiante, docente]);
  if (!e) throw new Falla(404, 'El estudiante no existe');
  return { estudiante: e, partidas: await historial(bd, estudiante) };
}

/** CSV con separador «;» y BOM para abrirlo en Excel. */
export async function exportar(bd: Consulta, docente: number, id: number): Promise<string> {
  await propia(bd, docente, id);
  const filas = await bd.q<Record<string, string | number | boolean | null>>(
    `SELECT e.apodo, e.simulado, p.id AS partida, p.tipo, to_char(p.fin, 'YYYY-MM-DD HH24:MI') AS fecha, r.reto, r.habilidad, r.intento, r.valor, r.error, r.ms
     FROM respuesta r JOIN partida p ON p.id = r.partida_id JOIN estudiante e ON e.id = p.estudiante_id
     WHERE e.aula_id = $1 AND p.fin IS NOT NULL ORDER BY lower(e.apodo), p.fin, r.id`, [id]);
  // Las fracciones van como «3 de 4» para que Excel no las convierta en fechas. El apóstrofo evita que un apodo se lea como fórmula.
  const celda = (x: unknown) => `"${String(x ?? '').replace(/^(\d+)\/(\d+)$/, '$1 de $2').replace(/^([=+\-@])/, "'$1").replace(/"/g, '""')}"`;
  const cab = ['apodo', 'simulado', 'partida', 'tipo', 'fecha', 'reto', 'habilidad', 'intento', 'respuesta', 'error', 'ms'];
  return '﻿' + [cab, ...filas.map(f => [f.apodo, f.simulado ? 'si' : 'no', f.partida, f.tipo, f.fecha, f.reto, f.habilidad, f.intento, f.valor, f.error ? ERRORES[String(f.error)]?.[1] : '', f.ms])]
    .map(f => f.map(celda).join(';')).join('\r\n');
}
