// Experimento de simulación: ¿recupera el diagnóstico el nivel de un estudiante cuyo dominio se conoce?
// Cada respuesta simulada pasa por las mismas funciones que usa el sistema (clasificar y evaluar).
// Uso: npm run experimento   → deja los resultados en experimento/resultados.json y experimento/muestra.csv
import { writeFileSync } from 'node:fs';
import { clasificar, DIAGNOSTICO, ERRORES, evaluar, general, HABILIDADES } from '../nucleo/src/index.ts';
import type { Familia, Nivel, Reto } from '../nucleo/src/index.ts';

const SEMILLA = 2026, REPETICIONES = 500, LARGOS = [8, 16, 24, 32];
const NIVELES: Nivel[] = ['inicio', 'proceso', 'esperado'];
// Dominio real = probabilidad promedio de acertar en el primer intento
const RANGO: Record<Nivel, [number, number]> = { inicio: [.10, .50], proceso: [.50, .80], esperado: [.80, .98] };
const PESO_IDEA = .8;  // frecuencia con que un error sigue la idea equivocada del estudiante
const IDEAS: (Familia | null)[] = ['sueltos', 'todo', null];

let s = SEMILLA;
const al = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const media = (x: number[]) => x.reduce((a, b) => a + b, 0) / x.length;
const nivelReal = (d: number): Nivel => d < .5 ? 'inicio' : d < .8 ? 'proceso' : 'esperado';

interface Escenario { nombre: string; variacion: number; dificultad: number; reparto: [number, number, number] }
// variacion: cuánto puede alejarse una habilidad del promedio del estudiante
// dificultad: cuánto más fácil es el primer reto de cada habilidad y cuánto más difícil el segundo
// reparto: estudiantes de cada nivel
const ESCENARIOS: Escenario[] = [
  { nombre: 'Base', variacion: .15, dificultad: 0, reparto: [1000, 1000, 1000] },
  { nombre: 'Habilidades más desiguales', variacion: .30, dificultad: 0, reparto: [1000, 1000, 1000] },
  { nombre: 'Retos de distinta dificultad', variacion: .15, dificultad: .10, reparto: [1000, 1000, 1000] },
  { nombre: 'Más estudiantes en proceso', variacion: .15, dificultad: 0, reparto: [750, 1500, 750] }
];
const acotar = (x: number) => Math.min(.99, Math.max(.02, x));

interface Estudiante { nivel: Nivel; dominio: number[]; idea: Familia | null }
function crear(nivel: Nivel, idea: Familia | null, variacion: number): Estudiante {
  for (;;) {
    const [a, b] = RANGO[nivel], p = a + al() * (b - a), d = HABILIDADES.map(() => (al() * 2 - 1) * variacion), m = media(d);
    const dominio = d.map(x => acotar(p + x - m));
    if (nivelReal(media(dominio)) === nivel) return { nivel, dominio, idea };
  }
}
const malas = new Map(DIAGNOSTICO.map(r => [r, (r.opciones ? r.opciones.map(o => o.valor) : Array.from({ length: r.n! }, (_, i) => String(i + 1))).filter(v => v !== r.correcta).map(v => ({ v, f: ERRORES[clasificar(r, v)!]![0] }))]));
function contestar(r: Reto, e: Estudiante, dificultad: number): string {
  if (al() < acotar(e.dominio[HABILIDADES.findIndex(h => h.id === r.habilidad)]! + (r.numero % 2 ? dificultad : -dificultad))) return r.correcta;
  const todas = malas.get(r)!, suyas = todas.filter(x => x.f === e.idea), de = suyas.length && al() < PESO_IDEA ? suyas : todas;
  return de[Math.floor(al() * de.length)]!.v;
}
/** La misma regla de nivel para una prueba más larga: 80 % para «Esperado» y 50 % para «En proceso». */
const regla = (aciertos: number, n: number): Nivel => aciertos >= Math.ceil(.8 * n) ? 'esperado' : aciertos >= n / 2 ? 'proceso' : 'inicio';
for (let a = 0; a <= 8; a++) if (regla(a, 8) !== general(a)) throw new Error('La regla extendida no coincide con la del sistema');

type Matriz = number[][];
const vacia = (): Matriz => NIVELES.map(() => [0, 0, 0]);
function medir(m: Matriz) {
  const n = m.flat().reduce((a, b) => a + b, 0), fila = m.map(f => f.reduce((a, b) => a + b, 0)), col = [0, 1, 2].map(j => m.reduce((a, f) => a + f[j]!, 0));
  const kappa = (peso: (i: number, j: number) => number) => { let o = 0, e = 0; m.forEach((f, i) => f.forEach((x, j) => { o += peso(i, j) * x / n; e += peso(i, j) * fila[i]! * col[j]! / n / n; })); return 1 - o / e; };
  const prec = m.map((f, i) => f[i]! / col[i]!), sens = m.map((f, i) => f[i]! / fila[i]!);
  return { exactitud: m.reduce((a, f, i) => a + f[i]!, 0) / n, kappa: kappa((i, j) => +(i !== j)), kappaPonderado: kappa((i, j) => (i - j) ** 2), extremos: (m[0]![2]! + m[2]![0]!) / n,
    precisionInicio: prec[0]!, precisionProceso: prec[1]!, precisionEsperado: prec[2]!, sensInicio: sens[0]!, sensProceso: sens[1]!, sensEsperado: sens[2]!,
    f1: media(prec.map((p, i) => 2 * p * sens[i]! / (p + sens[i]!))) };
}

const muestra: string[] = ['estudiante;nivel_real;dominio_real;idea_equivocada;respuestas;aciertos;nivel_del_sistema;idea_reportada;habilidad_sugerida'];
function correr({ variacion, dificultad, reparto }: Escenario, guardar: boolean) {
  const series: Record<string, number[]> = {}, anotar = (k: string, v: number) => (series[k] ??= []).push(v);
  const total = vacia(), curva = Array.from({ length: 18 }, () => [0, 0]), reales = reparto.flatMap((n, i) => Array<number>(n).fill(i));
  for (let rep = 0; rep < REPETICIONES; rep++) {
    const m = vacia(), m6 = vacia(), largos = LARGOS.map(vacia);
    let vp = 0, fn = 0, fp = 0, vn = 0, foco = 0, foco2 = 0, conFoco = 0, brecha = 0, sinIdea = 0;
    const ideas = { sueltos: [0, 0, 0], todo: [0, 0, 0] }; // [estudiantes con esa idea, detectados, reportados sin tenerla]
    for (const [k, real] of reales.entries()) {
      const e = crear(NIVELES[real]!, IDEAS[k % 3]!, variacion);
      const valores = DIAGNOSTICO.map(r => contestar(r, e, dificultad)), ev = evaluar(DIAGNOSTICO.map((r, i) => ({ habilidad: r.habilidad, error1: clasificar(r, valores[i]!) })));
      const dado = NIVELES.indexOf(ev.nivel!); m[real]![dado]!++; total[real]![dado]!++;
      m6[real]![ev.aciertos >= 6 ? 2 : ev.aciertos >= 4 ? 1 : 0]!++;
      const d = media(e.dominio), c = curva[Math.min(17, Math.floor((d - .1) / .05))]!; c[1]!++; if (dado === real) c[0]!++;
      e.dominio.forEach((x, h) => { const alerta = ev.habilidades[h]!.alerta; if (x < .5) alerta ? vp++ : fn++; else alerta ? fp++ : vn++; });
      if (ev.intervencion!.habilidad) {
        const h = HABILIDADES.findIndex(x => x.id === ev.intervencion!.habilidad), orden = [...e.dominio].sort((a, b) => a - b);
        conFoco++; foco += +(e.dominio[h] === orden[0]); foco2 += +(e.dominio[h]! <= orden[1]!); brecha += e.dominio[h]! - orden[0]!;
      }
      if (real < 2) {
        if (!e.idea) sinIdea++;
        for (const f of ['sueltos', 'todo'] as const) { const x = ideas[f], si = +ev.repetidas.includes(f); if (e.idea === f) { x[0]!++; x[1]! += si; } else if (!e.idea) x[2]! += si; }
      }
      if (guardar && rep === 0) muestra.push([k + 1, e.nivel, d.toFixed(3).replace('.', ','), e.idea ?? 'ninguna', valores.map(v => v.replace('/', ' de ')).join(' | '), ev.aciertos, ev.nivel, ev.repetidas.join(' y ') || 'ninguna', ev.intervencion!.habilidad ?? 'ninguna'].join(';'));
      // Pruebas más largas: se agregan retos equivalentes, con el mismo dominio por habilidad
      let a = ev.aciertos, n = 8; largos[0]![real]![dado]!++;
      for (let q = 1; q < LARGOS.length; q++) { for (; n < LARGOS[q]!; n++) a += +(al() < e.dominio[n % 4]!); largos[q]![real]![NIVELES.indexOf(regla(a, n))]!++; }
    }
    for (const [k, v] of Object.entries(medir(m))) anotar(k, v);
    const c6 = medir(m6); anotar('corte6_exactitud', c6.exactitud); anotar('corte6_kappa', c6.kappa); anotar('corte6_precisionEsperado', c6.precisionEsperado); anotar('corte6_sensEsperado', c6.sensEsperado);
    largos.forEach((x, q) => { const y = medir(x); anotar(`n${LARGOS[q]}_exactitud`, y.exactitud); anotar(`n${LARGOS[q]}_kappa`, y.kappa); anotar(`n${LARGOS[q]}_kappaPonderado`, y.kappaPonderado); });
    anotar('alerta_sensibilidad', vp / (vp + fn)); anotar('alerta_especificidad', vn / (vn + fp)); anotar('alerta_precision', vp / (vp + fp));
    anotar('foco_exacto', foco / conFoco); anotar('foco_dos', foco2 / conFoco); anotar('foco_brecha', brecha / conFoco); 
    for (const f of ['sueltos', 'todo'] as const) { const [n, si, no] = ideas[f]; anotar(`idea_${f}_detectada`, si! / n!); anotar(`idea_${f}_sinTenerla`, no! / sinIdea); }
  }
  const resumen = Object.fromEntries(Object.entries(series).map(([k, x]) => { const o = [...x].sort((a, b) => a - b); return [k, { media: media(x), bajo: o[Math.floor(.025 * o.length)], alto: o[Math.ceil(.975 * o.length) - 1] }]; }));
  return { resumen, matriz: total.map((f, i) => f.map(x => x / REPETICIONES / reparto[i]!)), curva: curva.map(([a, n], i) => ({ dominio: .125 + i * .05, acierto: n ? a! / n : null, n })) };
}
const resultados = ESCENARIOS.map((e, i) => ({ ...e, ...correr(e, i === 0) }));
writeFileSync(new URL('resultados.json', import.meta.url), JSON.stringify({ semilla: SEMILLA, repeticiones: REPETICIONES, rangos: RANGO, pesoIdea: PESO_IDEA, escenarios: resultados }, null, 1));
writeFileSync(new URL('muestra.csv', import.meta.url), '\ufeff' + muestra.join('\r\n'));
for (const e of resultados) {
  console.log(`\n${e.nombre}: ${REPETICIONES} repeticiones de ${e.reparto.reduce((a, b) => a + b)} estudiantes simulados`); console.table(e.matriz.map(f => f.map(x => +(x * 100).toFixed(1))));
  for (const [k, v] of Object.entries(e.resumen)) console.log(k.padEnd(26), v.media.toFixed(3), `[${v.bajo!.toFixed(3)}; ${v.alto!.toFixed(3)}]`);
}
