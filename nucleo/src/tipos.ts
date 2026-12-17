export type IdHabilidad = 'representar' | 'comparar' | 'ubicar' | 'calcular';
export type Nivel = 'inicio' | 'proceso' | 'esperado';
export type TipoPartida = 'diagnostico' | 'practica';
export type Familia = 'sueltos' | 'todo' | 'conteo' | 'consigna';
export type TipoIntervencion = 'avanzar' | 'reforzar' | 'acompañar';

export interface Habilidad { id: IdHabilidad; nombre: string; puesto: string; describe: string; idea: string }
export interface Opcion { valor: string; error: string | null }
export interface Numeros { n: number; k: number; d: number; a: number; b: number; e: number; total: number }
export type IdReto = 'reconocer' | 'marcar' | 'comparar_igual' | 'comparar_distinto' | 'equivalente' | 'recta' | 'conjunto' | 'suma';
export type Dibujo = 'pizza' | 'barra' | 'jarras' | 'pasteles' | 'equivalentes' | 'recta' | 'galletas' | 'suma';

export interface DatosReto extends Partial<Numeros> {
  habilidad: IdHabilidad; tipo: 'opciones' | 'marcar' | 'recta'; dibujo: Dibujo;
  pregunta: string; correcta: string; opciones?: Opcion[]; clasificar?: (valor: string) => string;
}
export interface Reto extends DatosReto { id: IdReto; numero: number; version: 'A' | 'B' }

/** Primer intento de un reto: es lo único que se usa para el nivel. */
export interface PrimerIntento { habilidad: IdHabilidad; error1: string | null }
export interface ResultadoHabilidad { id: IdHabilidad; nombre: string; respondidos: number; aciertos: number; completa: boolean; nivel: Nivel | null; alerta: boolean }
export interface Intervencion { tipo: TipoIntervencion; habilidad: IdHabilidad | null }
export interface Evaluacion {
  completo: boolean; aciertos: number; total: number; nivel: Nivel | null; habilidades: ResultadoHabilidad[];
  cuenta: Partial<Record<Familia, number>>; repetidas: Familia[]; intervencion: Intervencion | null;
}
