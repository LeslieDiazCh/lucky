// Zona del estudiante: puerta, mapa, retos, apoyo, resultado y progreso.
import { useEffect, useRef, useState } from 'react';
import type { KeyboardEvent, MouseEvent } from 'react';
import { cerrar, HABILIDADES, retosDe } from '@feria/nucleo';
import type { Evaluacion, Habilidad, IdHabilidad, Reto } from '@feria/nucleo';
import { api } from '../api.ts';
import type { Logro, Partida, Respuesta } from '../api.ts';
import { Carta, Espera, Estrellas, fecha, Lucky, mostrarValor, Svg, Texto, useDatos, Volver } from '../componentes/basicos.tsx';
import * as D from '../dibujos.ts';

const hab = (id: IdHabilidad) => HABILIDADES.find(h => h.id === id) as Habilidad;
const hasta = (k: number) => new Set(Array.from({ length: k }, (_, i) => i));
/** Permite usar los dibujos interactivos con teclado. */
const conTeclado = (e: KeyboardEvent) => {
  const b = (e.target as Element).closest('g[role=button]');
  if (b && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); b.dispatchEvent(new window.MouseEvent('click', { bubbles: true })); }
};

type Pantalla = { t: 'puerta' } | { t: 'mapa' } | { t: 'reto' } | { t: 'apoyo'; h: IdHabilidad; e: Evaluacion | null } | { t: 'resultado'; e: Evaluacion } | { t: 'finPractica'; e: Evaluacion } | { t: 'progreso' };

export function Feria({ apodo, salir }: { apodo: string; salir: () => void }) {
  const [p, setP] = useState<Pantalla>({ t: 'puerta' }), [partida, setPartida] = useState<Partida | null>(null), [n, setN] = useState(0), [logros, setLogros] = useState<Logro[]>([]), [error, setError] = useState('');

  const empezar = async (tipo: 'diagnostico' | 'practica') => {
    setError('');
    try { const x = await api.empezar(tipo); setPartida(x); setN(x.posicion); setLogros(x.logros); setP({ t: tipo === 'diagnostico' && x.posicion % 2 === 0 && x.intento === 1 ? 'mapa' : 'reto' }); }
    catch (e) { setError((e as Error).message); }
  };
  const alCerrar = (r: Respuesta, logro: Logro) => {
    const sig = n + 1; setN(sig); setLogros([...logros, logro]);
    if (partida!.tipo === 'practica') return setP(r.terminada ? { t: 'finPractica', e: r.evaluacion! } : { t: 'reto' });
    if (r.apoyo) return setP({ t: 'apoyo', h: r.apoyo, e: r.evaluacion });
    if (r.terminada) return setP({ t: 'resultado', e: r.evaluacion! });
    setP({ t: sig % 2 ? 'reto' : 'mapa' });
  };
  const puerta = () => setP({ t: 'puerta' });
  const retos = partida ? retosDe(partida.tipo, partida.habilidad) : [];
  const cabecera = (titulo: string) => <div className="cab"><Volver onClick={puerta} etiqueta="Guardar y salir al inicio" /><h2>{titulo}</h2>
    <div className="puntos" role="img" aria-label={`Reto ${Math.min(n + 1, retos.length)} de ${retos.length}`}>{retos.map((r, i) => <b key={r.id} className={i < n ? ['visto', 'h', 'segundo'][logros[i] ?? 1] : i === n ? 'a' : ''} />)}</div></div>;

  switch (p.t) {
    case 'puerta': return <section className="centro portada"><Lucky className="gatote" /><Carta>
      <h1>¡Hola, {apodo}!</h1><p>Lucky abrió la feria. Tu avance se guarda solo.</p>{error && <p className="error" role="alert">{error}</p>}
      <div className="acc"><button className="btn" onClick={() => empezar('diagnostico')}>Ir a la feria</button><button className="btn suave" onClick={() => setP({ t: 'progreso' })}>Mi progreso</button><button className="btn suave" onClick={salir}>Salir</button></div>
    </Carta></section>;
    case 'mapa': return <>{cabecera('Mapa de la feria')}<div className="lienzo" onKeyDown={conTeclado} onClick={e => { if ((e.target as Element).closest('[data-ir]')) setP({ t: 'reto' }); }}><Svg className="lienzo" dibujo={D.mapa(HABILIDADES, n / 2)} /></div></>;
    case 'reto': {
      const r = retos[n]!, h = hab(r.habilidad);
      return <>{cabecera(partida!.tipo === 'practica' ? `Práctica: ${h.puesto}` : h.puesto)}<PantallaReto key={`${partida!.id}-${r.id}`} reto={r} partida={partida!} alCerrar={alCerrar} /></>;
    }
    case 'apoyo': return <>{cabecera('Una pausa con Lucky')}<section className="reto"><Svg className="vista" dibujo={DIBUJO_APOYO[p.h]} /><Carta className="lado">
      <h3>La idea clave</h3><p className="idea"><Texto>{hab(p.h).idea}</Texto></p>
      <div className="globo bien"><Lucky /><p>Observa el dibujo con calma. Cuando estés listo, seguimos.</p></div>
      <div className="acc"><button className="btn" autoFocus onClick={() => setP(p.e ? { t: 'resultado', e: p.e } : { t: 'mapa' })}>Seguir</button></div></Carta></section></>;
    case 'resultado': {
      const i = p.e.intervencion!, frase = ['Sigamos practicando', 'Vas avanzando', '¡Ya lo dominas!'];
      return <section className="centro"><Confeti /><Carta className="fin"><Lucky className="grande" /><div><h1>¡Recorriste toda la feria!</h1>
        <div className="sellos">{p.e.habilidades.map(h => <div className="sello" key={h.id}><Estrellas cuantas={h.aciertos} /><div><b>{hab(h.id).puesto}</b>{frase[h.aciertos]}</div></div>)}</div>
        <p>{i.habilidad ? <>Ahora te conviene practicar en <b>{hab(i.habilidad).puesto}</b>{i.tipo === 'acompañar' && ', con ayuda del dibujo'}.</> : 'Estás listo para retos nuevos.'}</p>{error && <p className="error">{error}</p>}
        <div className="acc"><button className="btn suave" onClick={puerta}>Terminar</button>{i.habilidad && <button className="btn" onClick={() => empezar('practica')}>Practicar</button>}</div></div></Carta></section>;
    }
    case 'finPractica': return <section className="centro"><Confeti /><Carta className="fin"><Lucky className="grande" /><div><h1>¡Práctica terminada!</h1>
      <p>{['Trabajaste los dos retos con Lucky. Puedes volver a practicar cuando quieras.', 'Resolviste un reto en el primer intento. El otro lo trabajaste con Lucky.', 'Resolviste los dos retos en el primer intento.'][p.e.aciertos]}</p>
      <div className="acc"><button className="btn suave" onClick={() => setP({ t: 'progreso' })}>Mi progreso</button><button className="btn" onClick={puerta}>Terminar</button></div></div></Carta></section>;
    case 'progreso': return <MiProgreso volver={puerta} practicar={() => empezar('practica')} />;
  }
}

const DIBUJO_APOYO: Record<IdHabilidad, string> = {
  representar: D.barra(6, hasta(5), true), comparar: D.pasteles(4, 8, true), ubicar: D.equivalentes(2, 8, true), calcular: D.suma(5, 1, 2, true)
};

function dibujar(r: Reto, sel: Set<number>, ayuda: boolean, activo: boolean): string {
  switch (r.dibujo) {
    case 'pizza': return D.pizza(r.n!, r.k!, ayuda);
    case 'barra': return D.barra(r.n!, sel, ayuda, activo);
    case 'jarras': return D.jarras(r.d!, r.a!, r.b!, ayuda);
    case 'pasteles': return D.pasteles(r.a!, r.b!, ayuda);
    case 'equivalentes': return D.equivalentes(r.d!, r.e!, ayuda);
    case 'recta': return D.recta(r.n!, [...sel][0], ayuda, activo);
    case 'galletas': return D.galletas(r.total!, sel, r.d!, ayuda, activo);
    case 'suma': return D.suma(r.d!, r.a!, r.b!, ayuda);
  }
}

interface Mensaje { gesto: D.Gesto; titulo?: string; texto: string }

function PantallaReto({ reto: r, partida, alCerrar }: { reto: Reto; partida: Partida; alCerrar: (x: Respuesta, logro: Logro) => void }) {
  const toca = r.tipo !== 'opciones', retoma = partida.explicacion && retosDe(partida.tipo, partida.habilidad)[partida.posicion]?.id === r.id;
  const [sel, setSel] = useState(new Set<number>()), [intento, setIntento] = useState<1 | 2>(retoma ? 2 : 1), [marcas, setMarcas] = useState<Record<string, 'si' | 'no'>>({});
  const [ayuda, setAyuda] = useState(partida.apoyoVisual || !!retoma), [final, setFinal] = useState<Respuesta | null>(null), [ocupado, setOcupado] = useState(false);
  // Lo que respondió mal: se queda a la vista hasta que decide intentarlo otra vez
  const [fallo, setFallo] = useState<string | null>(null);
  const [m, setM] = useState<Mensaje>(retoma ? { gesto: 'piensa', titulo: 'Sigamos donde quedaste', texto: partida.explicacion! }
    : { gesto: 'feliz', texto: ayuda ? 'Esta vez el dibujo te ayuda desde el inicio.' : toca ? 'Toca el dibujo y luego presiona Listo.' : 'Piensa y elige una respuesta.' });
  const inicio = useRef(performance.now()), vista = useRef<HTMLDivElement>(null), foco = useRef<string | null>(null);
  // Al redibujar se devuelve el foco a la pieza que el estudiante tocó
  useEffect(() => { if (foco.current) (vista.current?.querySelector(`[data-i="${foco.current}"]`) as SVGElement | null)?.focus(); }, [sel]);

  const responder = async (valor: string) => {
    if (ocupado || final) return;
    setOcupado(true);
    try {
      const x = await api.responder(partida.id, { reto: r.id, intento, valor, ms: Math.min(3600000, Math.round(performance.now() - inicio.current)) });
      setMarcas(y => ({ ...y, [valor]: x.correcto ? 'si' : 'no', ...(x.correcta ? { [x.correcta]: 'si' as const } : {}) })); setAyuda(true); foco.current = null;
      if (!x.cerrado) { setIntento(2); setFallo(valor); inicio.current = performance.now(); setM({ gesto: 'piensa', titulo: 'Todavía no es', texto: x.explicacion! }); }
      else {
        const c = +x.correcta!;
        if (r.tipo === 'recta') setSel(new Set([c])); else if (toca && (r.dibujo === 'galletas' || !x.correcto)) setSel(hasta(c));
        setM(x.correcto ? { gesto: 'feliz', titulo: intento === 1 ? '¡Muy bien!' : '¡Lo corregiste!', texto: toca ? 'Es la cantidad correcta.' : `La respuesta es ${x.correcta}.` }
          : { gesto: 'piensa', titulo: 'Así se resuelve', texto: cerrar(r) });
        setFallo(x.correcto ? null : valor); setFinal(x);
      }
    } catch (e) { setM({ gesto: 'piensa', titulo: 'Espera un momento', texto: (e as Error).message }); }
    setOcupado(false);
  };
  const tocar = (e: MouseEvent) => {
    const g = (e.target as Element).closest<SVGElement>('.toca');
    if (!g || final || ocupado || fallo) return;
    const i = +g.dataset.i!; foco.current = g.dataset.i!;
    setSel(s => { if (r.tipo === 'recta') return new Set([i]); const x = new Set(s); if (!x.delete(i)) x.add(i); return x; });
  };
  const otraVez = () => { setFallo(null); setSel(new Set()); };
  const color = final ? 'bien' : fallo && toca ? 'mal' : '';
  return <section className="reto">
    <div className={`vista ${color}`} ref={vista} onClick={tocar} onKeyDown={conTeclado}><Svg className="vista-in" dibujo={dibujar(r, sel, ayuda, toca && !final)} /></div>
    <Carta className="lado"><p className="intento">{intento === 1 || (toca && fallo && !final) ? 'Primer intento' : 'Segundo intento'}</p><h3><Texto>{r.pregunta}</Texto></h3>
      {r.opciones && <div className="ops">{r.opciones.map(o => <button key={o.valor} data-v={o.valor} className={`op ${marcas[o.valor] ?? ''}`} disabled={!!final || ocupado || marcas[o.valor] === 'no'} onClick={() => responder(o.valor)}><Texto>{o.valor}</Texto>{marcas[o.valor] && <span className="signo" role="img" aria-label={marcas[o.valor] === 'si' ? 'Correcta' : 'Incorrecta'}>{marcas[o.valor] === 'si' ? '✓' : '✕'}</span>}</button>)}</div>}
      {toca && (fallo || final) && <div className="cotejo">{fallo && <p className="no"><span>Tu respuesta</span><b><Texto>{mostrarValor(r, fallo)}</Texto></b><i aria-hidden="true">✕</i></p>}
        {final && <p className="si"><span>Correcta</span><b><Texto>{mostrarValor(r, final.correcta!)}</Texto></b><i aria-hidden="true">✓</i></p>}</div>}
      <div className={`globo ${final?.correcto ? 'bien' : ''}`} aria-live="polite"><Lucky gesto={m.gesto} /><p>{m.titulo && <b>{m.titulo}</b>}<Texto>{m.texto}</Texto></p></div>
      <div className="acc">{final ? <button className="btn" id="sigue" autoFocus onClick={() => alCerrar(final, final.correcto ? intento : 0)}>Seguir</button>
        : toca && fallo ? <button className="btn" id="otra" autoFocus onClick={otraVez}>Intentar otra vez</button>
        : toca && <button className="btn" id="listo" disabled={!sel.size || ocupado} onClick={() => responder(String(r.tipo === 'recta' ? [...sel][0] : sel.size))}>Listo</button>}</div></Carta>
    {final?.correcto && <Confeti poco />}
  </section>;
}

const COLORES = ['#FFC93C', '#FF7F6B', '#2FB9A0', '#A97BDB', '#7CC8F2'];
const Confeti = ({ poco = false }: { poco?: boolean }) => <div className="confeti" aria-hidden="true">{Array.from({ length: poco ? 14 : 36 }, (_, i) =>
  <i key={i} style={{ left: `${(i * 37) % 100}%`, background: COLORES[i % 5], animationDelay: `${(i % 9) * 70}ms`, rotate: `${i * 40}deg` }} />)}</div>;

function MiProgreso({ volver, practicar }: { volver: () => void; practicar: () => void }) {
  const { datos, error } = useDatos(api.progreso, []);
  if (!datos) return <Espera error={error} />;
  const visitas = datos.filter(x => x.tipo === 'diagnostico').reverse(), practicas = datos.length - visitas.length, u = visitas[0];
  return <><div className="cab"><Volver onClick={volver} /><h2>Mi progreso</h2></div><section className="progreso">
    {!u ? <Carta><p>Todavía no terminas una visita a la feria. ¡Lucky te espera!</p></Carta> : <>
      <Carta><h3>{visitas.length === 1 ? '1 visita' : `${visitas.length} visitas`} a la feria y {practicas === 1 ? '1 práctica' : `${practicas} prácticas`}</h3>
        {u.evaluacion.intervencion?.habilidad && <p>Te conviene practicar en <b>{hab(u.evaluacion.intervencion.habilidad).puesto}</b>. <button className="btn suave" onClick={practicar}>Practicar</button></p>}</Carta>
      <div className="visitas">{visitas.map(v => <div className="visita" key={v.id}><b>{fecha(v.fecha)}</b>{v.evaluacion.habilidades.map(h => <span key={h.id}>{hab(h.id).puesto}<Estrellas cuantas={h.aciertos} /></span>)}</div>)}</div></>}
  </section></>;
}
