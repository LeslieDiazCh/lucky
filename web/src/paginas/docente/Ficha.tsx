// Ventana con el detalle y el seguimiento de un estudiante.
import { useState } from 'react';
import { CORTES, DIAGNOSTICO, ERRORES, FAMILIAS, HABILIDADES, PRACTICA } from '@feria/nucleo';
import type { Evaluacion } from '@feria/nucleo';
import { api } from '../../api.ts';
import type { Sesion } from '../../api.ts';
import { fecha, mostrarValor, Texto, useDatos } from '../../componentes/basicos.tsx';
import { ConEtiqueta, Foto, Icono, Nivelito, nombreHabilidad, Puntos, sugerencia, Ventana } from './comun.tsx';
import type { NombreIcono } from './comun.tsx';
import { Historial } from './graficos.tsx';

const PARTES: [string, NombreIcono][] = [['Resultado', 'resumen'], ['Evolución', 'evolucion'], ['Respuestas', 'respuestas']];

export function Ficha({ id, aula, cerrar }: { id: number; aula: string; cerrar: () => void }) {
  const { datos, error } = useDatos(() => api.estudiante(id), [id]), [elegida, setElegida] = useState<number | null>(null), [parte, setParte] = useState(0);
  if (!datos) return <Ventana titulo="Detalle del estudiante" cerrar={cerrar} className="ficha"><p className={error ? 'fallo' : 'vacio'}>{error || 'Cargando…'}</p></Ventana>;
  const { estudiante: e, partidas } = datos, diag = partidas.filter(p => p.tipo === 'diagnostico'), s = partidas.find(p => p.id === elegida) ?? diag.at(-1);
  const contenido = s && [<Resultado s={s} />, <Evolucion diag={diag} />, <Respuestas s={s} />];
  return <Ventana titulo={`Detalle de ${e.apodo}`} cerrar={cerrar} className="ficha">
    <div className="perfil"><Foto de={e.apodo} grande /><h2>{e.apodo}</h2><p>{aula}</p>
      {s && <>{s.tipo === 'diagnostico' && <Nivelito nivel={s.evaluacion.nivel} />}<div className="nota-grande"><b>{s.evaluacion.aciertos}</b> de {s.tipo === 'diagnostico' ? 8 : 2}<span>aciertos</span></div>
        <label>Sesión<select aria-label="Elegir sesión" value={s.id} onChange={x => setElegida(+x.target.value)}>{[...partidas].reverse().map(p => <option key={p.id} value={p.id}>{fecha(p.fecha)}: {p.tipo === 'practica' ? 'práctica' : 'diagnóstico'}</option>)}</select></label>
        <div className="partes" role="tablist" aria-label="Secciones del detalle">{PARTES.map(([t, i], k) => <button key={t} role="tab" aria-selected={k === parte} onClick={() => setParte(k)}><Icono de={i} />{t}</button>)}</div>
        <button className="boton" onClick={() => print()}><Icono de="imprimir" />Imprimir</button></>}</div>
    <ConEtiqueta className="cuerpo">{contenido ? contenido.map((x, k) => <section key={k} role="tabpanel" className={k === parte ? 'activa' : ''}><h3>{PARTES[k]![0]}</h3>{x}</section>) : <p className="vacio">Todavía no termina ninguna sesión.</p>}</ConEtiqueta>
  </Ventana>;
}

const Resultado = ({ s }: { s: Sesion }) => s.tipo === 'diagnostico' ? <Diagnostico e={s.evaluacion} />
  : <div className="dato"><h4>Práctica</h4><strong>{nombreHabilidad(s.habilidad!)}</strong><p>{s.evaluacion.aciertos} de 2 aciertos</p></div>;

function Diagnostico({ e }: { e: Evaluacion }) {
  const i = e.intervencion!, h = e.habilidades.find(x => x.id === i.habilidad);
  return <><div className="par">
    <div className="dato"><h4>Idea equivocada</h4><strong>{e.repetidas.length ? e.repetidas.map(f => <div key={f}>{FAMILIAS[f]}</div>) : 'Ninguna se repite'}</strong></div>
    <div className="dato destaca" data-t={h ? `Su habilidad más baja: ${h.aciertos} de 2` : 'Acertó todas las habilidades'}><h4>Sugerencia</h4><strong>{sugerencia(i)}</strong></div></div>
    <h4>Habilidades</h4><div className="habilidades">{e.habilidades.map(x => <div key={x.id}><b>{x.nombre}</b>
      <span className={`tramos ${x.nivel}`} aria-hidden="true">{[0, 1].map(q => <i key={q} className={q < x.aciertos ? 'x' : ''} />)}</span><span className="junto">{x.aciertos} de 2</span><Nivelito nivel={x.nivel} /></div>)}</div>
    <details><summary>Cómo se calcula</summary><ul><li>Cuenta el primer intento de cada reto.</li><li>Esperado: desde {CORTES.esperado} de 8. En proceso: desde {CORTES.proceso}.</li><li>No reemplaza la calificación oficial.</li></ul></details></>;
}

function Evolucion({ diag }: { diag: Sesion[] }) {
  const u = diag.slice(-10);
  return <><Historial diag={diag} /><h4>Aciertos por habilidad</h4>
    <div className="desliza"><table><thead><tr><th>Habilidad</th>{u.map(d => <th key={d.id} className="al-centro">{fecha(d.fecha)}</th>)}</tr></thead>
      <tbody>{HABILIDADES.map((h, k) => <tr key={h.id}><td>{h.nombre}</td>{u.map(d => { const a = d.evaluacion.habilidades[k]!.aciertos; return <td key={d.id} className="al-centro"><Puntos n={a} t={`${h.nombre}, ${fecha(d.fecha)}: ${a} de 2`} /></td>; })}</tr>)}</tbody></table></div></>;
}

function Respuestas({ s }: { s: Sesion }) {
  const retos = s.tipo === 'diagnostico' ? DIAGNOSTICO : PRACTICA.filter(r => r.habilidad === s.habilidad);
  return <div className="desliza"><table><thead><tr><th>Reto</th><th>Correcta</th><th>Primer intento</th><th>Error detectado</th><th>Segundo intento</th><th>Tiempo</th></tr></thead>
    <tbody>{retos.map((r, k) => {
      const a = s.respuestas.find(x => x.reto === r.id && x.intento === 1), b = s.respuestas.find(x => x.reto === r.id && x.intento === 2);
      return a && <tr key={r.id}><td className="larga pregunta"><span className="numero">{k + 1}</span><span><Texto>{r.pregunta}</Texto></span></td><td><Texto>{mostrarValor(r, r.correcta)}</Texto></td><td><Texto>{mostrarValor(r, a.valor)}</Texto></td>
        <td>{a.error ? ERRORES[a.error]![1] : 'Ninguno'}</td><td>{!a.error ? '–' : !b ? 'Sin registro' : b.error ? 'No logrado' : 'Logrado'}</td><td className="junto">{a.ms === null ? '–' : `${Math.max(1, Math.round(a.ms / 1000))} s`}</td></tr>;
    })}</tbody></table></div>;
}
