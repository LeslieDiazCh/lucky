// Reglas del diagnóstico (OE2). No dependen de las pantallas ni de internet.
//   1. El nivel usa solo el PRIMER intento de cada reto.
//   2. Cada habilidad tiene dos retos: 0 aciertos = inicio, 1 = proceso, 2 = esperado.
//   3. Nivel general: 7-8 esperado, 4-6 proceso, 0-3 inicio.
//   4. Dos fallos en la misma habilidad activan un apoyo inmediato.
//   5. Se refuerza primero la habilidad más baja; si empatan, la que va antes en la secuencia.
//   6. Una idea equivocada se reporta como repetida si aparece en dos retos o más.
import { ERRORES, HABILIDADES } from './retos.ts';
import type { Evaluacion, Familia, Intervencion, Nivel, PrimerIntento, ResultadoHabilidad } from './tipos.ts';

export const NIVELES: Record<Nivel, string> = { inicio: 'En inicio', proceso: 'En proceso', esperado: 'Esperado' };
export const CORTES = { esperado: 7, proceso: 4 };
const deHabilidad = (a: number): Nivel => (['inicio', 'proceso', 'esperado'] as const)[a] ?? 'inicio';
export const general = (a: number): Nivel => a >= CORTES.esperado ? 'esperado' : a >= CORTES.proceso ? 'proceso' : 'inicio';

export function evaluar(respuestas: PrimerIntento[]): Evaluacion {
  const habilidades: ResultadoHabilidad[] = HABILIDADES.map(h => {
    const suyas = respuestas.filter(r => r.habilidad === h.id);
    const aciertos = suyas.filter(r => r.error1 === null).length;
    const completa = suyas.length === 2;
    return { id: h.id, nombre: h.nombre, respondidos: suyas.length, aciertos, completa,
      nivel: completa ? deHabilidad(aciertos) : null, alerta: completa && aciertos === 0 };
  });
  const completo = habilidades.every(h => h.completa);
  const aciertos = habilidades.reduce((s, h) => s + h.aciertos, 0);

  const cuenta: Partial<Record<Familia, number>> = {};
  for (const r of respuestas) if (r.error1) {
    const f = ERRORES[r.error1]?.[0];
    if (!f) throw new Error(`Error desconocido: ${r.error1}`);
    cuenta[f] = (cuenta[f] || 0) + 1;
  }
  const mayor = Math.max(0, ...Object.values(cuenta));
  const repetidas = mayor >= 2 ? (Object.keys(cuenta) as Familia[]).filter(f => cuenta[f] === mayor) : [];

  let intervencion: Intervencion | null = null;
  if (completo) {
    const min = Math.min(...habilidades.map(h => h.aciertos));
    const foco = habilidades.find(h => h.aciertos === min)!;
    intervencion = min === 2 ? { tipo: 'avanzar', habilidad: null }
      : { tipo: min === 0 ? 'acompañar' : 'reforzar', habilidad: foco.id };
  }
  return { completo, aciertos, total: respuestas.length, nivel: completo ? general(aciertos) : null,
    habilidades, cuenta, repetidas, intervencion };
}
