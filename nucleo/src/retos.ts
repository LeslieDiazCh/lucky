// Banco de retos: contenido pedagógico, sin pantallas.
// Cada reto mide una habilidad y clasifica cada respuesta equivocada en un tipo de error.
import type { DatosReto, Familia, Habilidad, IdHabilidad, IdReto, Numeros, Opcion, Reto, TipoPartida } from './tipos.ts';

export const HABILIDADES: Habilidad[] = [
  { id: 'representar', nombre: 'Representar', puesto: 'Pizzas y chocolates',
    describe: 'Reconoce y representa una fracción como parte de un todo.',
    idea: 'El número de abajo dice en cuántas partes iguales se divide el todo. El de arriba dice cuántas de esas partes tomas.' },
  { id: 'comparar', nombre: 'Comparar', puesto: 'Jugos y pasteles',
    describe: 'Compara fracciones según su tamaño y no según sus números sueltos.',
    idea: 'Si divides un pastel en más partes, cada parte sale más pequeña. Por eso 1/8 es menor que 1/4.' },
  { id: 'ubicar', nombre: 'Equivalencia y recta', puesto: 'El puente',
    describe: 'Halla fracciones equivalentes y ubica fracciones en la recta numérica.',
    idea: 'Una misma cantidad puede escribirse de varias formas: 1/2 y 4/8 ocupan el mismo espacio.' },
  { id: 'calcular', nombre: 'Calcular', puesto: 'Galletas y refresco',
    describe: 'Halla la fracción de un conjunto y suma fracciones de igual denominador.',
    idea: 'Al sumar partes del mismo tamaño, cuentas las partes. El tamaño de cada parte no cambia.' }
];

// Tipos de error, agrupados por la idea equivocada que los explica.
export const FAMILIAS: Record<Familia, string> = {
  sueltos: 'Lee el numerador y el denominador como números separados',
  todo: 'Confunde la parte con lo que falta o con el total',
  conteo: 'Se equivoca al contar las partes',
  consigna: 'Confunde lo que pide el reto'
};
export const ERRORES: Record<string, [Familia, string]> = {
  parte_faltante: ['todo', 'Indica la parte que falta'],
  parte_parte: ['todo', 'Compara parte con parte, no con el total'],
  invierte: ['todo', 'Invierte numerador y denominador'],
  complemento: ['todo', 'Toma la parte contraria'],
  marca_todo: ['todo', 'Toma todas las partes'],
  igual_denominador: ['sueltos', 'Cree que son iguales porque el denominador es igual'],
  igual_numerador: ['sueltos', 'Cree que son iguales porque el numerador es igual'],
  denominador_mayor: ['sueltos', 'Cree que un denominador mayor da una parte mayor'],
  copia_numerador: ['sueltos', 'Repite el numerador sin ajustar las partes'],
  copia_denominador: ['sueltos', 'Usa el denominador como numerador'],
  aditivo: ['sueltos', 'Suma lo mismo arriba y abajo'],
  denominador_cantidad: ['sueltos', 'Toma el denominador como la cantidad'],
  suma_denominadores: ['sueltos', 'Suma también los denominadores'],
  conteo: ['conteo', 'Cuenta mal las partes'],
  cuenta_marcas: ['conteo', 'Cuenta las marcas y no los espacios'],
  elige_menor: ['consigna', 'Elige la menor en lugar de la mayor'],
  no_junta: ['consigna', 'Responde con una sola de las cantidades'],
  resta: ['consigna', 'Resta en lugar de sumar']
};

const op = (valor: string | number, error?: string): Opcion => ({ valor: String(valor), error: error || null });

// Cada función crea un reto a partir de sus números: así existe una versión de
// diagnóstico (A) y otra de práctica (B) con la misma estructura.
const CREAR: Record<IdReto, (x: Numeros) => DatosReto> = {
  reconocer: ({ n, k }) => ({
    habilidad: 'representar', tipo: 'opciones', dibujo: 'pizza', n, k,
    pregunta: `La pizza tenía ${n} porciones iguales. ¿Qué fracción de la pizza queda?`,
    opciones: [op(`${n - k}/${n}`, 'parte_faltante'), op(`${k}/${n}`), op(`${k}/${n - k}`, 'parte_parte'), op(`${n}/${k}`, 'invierte')],
    correcta: `${k}/${n}`
  }),
  marcar: ({ n, k }) => ({
    habilidad: 'representar', tipo: 'marcar', dibujo: 'barra', n, k,
    pregunta: `Toca las partes para marcar ${k}/${n} de la barra de chocolate.`,
    correcta: String(k),
    clasificar: v => +v === n - k ? 'complemento' : +v === n ? 'marca_todo' : 'conteo'
  }),
  comparar_igual: ({ d, a, b }) => ({
    habilidad: 'comparar', tipo: 'opciones', dibujo: 'jarras', d, a, b,
    pregunta: `Las dos jarras son del mismo tamaño. Lee sus etiquetas: ¿en cuál hay más jugo?`,
    opciones: [op(`${a}/${d}`, 'elige_menor'), op(`${b}/${d}`), op('Hay lo mismo', 'igual_denominador')],
    correcta: `${b}/${d}`
  }),
  comparar_distinto: ({ a, b }) => ({
    habilidad: 'comparar', tipo: 'opciones', dibujo: 'pasteles', a, b,
    pregunta: `Los dos pasteles son del mismo tamaño. Lee las etiquetas: ¿qué porción es más grande?`,
    opciones: [op(`1/${b}`, 'denominador_mayor'), op('Son iguales', 'igual_numerador'), op(`1/${a}`)],
    correcta: `1/${a}`
  }),
  equivalente: ({ d, e }) => ({
    habilidad: 'ubicar', tipo: 'opciones', dibujo: 'equivalentes', d, e,
    pregunta: `1/${d} de la barra es lo mismo que ¿cuántos ${e === 8 ? 'octavos' : 'sextos'}?`,
    opciones: [op(`1/${e}`, 'copia_numerador'), op(`${d}/${e}`, 'copia_denominador'), op(`${e / d}/${e}`), op(`${1 + e - d}/${e}`, 'aditivo')],
    correcta: `${e / d}/${e}`
  }),
  recta: ({ n, k }) => ({
    habilidad: 'ubicar', tipo: 'recta', dibujo: 'recta', n, k,
    pregunta: `El camino va de 0 a 1. Toca el punto donde está ${k}/${n}.`,
    correcta: String(k),
    clasificar: v => +v === k - 1 ? 'cuenta_marcas' : +v === n - k ? 'complemento' : +v === n ? 'marca_todo' : 'conteo'
  }),
  conjunto: ({ total, d }) => ({
    habilidad: 'calcular', tipo: 'marcar', dibujo: 'galletas', n: total, total, d,
    pregunta: `Hay ${total} galletas. Toca 1/${d} de las galletas para entregarlas.`,
    correcta: String(total / d),
    clasificar: v => +v === d ? 'denominador_cantidad' : +v === total - total / d ? 'complemento' : +v === total ? 'marca_todo' : 'conteo'
  }),
  suma: ({ d, a, b }) => ({
    habilidad: 'calcular', tipo: 'opciones', dibujo: 'suma', d, a, b,
    pregunta: `Juntas ${a}/${d} y ${b}/${d} de jarra de refresco de uva. ¿Cuánto refresco hay en total?`,
    opciones: [op(`${a + b}/${2 * d}`, 'suma_denominadores'), op(`${Math.abs(b - a)}/${d}`, 'resta'), op(`${Math.max(a, b)}/${d}`, 'no_junta'), op(`${a + b}/${d}`)],
    correcta: `${a + b}/${d}`
  })
};

const PLAN: [IdReto, Partial<Numeros>, Partial<Numeros>][] = [
  ['reconocer', { n: 4, k: 3 }, { n: 6, k: 5 }],
  ['marcar', { n: 6, k: 5 }, { n: 8, k: 3 }],
  ['comparar_igual', { d: 5, a: 2, b: 4 }, { d: 8, a: 3, b: 5 }],
  ['comparar_distinto', { a: 4, b: 8 }, { a: 3, b: 6 }],
  ['equivalente', { d: 2, e: 8 }, { d: 3, e: 6 }],
  ['recta', { n: 4, k: 3 }, { n: 5, k: 2 }],
  ['conjunto', { total: 12, d: 3 }, { total: 12, d: 4 }],
  ['suma', { d: 5, a: 1, b: 2 }, { d: 8, a: 3, b: 2 }]
];
const armar = (version: 'A' | 'B'): Reto[] => PLAN.map(([id, a, b], i) => ({ id, numero: i + 1, version, ...CREAR[id]((version === 'A' ? a : b) as Numeros) }));
export const DIAGNOSTICO = armar('A');
export const PRACTICA = armar('B');

// Devuelve null si la respuesta es correcta, o el código del error.
export function clasificar(reto: Reto, entrada: string | number): string | null {
  const valor = String(entrada);
  if (valor === reto.correcta) return null;
  if (reto.clasificar) return reto.clasificar(valor);
  const o = reto.opciones?.find(x => x.valor === valor);
  if (!o) throw new Error(`Respuesta no prevista en ${reto.id}: ${valor}`);
  return o.error;
}

// Explicación para el estudiante: dice qué pasó y qué mirar, sin dar la respuesta.
export function explicar(r: Reto, error: string): string {
  const T: Record<string, string | undefined> = {
    parte_faltante: `Esa es la parte que ya se comieron. Cuenta las porciones que quedan.`,
    parte_parte: `Comparaste las que quedan con las que faltan. Abajo va el total de porciones: ${r.n}.`,
    invierte: `Los números están al revés. Abajo va el total de partes y arriba las que quedan.`,
    complemento: ({
      barra: `Marcaste la parte que debía quedar sin marcar. Arriba dice cuántas partes tomas.`,
      recta: `Contaste desde el 1. Empieza en el 0 y avanza hacia la derecha.`,
      galletas: `Esas son las que quedan. Reparte en ${r.d} grupos iguales y entrega solo uno.`
    } as Record<string, string>)[r.dibujo],
    marca_todo: ({
      barra: `Marcaste la barra entera. Arriba dice cuántas partes tomas.`,
      recta: `Ese punto es 1, el camino completo. La fracción que buscas está antes.`,
      galletas: `Esas son todas. Reparte en ${r.d} grupos iguales y entrega solo uno.`
    } as Record<string, string>)[r.dibujo],
    igual_denominador: `Las partes miden lo mismo, pero no hay la misma cantidad. Mira cuántas partes están llenas.`,
    igual_numerador: `En los dos tomas una porción, pero no miden lo mismo. Mira en cuántas partes se cortó cada pastel.`,
    denominador_mayor: `${r.b} es mayor que ${r.a}, pero aquí indica en cuántas partes se corta. Con más cortes, cada porción es más pequeña.`,
    copia_numerador: `Las partes ahora son más pequeñas. Con una sola no llegas a cubrir lo mismo.`,
    copia_denominador: `Ese número dice en cuántas partes se dividió la primera barra. Mira cuántas partes pequeñas cubren lo mismo.`,
    aditivo: `Sumar lo mismo arriba y abajo cambia la cantidad. Mira qué partes pequeñas cubren el mismo espacio.`,
    denominador_cantidad: `El ${r.d} no dice cuántas galletas entregas. Dice en cuántos grupos iguales las repartes.`,
    suma_denominadores: `Sumaste también los números de abajo. Las partes siguen siendo del mismo tamaño: solo cuentas cuántas hay.`,
    cuenta_marcas: `Contaste el 0 como si fuera un paso. Cuenta los saltos, no las marcas.`,
    conteo: ({
      barra: `Cuenta otra vez. Arriba dice cuántas partes debes marcar.`,
      recta: `Cuenta los saltos desde el 0. Cada salto es 1/${r.n}.`,
      galletas: `Reparte las ${r.total} galletas en ${r.d} grupos iguales. Entrega solo un grupo.`
    } as Record<string, string>)[r.dibujo],
    elige_menor: `Esa jarra tiene menos. Mira cuántas partes están llenas en cada una.`,
    no_junta: `Esa es solo una de las dos cantidades. Junta las dos.`,
    resta: `Aquí quitaste una cantidad de la otra. El reto pide juntarlas.`
  };
  return T[error] ?? 'Mira otra vez el dibujo e inténtalo de nuevo.';
}

// Cierre para quien falló los dos intentos: explica la respuesta correcta de ese mismo reto.
const CIERRE: Record<IdReto, (r: Numeros) => string> = {
  reconocer: ({ n, k }) => `La pizza tenía ${n} porciones y quedan ${k}. Por eso queda ${k}/${n}.`,
  marcar: ({ n, k }) => `La barra tiene ${n} partes iguales. ${k}/${n} quiere decir ${k} de esas partes.`,
  comparar_igual: ({ d, a, b }) => `Las partes miden lo mismo, y ${b} son más que ${a}. Por eso hay más en ${b}/${d}.`,
  comparar_distinto: ({ a, b }) => `En ${b} partes, cada porción sale más pequeña que en ${a}. Por eso 1/${a} es más grande.`,
  equivalente: ({ d, e }) => `1/${d} y ${e / d}/${e} ocupan el mismo espacio: son la misma cantidad.`,
  recta: ({ n, k }) => `Desde el 0, cada salto es 1/${n}. Con ${k} saltos llegas a ${k}/${n}.`,
  conjunto: ({ total, d }) => `Reparte las ${total} galletas en ${d} grupos iguales. Cada grupo tiene ${total / d}: eso es 1/${d}.`,
  suma: ({ d, a, b }) => `Las partes miden lo mismo, así que solo las cuentas: ${a} + ${b} = ${a + b}. Queda ${a + b}/${d}.`
};
export const cerrar = (r: Reto): string => CIERRE[r.id](r as unknown as Numeros);

export const retosDe = (tipo: TipoPartida, habilidad: IdHabilidad | null): Reto[] =>
  tipo === 'diagnostico' ? DIAGNOSTICO : PRACTICA.filter(x => x.habilidad === habilidad);

/** ¿Es una respuesta que la pantalla puede enviar? Evita guardar datos imposibles. */
export function esPosible(reto: Reto, valor: string): boolean {
  if (reto.opciones) return reto.opciones.some(o => o.valor === valor);
  return /^\d{1,2}$/.test(valor) && +valor >= 1 && +valor <= (reto.n ?? 0);
}
