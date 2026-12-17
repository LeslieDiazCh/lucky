// Datos de demostración. Los estudiantes son SIMULADOS y quedan marcados así en la base.
// El acceso docente de aquí sirve solo para esta demostración local.
import { clasificar, ERRORES, evaluar, retosDe } from '@feria/nucleo';
import type { Familia, IdHabilidad, Reto, TipoPartida } from '@feria/nucleo';
import { pathToFileURL } from 'node:url';
import type { BaseDatos, Consulta } from './bd.ts';
import { cifrar } from './sesiones.ts';

export const DEMO = { usuario: 'demo', clave: 'feria-demo-2026', aula: 'GATO24', vacia: 'AULA55', segunda: 'LUNA36' };

// Cada fila: apodo, probabilidad de fallar un reto en la primera sesión, cuánto baja por semana,
// ideas equivocadas más frecuentes y sesiones a las que faltó.
type Simulado = [apodo: string, falla: number, mejora: number, ideas: Familia[], faltas?: number[]];
const SESIONES = 10, TODAS = Array.from({ length: SESIONES }, (_, i) => i);
const CUARTO: Simulado[] = [
  ['Panda', .78, .13, ['sueltos']], ['Koala', .7, .02, ['sueltos']], ['Bunny', .45, .12, ['todo']],
  ['Dolphin', .6, .1, ['todo', 'conteo']], ['Fox', .75, .05, ['sueltos', 'conteo']], ['Tiger', .4, .1, ['consigna']],
  ['Turtle', .85, .04, ['todo', 'sueltos']], ['Otter', .5, .1, ['conteo']], ['Bear', .62, .11, ['sueltos']],
  ['Robin', .35, .09, ['todo']], ['Penguin', .72, .1, ['sueltos', 'consigna'], [3, 7]], ['Lion', .2, .05, ['sueltos']],
  ['Eagle', .3, .08, ['consigna']], ['Zebra', .66, .12, ['sueltos']], ['Giraffe', .55, .07, ['todo'], [1, 5]],
  ['Whale', .8, .09, ['sueltos', 'todo']], ['Owl', .25, .06, ['sueltos']], ['Deer', .58, .12, ['conteo']],
  ['Parrot', .68, .03, ['sueltos'], [2, 8]], ['Beaver', .5, .09, ['sueltos']], ['Swan', .42, .1, ['todo']],
  ['Seal', .74, .12, ['sueltos']], ['Falcon', .36, .09, ['sueltos']], ['Hippo', .82, .06, ['sueltos', 'conteo']],
  ['Camel', .6, .13, ['todo']], ['Lynx', .48, .11, ['sueltos']], ['Moose', .7, .08, ['todo'], [0]],
  ['Raccoon', .55, .12, ['sueltos']], ['Duck', 1, 0, [], TODAS], ['Puppy', 1, 0, [], TODAS]
];
const QUINTO: Simulado[] = [
  ['Comet', .5, .13, ['sueltos']], ['Pixel', .38, .1, ['todo']], ['Cookie', .62, .12, ['sueltos', 'conteo']], ['Rocket', .3, .08, ['consigna']],
  ['Sunny', .55, .11, ['sueltos']], ['Cloud', .7, .05, ['todo', 'sueltos'], [2, 6]], ['Maple', .44, .1, ['conteo']], ['Pepper', .66, .13, ['sueltos']],
  ['Bubble', .48, .09, ['todo']], ['Star', .25, .07, ['sueltos']], ['Mango', .58, .03, ['sueltos', 'consigna']], ['Jelly', .52, .12, ['todo'], [4]],
  ['Breeze', .4, .11, ['sueltos']], ['Ocean', .64, .1, ['conteo']], ['Berry', .35, .09, ['sueltos']], ['Storm', .72, .08, ['sueltos', 'todo'], [0]],
  ['Lemon', .46, .12, ['consigna']], ['Ruby', .56, .1, ['sueltos']], ['Noodle', .6, .11, ['todo']], ['Flash', .33, .08, ['sueltos'], [7]],
  ['Waffle', .5, .04, ['sueltos', 'conteo']], ['Coral', .42, .1, ['todo']], ['Biscuit', .68, .12, ['sueltos']], ['Echo', 1, 0, [], TODAS]
];
// Unas habilidades cuestan más que otras
const DIFICULTAD: Record<IdHabilidad, number> = { representar: -.16, comparar: .08, ubicar: .02, calcular: .1 };

/** Números pseudoaleatorios con semilla fija: la demostración sale siempre igual. */
function azar(semilla: number) {
  return () => {
    semilla = (semilla + 0x6D2B79F5) | 0; let t = Math.imul(semilla ^ (semilla >>> 15), 1 | semilla);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const posibles = (r: Reto) => r.opciones ? r.opciones.map(o => o.valor) : Array.from({ length: r.n ?? 0 }, (_, j) => String(j + 1));

/** Elige una respuesta equivocada; las ideas propias del estudiante pesan más. */
function equivocada(r: Reto, ideas: Familia[], al: () => number) {
  const o = posibles(r).filter(v => v !== r.correcta).map(v => ({ v, p: ideas.includes(ERRORES[clasificar(r, v)!]![0]) ? 8 : 1 }));
  let x = al() * o.reduce((s, y) => s + y.p, 0);
  return (o.find(y => (x -= y.p) < 0) ?? o.at(-1)!).v;
}

/** Lunes de la última semana con clases: la actual si ya pasaron el lunes y el martes; si no, la anterior. */
function ultimoLunes(hoy: Date) {
  const d = new Date(hoy); d.setHours(0, 0, 0, 0);
  const dia = (d.getDay() + 6) % 7; d.setDate(d.getDate() - dia - (dia < 2 ? 7 : 0));
  return d;
}

async function simularAula(t: Consulta, aula: number, estudiantes: Simulado[]) {
  const hoy = new Date(), lunes = ultimoLunes(hoy); hoy.setHours(0, 0, 0, 0);
  /** Fecha de una sesión: semana, día de lunes a viernes y minuto desde las 8:00. */
  const cuando = (semana: number, dia: number, minuto: number) => { const d = new Date(lunes); d.setDate(d.getDate() - (SESIONES - 1 - semana) * 7 + dia); d.setHours(8, minuto); return d; };
  const respuestas: object[] = [], alertas: object[] = [];
  for (const [k, [apodo, falla, mejora, ideas, faltas = []]] of estudiantes.entries()) {
    const al = azar(estudiantes.length * 7919 + k * 101), [e] = await t.q<{ id: number }>('INSERT INTO estudiante (aula_id, apodo, simulado) VALUES ($1, $2, true) RETURNING id', [aula, apodo]);
    const jugar = async (tipo: TipoPartida, habilidad: IdHabilidad | null, apoyo: boolean, p: number, fin: Date) => {
      const primeras = retosDe(tipo, habilidad).map(reto => {
        const mal = al() < Math.min(.95, Math.max(.03, p + DIFICULTAD[reto.habilidad])), valor = mal ? equivocada(reto, ideas, al) : reto.correcta;
        return { reto, valor, error: clasificar(reto, valor), ms: Math.round(7000 + al() * 14000 + (mal ? 5000 : 0)) };
      });
      const ev = evaluar(primeras.map(x => ({ habilidad: x.reto.habilidad, error1: x.error }))), i = ev.intervencion;
      const [g] = await t.q<{ id: number }>(`INSERT INTO partida (estudiante_id, tipo, habilidad, apoyo_visual, inicio, fin, aciertos, nivel, intervencion, intervencion_habilidad)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) RETURNING id`,
        [e!.id, tipo, habilidad, apoyo, new Date(+fin - 8 * 60_000), fin, ev.aciertos, ev.nivel, i?.tipo ?? null, i?.habilidad ?? null]);
      for (const x of primeras) {
        const fila = { partida_id: g!.id, reto: x.reto.id, habilidad: x.reto.habilidad, creada: fin };
        respuestas.push({ ...fila, intento: 1, valor: x.valor, error: x.error, ms: x.ms });
        if (x.error) {
          const otra = al() < falla * .35 ? equivocada(x.reto, ideas, al) : x.reto.correcta;
          respuestas.push({ ...fila, intento: 2, valor: otra, error: clasificar(x.reto, otra), ms: Math.round(5000 + al() * 9000) });
        }
      }
      if (tipo === 'diagnostico') for (const h of ev.habilidades.filter(h => h.alerta)) alertas.push({ partida_id: g!.id, habilidad: h.id, creada: fin });
      return i;
    };
    for (let s = 0; s < SESIONES; s++) {
      if (faltas.includes(s)) continue;
      // Un diagnóstico por semana (lunes o martes, según el grupo) y hasta dos prácticas en los días siguientes
      const p = falla - mejora * .33 * s + (al() - .5) * .12, dia = k % 2, i = await jugar('diagnostico', null, false, p, cuando(s, dia, 20 + k * 3));
      for (const [n, espera] of [[0, .8], [1, .45]] as const) {
        const fin = cuando(s, Math.min(4, dia + 1 + n + Math.floor(al() * 2)), 30 + n * 60 + k * 3), va = al() < espera;
        if (i?.habilidad && va && fin < hoy) await jugar('practica', i.habilidad, i.tipo === 'acompañar', p - .1 - n * .05, fin);
      }
    }
  }
  await t.q(`INSERT INTO respuesta (partida_id, reto, habilidad, intento, valor, error, ms, creada)
    SELECT partida_id, reto, habilidad, intento, valor, error, ms, creada
    FROM jsonb_to_recordset($1::jsonb) AS x(partida_id int, reto text, habilidad text, intento smallint, valor text, error text, ms int, creada timestamptz)`, [JSON.stringify(respuestas)]);
  await t.q(`INSERT INTO alerta (partida_id, habilidad, creada) SELECT partida_id, habilidad, creada
    FROM jsonb_to_recordset($1::jsonb) AS x(partida_id int, habilidad text, creada timestamptz)`, [JSON.stringify(alertas)]);
}

async function segundaAula(t: Consulta, docente: number) {
  await t.q(`INSERT INTO aula (docente_id, nombre, grado, codigo) VALUES ($1, '5.º B (demostración)', 5, $2) ON CONFLICT (codigo) DO NOTHING`, [docente, DEMO.segunda]);
  return (await t.q<{ id: number }>('SELECT id FROM aula WHERE codigo = $1', [DEMO.segunda]))[0]!.id;
}

/** Crea el docente, las aulas y los estudiantes simulados si la base está vacía. */
export async function sembrar(bd: BaseDatos): Promise<boolean> {
  const [ya] = await bd.q('SELECT 1 FROM docente LIMIT 1');
  if (ya) return false;
  await bd.transaccion(async t => {
    const [d] = await t.q<{ id: number }>('INSERT INTO docente (usuario, nombre, clave_hash) VALUES ($1, $2, $3) RETURNING id', [DEMO.usuario, 'Docente de aula', cifrar(DEMO.clave)]);
    const [a] = await t.q<{ id: number }>('INSERT INTO aula (docente_id, nombre, grado, codigo) VALUES ($1, $2, 4, $3) RETURNING id', [d!.id, '4.º B (demostración)', DEMO.aula]);
    await t.q('INSERT INTO aula (docente_id, nombre, grado, codigo) VALUES ($1, $2, 5, $3)', [d!.id, '5.º A', DEMO.vacia]);
    await simularAula(t, a!.id, CUARTO); await simularAula(t, await segundaAula(t, d!.id), QUINTO);
  });
  return true;
}

/** Vuelve a crear los estudiantes simulados con fechas recientes. No toca a los demás estudiantes. */
export async function renovar(bd: BaseDatos): Promise<boolean> {
  const [a] = await bd.q<{ id: number; docente_id: number }>('SELECT id, docente_id FROM aula WHERE codigo = $1', [DEMO.aula]);
  if (!a) return false;
  await bd.transaccion(async t => {
    await t.q('UPDATE docente SET nombre = $2 WHERE usuario = $1', [DEMO.usuario, 'Docente de aula']);
    const suyas = 'SELECT p.id FROM partida p JOIN estudiante e ON e.id = p.estudiante_id WHERE e.aula_id = $1 AND e.simulado';
    for (const [id, lista] of [[a.id, CUARTO], [await segundaAula(t, a.docente_id), QUINTO]] as const) {
      await t.q(`DELETE FROM alerta WHERE partida_id IN (${suyas})`, [id]);
      await t.q(`DELETE FROM respuesta WHERE partida_id IN (${suyas})`, [id]);
      await t.q(`DELETE FROM partida WHERE id IN (${suyas})`, [id]);
      await t.q('DELETE FROM estudiante WHERE aula_id = $1 AND simulado', [id]);
      await simularAula(t, id, lista);
    }
  });
  return true;
}

// Uso directo, con el servidor cerrado: npm run semilla
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { configuracion } = await import('./configuracion.ts'), { abrir } = await import('./bd.ts');
  const bd = await abrir(configuracion());
  console.log(await sembrar(bd) ? 'Datos de demostración creados.' : await renovar(bd) ? 'Datos de demostración renovados.' : 'La base no tiene el aula de demostración: no se cambió nada.');
  await bd.cerrar();
}
