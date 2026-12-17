import { Fragment, useCallback, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { NIVELES } from '@feria/nucleo';
import type { Nivel, Reto } from '@feria/nucleo';
import { lucky } from '../dibujos.ts';
import type { Gesto } from '../dibujos.ts';

/** Muestra «3/4» como fracción vertical y mantiene junto el signo que le sigue. */
export function Texto({ children }: { children: string }) {
  return <>{children.split(/((?:\d+|\?)\/\d+[.,:?]?)/).map((t, i) => {
    const m = /^(\d+|\?)\/(\d+)([.,:?]?)$/.exec(t);
    return m ? <span className="nr" key={i}><span className="f" role="img" aria-label={`${m[1]} sobre ${m[2]}`}><i>{m[1]}</i><i>{m[2]}</i></span>{m[3]}</span> : <Fragment key={i}>{t}</Fragment>;
  })}</>;
}

/** Los dibujos se generan solo con números del banco de retos, nunca con texto del usuario. */
export const Svg = ({ dibujo, className }: { dibujo: string; className?: string }) => <div className={className} dangerouslySetInnerHTML={{ __html: dibujo }} />;
export const Lucky = ({ gesto = 'feliz', className = 'lucky' }: { gesto?: Gesto; className?: string }) => <Svg className={className} dibujo={lucky(gesto)} />;
export const Carta = ({ children, className = '' }: { children: ReactNode; className?: string }) => <div className={`carta ${className}`}><div className="in">{children}</div></div>;
export const Volver = ({ onClick, etiqueta = 'Volver' }: { onClick: () => void; etiqueta?: string }) => <button className="red" onClick={onClick} aria-label={etiqueta}>←</button>;
export const EtiquetaNivel = ({ nivel }: { nivel: Nivel | null }) => nivel ? <span className={`niv ${nivel}`}>{NIVELES[nivel]}</span> : <span className="niv">Sin datos</span>;
export const Estrellas = ({ cuantas }: { cuantas: number }) => <span className="estrellas" role="img" aria-label={`${cuantas} de 2 estrellas`}>{[0, 1].map(i => <b key={i} className={i < cuantas ? 'x' : ''}>★</b>)}</span>;

export const mostrarValor = (r: Reto, v: string) =>
  r.tipo === 'recta' ? `${v}/${r.n}` : r.dibujo === 'barra' ? `${v} de ${r.n} partes` : r.dibujo === 'galletas' ? `${v} ${v === '1' ? 'galleta' : 'galletas'}` : v;
export const fecha = (f: string) => new Date(f).toLocaleDateString('es-PE', { day: 'numeric', month: 'short' });

/** Carga datos del servidor con estado de espera y de error. */
export function useDatos<T>(cargar: () => Promise<T>, claves: unknown[]) {
  const [datos, setDatos] = useState<T | null>(null), [error, setError] = useState('');
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const recargar = useCallback(() => { setError(''); return cargar().then(setDatos, (e: Error) => setError(e.message)); }, claves);
  useEffect(() => { setDatos(null); void recargar(); }, [recargar]);
  return { datos, error, recargar };
}
export const Espera = ({ error }: { error: string }) => <section className="centro"><p className={error ? 'error' : ''} role="status">{error || 'Cargando…'}</p></section>;
