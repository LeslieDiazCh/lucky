// Qué habilidades y qué retos le cuestan más al aula.
import { DIAGNOSTICO, ERRORES, HABILIDADES } from '@feria/nucleo';
import type { ResumenAula, RetoResumen } from '../../api.ts';
import { Texto } from '../../componentes/basicos.tsx';
import { Leyenda, nombreHabilidad, plural, porciento, porSemana, promedio, Tarjeta } from './comun.tsx';
import { Columnas, Linea } from './graficos.tsx';

export function Habilidades({ datos: { aula, estudiantes, retos } }: { datos: ResumenAula }) {
  const semanas = porSemana(estudiantes);
  if (!semanas.length) return <><h1>Habilidades</h1><p className="vacio">Aparecerán cuando los estudiantes terminen el diagnóstico. Ingresan con el código <strong>{aula.codigo}</strong>.</p></>;
  const practicas = HABILIDADES.map(h => { const l = estudiantes.flatMap(e => e.practicas.filter(p => p.habilidad === h.id)); return { h, n: l.length, p: promedio(l.map(x => x.aciertos)) * 50 }; }), mas = Math.max(1, ...practicas.map(p => p.n));
  return <><h1>Habilidades</h1>
    <div className="cuatro">{HABILIDADES.map((h, k) => <Tarjeta key={h.id} titulo={h.nombre}><Linea titulo={h.nombre} puntos={semanas.map(s => { const valor = promedio(s.sesiones.map(x => x.habilidades[k]!)) * 50; return { fecha: s.fecha, valor, texto: `${Math.round(valor)} %` }; })} /></Tarjeta>)}</div>
    <div className="rejilla">
      <Tarjeta titulo="Intentos por reto" icono="habilidades" className="c7" extra={<Leyenda de={[['uno', 'Al primero'], ['dos', 'Al segundo'], ['nada', 'No logrado']]} />}><Columnas titulo="Estudiantes que resolvieron cada reto" datos={retos.map((r, i) => {
        const no = r.respondieron - r.primero - r.segundo; return { id: r.reto, pie: String(i + 1), t: `Reto ${i + 1}: ${nombreHabilidad(DIAGNOSTICO[i]!.habilidad).toLowerCase()}|Al primero: ${r.primero} · Al segundo: ${r.segundo} · No logrado: ${no}`, partes: [['uno', r.primero], ['dos', r.segundo], ['nada', no]] };
      })} /></Tarjeta>
      <Tarjeta titulo="Prácticas" icono="actividad" className="c5"><div className="filas practicas">{practicas.map(({ h, n, p }) => <div key={h.id} data-t={`${Math.round(p)} % de aciertos|${plural(n, 'práctica', 'prácticas')}`}><span>{h.nombre}</span><i className="pista"><u style={{ width: `${n / mas * 100}%` }} /></i><b>{n}</b></div>)}</div></Tarjeta>
    </div>
    <Tarjeta titulo="Retos" icono="retos">
      <div className="desliza"><table><thead><tr><th>Reto</th><th>Habilidad</th><th className="medida">Aciertos</th><th>2.º intento</th><th>Error frecuente</th><th>Tiempo</th></tr></thead>
        <tbody>{retos.map((r, i) => <FilaReto key={r.reto} r={r} numero={i + 1} />)}</tbody></table></div></Tarjeta></>;
}

function FilaReto({ r, numero }: { r: RetoResumen; numero: number }) {
  const reto = DIAGNOSTICO.find(x => x.id === r.reto)!, e = r.errores[0], fallaron = r.respondieron - r.primero;
  return <tr><td className="larga pregunta"><span className="numero">{numero}</span><span><Texto>{reto.pregunta}</Texto></span></td><td>{nombreHabilidad(reto.habilidad)}</td>
    <td className="medida" data-t={`${r.primero} de ${r.respondieron} estudiantes`}><b>{porciento(r.primero, r.respondieron)}</b><i><u style={{ width: porciento(r.primero, r.respondieron).replace(' ', '') }} /></i></td>
    <td className="junto">{fallaron ? `${r.segundo} de ${fallaron}` : '–'}</td><td>{e ? <span data-t={plural(e.n, 'estudiante', 'estudiantes')}>{ERRORES[e.error]![1]}</span> : 'Ninguno'}</td>
    <td className="junto">{r.segundos === null ? '–' : `${r.segundos} s`}</td></tr>;
}
