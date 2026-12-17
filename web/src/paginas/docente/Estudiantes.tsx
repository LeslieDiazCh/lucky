// Lista de estudiantes con búsqueda, filtro y orden.
import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { HABILIDADES, NIVELES } from '@feria/nucleo';
import type { Fila, ResumenAula } from '../../api.ts';
import { fecha } from '../../componentes/basicos.tsx';
import { enAlerta, Foto, Icono, Nivelito, nombreHabilidad, ORDEN, plural, Puntos, sugerencia } from './comun.tsx';
import { Chispa } from './graficos.tsx';

const POR_HOJA = 8;
const CORTO: Record<string, string> = { ubicar: 'Equiv. y recta' };
const avance = (e: Fila) => e.sesiones.length > 1 ? e.sesiones.at(-1)!.aciertos - e.sesiones[0]!.aciertos : -99;
const ORDENES: Record<string, [string, (a: Fila, b: Fila) => number]> = {
  nombre: ['Por apodo', () => 0],
  menor: ['Menos aciertos primero', (a, b) => (a.evaluacion?.aciertos ?? 9) - (b.evaluacion?.aciertos ?? 9)],
  mayor: ['Más aciertos primero', (a, b) => (b.evaluacion?.aciertos ?? -1) - (a.evaluacion?.aciertos ?? -1)],
  avance: ['Mayor avance primero', (a, b) => avance(b) - avance(a)]
};

export function Estudiantes({ datos: { aula, estudiantes }, abrir }: { datos: ResumenAula; abrir: (id: number) => void }) {
  const [q] = useSearchParams(), [texto, setTexto] = useState(''), [filtro, setFiltro] = useState(q.get('nivel') ?? 'todos'), [orden, setOrden] = useState('nombre'), [hoja, setHoja] = useState(0);
  const pasa = (e: Fila) => filtro === 'todos' || (filtro === 'apoyo' ? enAlerta(e.evaluacion).length > 0 : filtro === 'sin' ? !e.evaluacion : e.evaluacion?.nivel === filtro);
  const filas = estudiantes.filter(e => pasa(e) && e.apodo.toLowerCase().includes(texto.trim().toLowerCase())).sort(ORDENES[orden]![1]);
  const hojas = Math.max(1, Math.ceil(filas.length / POR_HOJA)), actual = Math.min(hoja, hojas - 1), vista = filas.slice(actual * POR_HOJA, (actual + 1) * POR_HOJA);
  return <><h1>Estudiantes</h1>
    <section className="tarjeta"><div className="filtros"><label className="busca"><Icono de="buscar" /><input type="search" placeholder="Buscar" aria-label="Buscar apodo" value={texto} onChange={e => { setTexto(e.target.value); setHoja(0); }} /></label>
      <select aria-label="Filtrar" value={filtro} onChange={e => { setFiltro(e.target.value); setHoja(0); }}><option value="todos">Todos los niveles</option>{ORDEN.map(n => <option key={n} value={n}>{NIVELES[n]}</option>)}<option value="apoyo">Necesitan apoyo</option><option value="sin">Sin diagnóstico</option></select>
      <select aria-label="Ordenar" value={orden} onChange={e => { setOrden(e.target.value); setHoja(0); }}>{Object.entries(ORDENES).map(([k, [t]]) => <option key={k} value={k}>{t}</option>)}</select>
      <span className="cuenta">{plural(filas.length, 'estudiante', 'estudiantes')}</span><a className="boton" aria-label="Descargar datos" title="Descargar datos" href={`/api/aulas/${aula.id}/respuestas.csv`}><Icono de="descargar" />Descargar</a></div>
      {!filas.length ? <p className="vacio">{estudiantes.length ? 'Ningún estudiante coincide con la búsqueda.' : <>Aún no hay estudiantes. Ingresan con el código <strong>{aula.codigo}</strong>.</>}</p> :
        <div className="desliza"><table className="lista todos"><thead><tr><th>Estudiante</th><th>Nivel</th><th>Aciertos</th>{HABILIDADES.map(h => <th key={h.id} className="al-centro">{CORTO[h.id] ?? h.nombre}</th>)}<th>Evolución</th><th>Reforzar</th><th>Última sesión</th></tr></thead>
          <tbody>{vista.map(e => <tr key={e.id} onClick={() => abrir(e.id)}>
            <td><button className="nombre" aria-label={`Ver detalle de ${e.apodo}`} onClick={x => { x.stopPropagation(); abrir(e.id); }}><Foto de={e.apodo} />{e.apodo}</button></td><td><Nivelito nivel={e.evaluacion?.nivel} /></td>
            {!e.evaluacion ? <td colSpan={8} className="suave">Falta terminar el diagnóstico</td> : <><td className="junto"><b>{e.evaluacion.aciertos}</b> de 8</td>
              {e.evaluacion.habilidades.map(h => <td key={h.id} className="al-centro"><Puntos n={h.aciertos} t={`${h.nombre}: ${h.aciertos} de 2`} /></td>)}
              <td><Chispa valores={e.sesiones.map(s => s.aciertos)} /></td><td className="sugerida" data-t={sugerencia(e.evaluacion.intervencion!)}>{e.evaluacion.intervencion!.habilidad ? <>{CORTO[e.evaluacion.intervencion!.habilidad] ?? nombreHabilidad(e.evaluacion.intervencion!.habilidad)}<small>{sugerencia(e.evaluacion.intervencion!).split(':')[0]}</small></> : <>Avanzar<small>Siguiente contenido</small></>}</td><td className="junto">{fecha(e.sesiones.at(-1)!.fecha)}</td></>}</tr>)}</tbody></table></div>}
      {hojas > 1 && <nav className="hojas" aria-label="Páginas"><span>{actual * POR_HOJA + 1}–{actual * POR_HOJA + vista.length} de {filas.length}</span><button disabled={!actual} onClick={() => setHoja(actual - 1)} aria-label="Anterior">‹</button>{Array.from({ length: hojas }, (_, i) => <button key={i} aria-current={i === actual ? 'page' : undefined} onClick={() => setHoja(i)}>{i + 1}</button>)}<button disabled={actual === hojas - 1} onClick={() => setHoja(actual + 1)} aria-label="Siguiente">›</button></nav>}
    </section></>;
}
