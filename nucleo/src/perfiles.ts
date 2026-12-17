// Estudiantes SIMULADOS: cada uno responde siempre con la misma idea equivocada.
// Sirven para probar el diagnóstico; no son datos de niños reales.
import { clasificar, DIAGNOSTICO } from './retos.ts';
import type { Familia, IdHabilidad, Nivel, PrimerIntento, TipoIntervencion } from './tipos.ts';

export interface Perfil {
  id: string; nombre: string; describe: string; respuestas: (string | number)[];
  espera: { nivel: Nivel; foco: IdHabilidad | null; tipo: TipoIntervencion; repetida: Familia | null };
}

export const PERFILES: Perfil[] = [
  { id: 'A', nombre: 'Estudiante A', describe: 'Lee los números de la fracción por separado',
    respuestas: ['3/4', 5, 'Hay lo mismo', '1/8', '1/8', 3, 3, '3/10'],
    espera: { nivel: 'inicio', foco: 'comparar', tipo: 'acompañar', repetida: 'sueltos' } },
  { id: 'B', nombre: 'Estudiante B', describe: 'Confunde la parte con lo que falta',
    respuestas: ['1/4', 1, '4/5', '1/4', '4/8', 1, 8, '3/5'],
    espera: { nivel: 'proceso', foco: 'representar', tipo: 'acompañar', repetida: 'todo' } },
  { id: 'C', nombre: 'Estudiante C', describe: 'Solo falla al sumar fracciones',
    respuestas: ['3/4', 5, '4/5', '1/4', '4/8', 3, 4, '3/10'],
    espera: { nivel: 'esperado', foco: 'calcular', tipo: 'reforzar', repetida: null } },
  { id: 'D', nombre: 'Estudiante D', describe: 'Responde todo correctamente',
    respuestas: ['3/4', 5, '4/5', '1/4', '4/8', 3, 4, '3/5'],
    espera: { nivel: 'esperado', foco: null, tipo: 'avanzar', repetida: null } }
];

export const responder = (p: Perfil): PrimerIntento[] =>
  DIAGNOSTICO.map((r, i) => ({ habilidad: r.habilidad, error1: clasificar(r, p.respuestas[i]!) }));
