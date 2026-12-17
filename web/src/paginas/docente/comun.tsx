// Piezas y cálculos que comparten las vistas del docente.
import { useLayoutEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { HABILIDADES, NIVELES } from '@feria/nucleo';
import type { Evaluacion, Intervencion, Nivel } from '@feria/nucleo';
import { animal } from '../../animales.ts';
import type { Fila, PracticaResumen, SesionResumen } from '../../api.ts';

export const ORDEN: Nivel[] = ['inicio', 'proceso', 'esperado'];
export type Cuentas = Record<Nivel, number>;
export const contar = (niveles: Nivel[]) => Object.fromEntries(ORDEN.map(n => [n, niveles.filter(x => x === n).length])) as Cuentas;
export const promedio = (x: number[]) => x.length ? x.reduce((s, n) => s + n, 0) / x.length : 0;
export const decimal = (x: number) => x.toFixed(1).replace('.', ',');
export const porciento = (n: number, total: number) => total ? `${Math.round(n / total * 100)} %` : '–';
export const plural = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;

const ACCION = { acompañar: 'Apoyo visual', reforzar: 'Retos parecidos', avanzar: 'Pasar al siguiente contenido' };
export const nombreHabilidad = (id: string) => HABILIDADES.find(h => h.id === id)!.nombre;
export const sugerencia = (i: Intervencion) => `${ACCION[i.tipo]}${i.habilidad ? `: ${nombreHabilidad(i.habilidad).toLowerCase()}` : ''}`;
export const enAlerta = (e: Evaluacion | null) => e?.habilidades.filter(h => h.alerta) ?? [];

/** Agrupa por semana (de lunes a domingo) el último diagnóstico de cada estudiante en esa semana. */
export function porSemana(filas: Fila[], cuantas = 10) {
  const lunes = (f: string) => { const d = new Date(f); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return d.getTime(); };
  const semanas = new Map<number, SesionResumen[]>();
  for (const e of filas) for (const [k, s] of new Map(e.sesiones.map(s => [lunes(s.fecha), s]))) semanas.set(k, [...semanas.get(k) ?? [], s]);
  return [...semanas].sort((a, b) => a[0] - b[0]).slice(-cuantas).map(([k, sesiones]) => ({ fecha: new Date(k).toISOString(), sesiones }));
}

/** Todo lo que el aula terminó, de lo más reciente a lo más antiguo. */
export const actividad = (filas: Fila[]) => filas.flatMap(e => [...e.sesiones.map(s => ({ e, fecha: s.fecha, diagnostico: s as SesionResumen | null, practica: null as PracticaResumen | null })), ...e.practicas.map(p => ({ e, fecha: p.fecha, diagnostico: null, practica: p }))])
  .sort((a, b) => b.fecha.localeCompare(a.fecha));

/** Los últimos días de clases (sin sábados ni domingos, salvo que haya actividad) hasta la sesión más reciente. */
export function porDia(hechos: ReturnType<typeof actividad>, cuantos = 10) {
  const clave = (d: Date) => d.toDateString(), dias = Map.groupBy(hechos, h => clave(new Date(h.fecha))), d = new Date(hechos[0]?.fecha ?? Date.now()), lista: { fecha: Date; diagnosticos: number; practicas: number }[] = [];
  for (let i = 0; lista.length < cuantos && i < 60; i++, d.setDate(d.getDate() - 1)) {
    const suyos = dias.get(clave(d)) ?? [], n = suyos.filter(h => h.diagnostico).length;
    if (suyos.length || d.getDay() % 6) lista.unshift({ fecha: new Date(d), diagnosticos: n, practicas: suyos.length - n });
  }
  return lista;
}

const TRAZOS = {
  resumen: 'M4 13h6V4H4zM14 20h6V4h-6zM4 20h6v-3H4z',
  estudiantes: 'M9 11a3.5 3.5 0 1 0 0-7a3.5 3.5 0 0 0 0 7zM2.5 20c0-3.600 2.900-6 6.500-6s6.500 2.400 6.500 6M16 4.500a3.500 3.500 0 0 1 0 6.200M18 14.500c2.100.8 3.500 2.800 3.500 5.500',
  habilidades: 'M5 20V10M11 20V4M17 20v-7M3 20h18',
  mas: 'M12 5v14M5 12h14',
  salir: 'M14 4h5v16h-5M10 8l-4 4l4 4M6 12h9',
  cerrar: 'M6 6l12 12M18 6L6 18',
  actualizar: 'M20 5v5h-5M4 19v-5h5M19 10a7.500 7.500 0 0 0-13-3M5 14a7.500 7.500 0 0 0 13 3',
  descargar: 'M12 4v11M7 11l5 5l5-5M4 20h16',
  imprimir: 'M7 8V4h10v4M7 17H4V8h16v9h-3M7 14h10v6H7z',
  evolucion: 'M4 18l5-6l4 3l7-9M15 6h5v5',
  respuestas: 'M10 6h10M10 12h10M10 18h10M4 6l1 1l2-2M4 12l1 1l2-2M4 18l1 1l2-2',
  apoyo: 'M12 20s-7-4.500-7-10a4 4 0 0 1 7-2.500a4 4 0 0 1 7 2.500c0 5.500-7 10-7 10z',
  nivel: 'M12 3a9 9 0 1 0 9 9h-9zM16 3.800a9 9 0 0 1 4.200 4.200H16z',
  idea: 'M9 18h6M10 21h4M12 3a6 6 0 0 0-3.500 10.900V15h7v-1.100A6 6 0 0 0 12 3z',
  retos: 'M9 6h11M9 12h11M9 18h11M4.500 6h.01M4.500 12h.01M4.500 18h.01',
  actividad: 'M3 12h4l3-7l4 14l3-7h4',
  aciertos: 'M5 12l4 4L19 6',
  buscar: 'M11 18a7 7 0 1 0 0-14a7 7 0 0 0 0 14zM16 16l5 5'
};
export type NombreIcono = keyof typeof TRAZOS;
export const Icono = ({ de }: { de: NombreIcono }) => <svg className="icono" viewBox="0 0 24 24" aria-hidden="true"><path d={TRAZOS[de]} /></svg>;

/** Foto de perfil: un animal dibujado que depende del apodo. */
export const Foto = ({ de, grande }: { de: string; grande?: boolean }) => <span className={`foto${grande ? ' grande' : ''}`} aria-hidden="true" dangerouslySetInnerHTML={{ __html: animal(de) }} />;
/** Aciertos de una habilidad: dos puntos, llenos según los logrados. */
export const Puntos = ({ n, t }: { n: number; t: string }) => <span className={`puntitos ${ORDEN[n]}`} role="img" aria-label={t} data-t={t}>{[0, 1].map(i => <i key={i} className={i < n ? 'x' : ''} />)}</span>;
export const Nivelito = ({ nivel }: { nivel: Nivel | null | undefined }) => <span className={`nivel ${nivel ?? ''}`}>{nivel ? NIVELES[nivel] : 'Sin datos'}</span>;
export const Tarjeta = ({ titulo, icono, extra, className = '', children }: { titulo: string; icono?: NombreIcono; extra?: ReactNode; className?: string; children: ReactNode }) =>
  <section className={`tarjeta ${className}`}><header>{icono && <Icono de={icono} />}<h2>{titulo}</h2>{extra}</header>{children}</section>;
export const Leyenda = ({ de = ORDEN.map(n => [n, NIVELES[n]]) }: { de?: string[][] }) => <div className="leyenda">{de.map(([c, t]) => <span key={c}><i className={c} />{t}</span>)}</div>;

/** Etiqueta que aparece al pasar el puntero o el foco sobre un elemento con data-t. */
export function ConEtiqueta({ className, children }: { className?: string; children: ReactNode }) {
  const [p, setP] = useState<{ t: string; x: number; y: number } | null>(null);
  const mostrar = (o: EventTarget) => {
    const e = (o as Element).closest('[data-t]');
    if (!e) { setP(null); return; }
    const r = e.getBoundingClientRect();
    setP({ t: e.getAttribute('data-t')!, x: Math.min(innerWidth - 130, Math.max(130, r.left + r.width / 2)), y: Math.max(50, r.top) });
  };
  return <div className={className} onPointerOver={e => mostrar(e.target)} onPointerLeave={() => setP(null)} onFocus={e => mostrar(e.target)} onBlur={() => setP(null)}>
    {children}{p && <div className="etiqueta" role="tooltip" style={{ left: p.x, top: p.y }}>{p.t.includes('|') ? <><b>{p.t.split('|')[0]}</b>{p.t.split('|')[1]}</> : p.t}</div>}</div>;
}

/** Ventana flotante sobre el panel. Se cierra con la X, con Escape o al tocar fuera. */
export function Ventana({ titulo, cerrar, className = '', children }: { titulo: string; cerrar: () => void; className?: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => { const d = ref.current!; d.showModal(); return () => d.close(); }, []);
  return <dialog ref={ref} className={`ventana ${className}`} aria-label={titulo} onCancel={e => { e.preventDefault(); cerrar(); }} onMouseDown={e => { if (e.target === ref.current) cerrar(); }}>
    <button className="cerrar" onClick={cerrar} aria-label="Cerrar"><Icono de="cerrar" /></button>{children}</dialog>;
}
