// Gráficos del panel. El color siempre va acompañado de un número o un texto.
import { useLayoutEffect, useRef, useState } from 'react';
import { CORTES, NIVELES } from '@feria/nucleo';
import type { Nivel } from '@feria/nucleo';
import type { Sesion } from '../../api.ts';
import { fecha } from '../../componentes/basicos.tsx';
import { ORDEN } from './comun.tsx';
import type { Cuentas } from './comun.tsx';

const total = (c: Cuentas) => ORDEN.reduce((s, n) => s + c[n], 0);
const ALTOS = [...ORDEN].reverse(); // del nivel más alto al más bajo

/** Distribución actual del aula por nivel. */
export function Anillo({ cuentas }: { cuentas: Cuentas }) {
  const t = total(cuentas), R = 60, L = 2 * Math.PI * R;
  let va = 0;
  return <div className="anillo"><svg viewBox="0 0 150 150" role="img" aria-label={ORDEN.map(n => `${NIVELES[n]}: ${cuentas[n]}`).join(', ')}>
    <g transform="rotate(-90 75 75)">{ALTOS.filter(n => cuentas[n]).map(n => {
      const largo = cuentas[n] / t * L, desde = va; va += largo;
      return <circle key={n} cx="75" cy="75" r={R} className={n} strokeDasharray={`${t === cuentas[n] ? L : Math.max(.1, largo - 19)} ${L}`} strokeDashoffset={-desde - 9.5} data-t={`${cuentas[n]} de ${t}|${NIVELES[n]}`} />;
    })}</g>
    <text x="75" y="78" className="cifra">{t}</text><text x="75" y="95">estudiantes</text></svg>
    <ul>{ALTOS.map(n => <li key={n}><i className={n} /><span>{NIVELES[n]}</span><b>{cuentas[n]}</b><span>{Math.round(cuentas[n] / t * 100)} %</span></li>)}</ul></div>;
}

/** Barra de una sola fila dividida por nivel. */
export function Apilada({ cuentas, titulo }: { cuentas: Cuentas; titulo: string }) {
  const t = total(cuentas);
  return <div className="apilada" role="img" aria-label={`${titulo}: ${ORDEN.map(n => `${NIVELES[n]} ${cuentas[n]}`).join(', ')}`}>
    {ORDEN.filter(n => cuentas[n]).map(n => <i key={n} className={n} style={{ flexGrow: cuentas[n] }} data-t={`${cuentas[n]} de ${t}|${NIVELES[n]}`} />)}</div>;
}

export interface Columna { id: string; pie: string; t: string; partes: [clase: string, n: number][] }
/** Columnas finas, de una o varias partes apiladas. */
export function Columnas({ datos, titulo }: { datos: Columna[]; titulo: string }) {
  const mayor = Math.max(1, ...datos.map(d => d.partes.reduce((s, [, n]) => s + n, 0))), paso = [1, 2, 5, 10, 20, 50].find(p => mayor / p <= 4) ?? Math.ceil(mayor / 4), tope = Math.ceil(mayor / paso) * paso;
  return <div className="columnas" role="group" aria-label={titulo}>
    {Array.from({ length: tope / paso + 1 }, (_, i) => <div key={i} className="regla" style={{ bottom: `calc(24px + (100% - 24px) * ${i * paso / tope})` }} aria-hidden="true"><span>{i * paso}</span></div>)}
    {datos.map(d => <div key={d.id} className="columna" role="img" aria-label={d.t.replace('|', ': ')} data-t={d.t}>
      <div>{d.partes.filter(([, n]) => n).map(([c, n]) => <i key={c} className={c} style={{ height: `${n / tope * 100}%` }} />)}</div><span>{d.pie}</span></div>)}</div>;
}

/** Evolución semanal sobre una escala de 0 a 100. */
export function Linea({ puntos, titulo, marcas = ['0', '50', '100'] }: { puntos: { fecha: string; valor: number; texto: string }[]; titulo: string; marcas?: string[] }) {
  // Se dibuja al ancho real de la tarjeta para que el texto no se estire
  const caja = useRef<HTMLDivElement>(null), [W, setW] = useState(240);
  useLayoutEffect(() => { const o = new ResizeObserver(([c]) => setW(Math.max(160, Math.round(c!.contentRect.width)))); o.observe(caja.current!); return () => o.disconnect(); }, []);
  const H = 176, ult = puntos.length - 1, x = (i: number) => 36 + i * (W - 60) / Math.max(1, ult), y = (v: number) => 151 - v * 1.3, muchos = ult > 6;
  return <div ref={caja} className="linea"><svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} role="img" aria-label={`${titulo}: ${puntos.map(p => `${fecha(p.fecha)}, ${p.texto}`).join('; ')}`}>
    {marcas.map((m, i) => { const v = i * 100 / (marcas.length - 1); return <g key={m}><path className="guia" d={`M24 ${y(v)}H${W - 4}`} /><text className="izquierda" x="0" y={y(v) + 4}>{m}</text></g>; })}
    {ult > 0 && <><path className="area" d={`M${x(0)} ${y(0)}L${puntos.map((p, i) => `${x(i)} ${y(p.valor)}`).join('L')}L${x(ult)} ${y(0)}Z`} />
      <polyline className="trazo" points={puntos.map((p, i) => `${x(i)},${y(p.valor)}`).join(' ')} /></>}
    {puntos.map((p, i) => <g key={p.fecha}>{(!muchos || i === ult) && <circle className="punto" cx={x(i)} cy={y(p.valor)} r="4.5" />}
      {(i === 0 || i === ult) && <><text className="fuerte" x={x(i)} y={y(p.valor) + (i === 0 && ult > 0 && puntos[1]!.valor > p.valor ? 19 : -11)}>{p.texto}</text><text x={x(i)} y={H - 6}>{fecha(p.fecha)}</text></>}
      <rect className="toque" x={x(i) - (W - 60) / Math.max(1, ult) / 2} y="16" width={(W - 60) / Math.max(1, ult)} height="136" data-t={`${p.texto}|${fecha(p.fecha)}`} /></g>)}</svg></div>;
}

/** Aciertos de un estudiante en pequeño, para la tabla. */
export function Chispa({ valores }: { valores: number[] }) {
  if (valores.length < 2) return <span className="suave">Una sesión</span>;
  const v = valores.slice(-10), x = (i: number) => 6 + i * 84 / (v.length - 1), y = (a: number) => 27 - a * 2.75;
  return <svg className="chispa" viewBox="0 0 96 32" role="img" aria-label={`Aciertos por sesión: ${v.join(', ')}`} data-t={`Aciertos por sesión: ${v.join(' · ')}`}>
    <rect width="96" height="32" fill="transparent" /><polyline className="trazo" points={v.map((a, i) => `${x(i)},${y(a)}`).join(' ')} /><circle className="punto" cx={x(v.length - 1)} cy={y(v.at(-1)!)} r="4" /></svg>;
}

/** Aciertos por sesión sobre las franjas de nivel. */
export function Historial({ diag }: { diag: Sesion[] }) {
  const u = diag.slice(-10), W = 760, H = 236, x = (i: number) => 130 + i * (W - 170) / Math.max(1, u.length - 1), y = (a: number) => 184 - a * 18;
  const franjas: [Nivel, number, number][] = [['inicio', -.5, CORTES.proceso - .5], ['proceso', CORTES.proceso - .5, CORTES.esperado - .5], ['esperado', CORTES.esperado - .5, 9.5]];
  return <svg className="historial" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Aciertos por sesión: ${u.map(d => `${fecha(d.fecha)}, ${d.evaluacion.aciertos} de 8`).join('; ')}`}>
    {franjas.map(([n, a, b]) => <g key={n}><rect className={`franja ${n}`} x="92" y={y(b)} width={W - 92} height={y(a) - y(b) - 2} rx="5" /><text className="izquierda" x="0" y={(y(a) + y(b)) / 2 + 5}>{NIVELES[n]}</text></g>)}
    <polyline className="trazo" points={u.map((d, i) => `${x(i)},${y(d.evaluacion.aciertos)}`).join(' ')} />
    {u.map((d, i) => <g key={d.id}><circle className="punto" cx={x(i)} cy={y(d.evaluacion.aciertos)} r="6.5" />
      <text className="fuerte" x={x(i)} y={y(d.evaluacion.aciertos) - 13}>{d.evaluacion.aciertos}</text><text x={x(i)} y={H - 12}>{fecha(d.fecha)}</text>
      <circle className="toque" cx={x(i)} cy={y(d.evaluacion.aciertos)} r="20" data-t={`${d.evaluacion.aciertos} de 8|${fecha(d.fecha)}`} /></g>)}</svg>;
}
