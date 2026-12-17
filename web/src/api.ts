// Único punto de contacto con el servidor.
import type { Evaluacion, IdHabilidad, Nivel, TipoPartida } from '@feria/nucleo';

export class ErrorApi extends Error { estado: number; constructor(estado: number, m: string) { super(m); this.estado = estado; } }

async function pedir<T>(ruta: string, cuerpo?: unknown): Promise<T> {
  let r: Response;
  try {
    r = await fetch(`/api${ruta}`, cuerpo === undefined ? {} : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(cuerpo) });
  } catch { throw new ErrorApi(0, 'No hay conexión con el servidor. Inténtalo otra vez.'); }
  if (r.status === 204) return undefined as T;
  const d = await r.json().catch(() => null);
  if (!r.ok) throw new ErrorApi(r.status, d?.mensaje ?? 'Ocurrió un error');
  return d as T;
}

export interface Yo { rol: 'docente' | 'estudiante'; nombre: string }
export interface Partida { id: number; tipo: TipoPartida; habilidad: IdHabilidad | null; apoyoVisual: boolean; posicion: number; intento: 1 | 2; explicacion: string | null; logros: Logro[] }
/** Intento en que se resolvió un reto; 0 si se mostró la respuesta. */
export type Logro = 0 | 1 | 2;
export interface Respuesta { correcto: boolean; cerrado: boolean; explicacion: string | null; correcta: string | null; apoyo: IdHabilidad | null; terminada: boolean; evaluacion: Evaluacion | null }
export interface Sesion { id: number; tipo: TipoPartida; habilidad: IdHabilidad | null; fecha: string; evaluacion: Evaluacion; respuestas: { reto: string; intento: 1 | 2; valor: string; error: string | null; ms: number | null }[] }
export interface Aula { id: number; nombre: string; grado: number; codigo: string; estudiantes: number }
export interface SesionResumen { fecha: string; aciertos: number; nivel: Nivel; habilidades: number[] }
export interface PracticaResumen { fecha: string; habilidad: IdHabilidad; aciertos: number }
export interface Fila { id: number; apodo: string; simulado: boolean; practicas: PracticaResumen[]; sesiones: SesionResumen[]; evaluacion: Evaluacion | null }
export interface RetoResumen { reto: string; respondieron: number; primero: number; segundo: number; errores: { error: string; n: number }[]; segundos: number | null }
export interface ResumenAula { aula: Aula; estudiantes: Fila[]; retos: RetoResumen[] }
export interface Detalle { estudiante: { id: number; apodo: string; simulado: boolean; aula_id: number }; partidas: Sesion[] }

export const api = {
  yo: () => pedir<Yo | null>('/yo'),
  salir: () => pedir<void>('/salir', {}),
  ingresarEstudiante: (codigo: string, apodo: string) => pedir<{ apodo: string }>('/estudiantes/ingreso', { codigo, apodo }),
  ingresarDocente: (usuario: string, clave: string) => pedir<{ nombre: string }>('/docentes/ingreso', { usuario, clave }),
  empezar: (tipo: TipoPartida) => pedir<Partida>('/partidas', { tipo }),
  responder: (id: number, d: { reto: string; intento: 1 | 2; valor: string; ms: number }) => pedir<Respuesta>(`/partidas/${id}/respuestas`, d),
  progreso: () => pedir<Sesion[]>('/mi-progreso'),
  aulas: () => pedir<Aula[]>('/aulas'),
  crearAula: (nombre: string, grado: number) => pedir<Aula>('/aulas', { nombre, grado }),
  aula: (id: number) => pedir<ResumenAula>(`/aulas/${id}`),
  estudiante: (id: number) => pedir<Detalle>(`/estudiantes/${id}`)
};
