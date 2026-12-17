// Casos de uso del estudiante. El servidor clasifica el error y calcula el nivel:
// la pantalla solo muestra lo que aquí se decide.
import { clasificar, esPosible, evaluar, explicar, HABILIDADES, retosDe } from '@feria/nucleo';
import type { Evaluacion, IdHabilidad, Reto, TipoPartida } from '@feria/nucleo';
import type { BaseDatos, Consulta } from './bd.ts';
import { Falla } from './falla.ts';

export interface FilaPartida { id: number; estudiante_id: number; tipo: TipoPartida; habilidad: IdHabilidad | null; apoyo_visual: boolean; fin: Date | null }
export interface FilaRespuesta { partida_id: number; reto: string; habilidad: IdHabilidad; intento: 1 | 2; valor: string; error: string | null; ms: number | null }

export const primeros = (r: FilaRespuesta[]) => r.filter(x => x.intento === 1).map(x => ({ habilidad: x.habilidad, error1: x.error }));
const cerrado = (r: FilaRespuesta[], id: string) => r.some(x => x.reto === id && (x.error === null || x.intento === 2));
const respuestasDe = (bd: Consulta, partida: number) => bd.q<FilaRespuesta>('SELECT * FROM respuesta WHERE partida_id = $1 ORDER BY id', [partida]);

/** Empieza una partida o retoma la que quedó abierta. */
export async function empezar(bd: BaseDatos, estudiante: number, tipo: TipoPartida) {
  return bd.transaccion(async t => {
    await t.q('SELECT id FROM estudiante WHERE id = $1 FOR UPDATE', [estudiante]);
    let [p] = await t.q<FilaPartida>('SELECT * FROM partida WHERE estudiante_id = $1 AND tipo = $2 AND fin IS NULL', [estudiante, tipo]);
    if (!p) {
      let habilidad: string | null = null, apoyo = false;
      if (tipo === 'practica') {
        const [u] = await t.q<{ intervencion: string; intervencion_habilidad: string | null }>(
          `SELECT intervencion, intervencion_habilidad FROM partida WHERE estudiante_id = $1 AND tipo = 'diagnostico' AND fin IS NOT NULL ORDER BY fin DESC, id DESC LIMIT 1`, [estudiante]);
        if (!u?.intervencion_habilidad) throw new Falla(409, 'No hay una práctica pendiente');
        habilidad = u.intervencion_habilidad; apoyo = u.intervencion === 'acompañar';
      }
      [p] = await t.q<FilaPartida>('INSERT INTO partida (estudiante_id, tipo, habilidad, apoyo_visual) VALUES ($1, $2, $3, $4) RETURNING *', [estudiante, tipo, habilidad, apoyo]);
    }
    const r = await respuestasDe(t, p!.id), retos = retosDe(tipo, p!.habilidad);
    const n = retos.findIndex(x => !cerrado(r, x.id)), previa = n < 0 ? undefined : r.find(x => x.reto === retos[n]!.id);
    return { id: p!.id, tipo, habilidad: p!.habilidad, apoyoVisual: p!.apoyo_visual, posicion: n, intento: previa ? 2 : 1,
      explicacion: previa?.error ? explicar(retos[n]!, previa.error) : null,
      // Cómo se cerró cada reto anterior: en el primer intento, en el segundo o con la respuesta mostrada
      logros: retos.slice(0, Math.max(0, n)).map(x => r.find(y => y.reto === x.id && !y.error)?.intento ?? 0) };
  });
}

export interface RespuestaServidor {
  correcto: boolean; cerrado: boolean; explicacion: string | null; correcta: string | null;
  apoyo: IdHabilidad | null; terminada: boolean; evaluacion: Evaluacion | null;
}

export async function responder(bd: BaseDatos, estudiante: number, partida: number, dato: { reto: string; intento: 1 | 2; valor: string; ms: number }): Promise<RespuestaServidor> {
  return bd.transaccion(async t => {
    const [p] = await t.q<FilaPartida>('SELECT * FROM partida WHERE id = $1 AND estudiante_id = $2 FOR UPDATE', [partida, estudiante]);
    if (!p) throw new Falla(404, 'La partida no existe');
    if (p.fin) throw new Falla(409, 'La partida ya terminó');
    const previas = await respuestasDe(t, p.id), retos = retosDe(p.tipo, p.habilidad);
    const reto: Reto | undefined = retos.find(x => !cerrado(previas, x.id));
    if (!reto || reto.id !== dato.reto) throw new Falla(409, 'Ese reto no es el que corresponde');
    const intento = previas.some(x => x.reto === reto.id) ? 2 : 1;
    if (intento !== dato.intento) throw new Falla(409, 'Ese intento ya se registró');
    if (!esPosible(reto, dato.valor)) throw new Falla(400, 'La respuesta no es válida para este reto');

    const error = clasificar(reto, dato.valor);
    await t.q('INSERT INTO respuesta (partida_id, reto, habilidad, intento, valor, error, ms) VALUES ($1, $2, $3, $4, $5, $6, $7)',
      [p.id, reto.id, reto.habilidad, intento, dato.valor, error, dato.ms]);
    const todas = await respuestasDe(t, p.id), listo = error === null || intento === 2;
    const e = evaluar(primeros(todas)), enAlerta = e.habilidades.find(h => h.id === reto.habilidad)!.alerta;
    if (p.tipo === 'diagnostico' && enAlerta) await t.q('INSERT INTO alerta (partida_id, habilidad) VALUES ($1, $2) ON CONFLICT DO NOTHING', [p.id, reto.habilidad]);

    const terminada = retos.every(x => cerrado(todas, x.id));
    if (terminada) {
      const i = p.tipo === 'diagnostico' ? e.intervencion : null;
      await t.q('UPDATE partida SET fin = now(), aciertos = $2, nivel = $3, intervencion = $4, intervencion_habilidad = $5 WHERE id = $1',
        [p.id, e.aciertos, i ? e.nivel : null, i?.tipo ?? null, i?.habilidad ?? null]);
    }
    return { correcto: error === null, cerrado: listo, explicacion: error && !listo ? explicar(reto, error) : null, correcta: listo ? reto.correcta : null,
      apoyo: listo && enAlerta && p.tipo === 'diagnostico' ? reto.habilidad : null, terminada, evaluacion: terminada ? e : null };
  });
}

/** Diagnósticos terminados de un estudiante, del más antiguo al más reciente. */
export async function historial(bd: Consulta, estudiante: number) {
  const partidas = await bd.q<FilaPartida & { fin: Date }>('SELECT * FROM partida WHERE estudiante_id = $1 AND fin IS NOT NULL ORDER BY fin, id', [estudiante]);
  const r = await bd.q<FilaRespuesta>('SELECT r.* FROM respuesta r JOIN partida p ON p.id = r.partida_id WHERE p.estudiante_id = $1 AND p.fin IS NOT NULL ORDER BY r.id', [estudiante]);
  return partidas.map(p => {
    const suyas = r.filter(x => x.partida_id === p.id);
    return { id: p.id, tipo: p.tipo, habilidad: p.habilidad, fecha: p.fin, evaluacion: evaluar(primeros(suyas)),
      respuestas: suyas.map(({ reto, intento, valor, error, ms }) => ({ reto, intento, valor, error, ms })) };
  });
}
export const nombreHabilidad = (id: string) => HABILIDADES.find(h => h.id === id)?.nombre ?? id;
