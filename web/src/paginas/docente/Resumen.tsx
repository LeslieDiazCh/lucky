// Vista general del aula.
import { Link } from 'react-router-dom';
import { CORTES, FAMILIAS, HABILIDADES, NIVELES } from '@feria/nucleo';
import type { Familia, Nivel } from '@feria/nucleo';
import type { ResumenAula } from '../../api.ts';
import { fecha } from '../../componentes/basicos.tsx';
import { actividad, contar, decimal, enAlerta, Foto, Leyenda, nombreHabilidad, ORDEN, plural, porciento, porDia, porSemana, promedio, Tarjeta } from './comun.tsx';
import { Anillo, Apilada, Columnas, Linea } from './graficos.tsx';

const nivelDe = (a: number): Nivel => a >= CORTES.esperado ? 'esperado' : a >= CORTES.proceso ? 'proceso' : 'inicio';

export function Resumen({ datos: { aula, estudiantes }, abrir }: { datos: ResumenAula; abrir: (id: number) => void }) {
  const con = estudiantes.filter(e => e.evaluacion), ev = con.map(e => e.evaluacion!);
  if (!con.length) return <><h1>Resumen</h1><div className="vacio"><b>{estudiantes.length ? 'Ningún estudiante ha terminado el diagnóstico.' : 'Esta aula todavía no tiene estudiantes.'}</b><p>Ingresan con el código <strong>{aula.codigo}</strong> y un apodo.</p></div></>;

  const dobles = con.filter(e => e.sesiones.length > 1), cambio = promedio(dobles.map(e => e.sesiones.at(-1)!.aciertos - e.sesiones.at(-2)!.aciertos));
  const alertas = (e: typeof con[number]) => enAlerta(e.evaluacion).length;
  const apoyo = con.filter(alertas).sort((a, b) => alertas(b) - alertas(a) || a.evaluacion!.aciertos - b.evaluacion!.aciertos);
  const habilidades = HABILIDADES.map((h, k) => ({ h, c: contar(ev.map(e => e.habilidades[k]!.nivel!)), p: promedio(ev.map(e => e.habilidades[k]!.aciertos)) * 50 }));
  const debil = habilidades.reduce((a, b) => b.p < a.p ? b : a);
  const ideas = (Object.keys(FAMILIAS) as Familia[]).map(f => ({ f, n: ev.filter(e => e.repetidas.includes(f)).length })).filter(i => i.n).sort((a, b) => b.n - a.n);

  const semanas = porSemana(con), hechos = actividad(estudiantes);
  const recientes = hechos.slice(0, 6);
  return <><h1>Resumen</h1>
    <div className="cifras">
      <div className="azul"><span>Con diagnóstico</span><b>{con.length}<small> de {estudiantes.length}</small></b></div>
      <div className="agua"><span>Promedio</span><b>{decimal(promedio(ev.map(e => e.aciertos)))}<small> de 8</small>{dobles.length > 0 && Math.abs(cambio) >= .05 && <i className={cambio > 0 ? 'sube' : 'baja'} data-t="Frente a la sesión anterior">{cambio > 0 ? '▲' : '▼'} {decimal(Math.abs(cambio))}</i>}</b></div>
      <div className="rosa" data-t="Fallaron los dos retos de una habilidad"><span>Necesitan apoyo</span><b>{apoyo.length}</b></div>
      <div className="lila"><span>Por reforzar</span><b className="texto">{debil.p < 100 ? debil.h.nombre : 'Ninguna'}</b></div>
    </div>
    <div className="rejilla">
      <Tarjeta titulo="Niveles por semana" icono="habilidades" className="c8" extra={<Leyenda />}><Columnas titulo="Estudiantes por nivel en cada semana" datos={semanas.map(({ fecha: f, sesiones }) => {
        const c = contar(sesiones.map(s => s.nivel)); return { id: f, pie: fecha(f), t: `Semana del ${fecha(f)}|${ORDEN.map(n => `${NIVELES[n]}: ${c[n]}`).join(' · ')}`, partes: [...ORDEN].reverse().map(n => [n, c[n]]) };
      })} /></Tarjeta>
      <Tarjeta titulo="Nivel actual" icono="nivel" className="c4"><Anillo cuentas={contar(ev.map(e => e.nivel!))} /></Tarjeta>
      <Tarjeta titulo="Promedio" icono="evolucion" className="c3"><Linea titulo="Promedio de aciertos" marcas={['0', '4', '8']} puntos={semanas.map(s => { const p = promedio(s.sesiones.map(x => x.aciertos)); return { fecha: s.fecha, valor: p / 8 * 100, texto: decimal(p) }; })} /></Tarjeta>
      <Tarjeta titulo="Actividad" icono="actividad" className="c5" extra={<Leyenda de={[['uno', 'Diagnóstico'], ['dos', 'Práctica']]} />}><Columnas titulo="Sesiones terminadas por día" datos={porDia(hechos).map(d => ({ id: d.fecha.toDateString(), pie: String(d.fecha.getDate()), t: `${fecha(d.fecha.toISOString())}|Diagnóstico: ${d.diagnosticos} · Práctica: ${d.practicas}`, partes: [['uno', d.diagnosticos], ['dos', d.practicas]] }))} /></Tarjeta>
      <Tarjeta titulo="Aciertos" icono="aciertos" className="c4"><Columnas titulo="Estudiantes según sus aciertos" datos={Array.from({ length: 9 }, (_, a) => { const n = ev.filter(e => e.aciertos === a).length; return { id: String(a), pie: String(a), t: `${a} de 8|${plural(n, 'estudiante', 'estudiantes')}`, partes: [[nivelDe(a), n]] }; })} /></Tarjeta>
      <Tarjeta titulo="Habilidades" icono="resumen" className="c7">
        <div className="filas">{habilidades.map(({ h, c, p }) => <div key={h.id}><span>{h.nombre}</span><Apilada titulo={h.nombre} cuentas={c} /><b>{Math.round(p)} %</b></div>)}</div></Tarjeta>
      <Tarjeta titulo="Ideas equivocadas" icono="idea" className="c5">{!ideas.length ? <p>Ninguna por ahora.</p> :
        <ul className="ideas">{ideas.map(({ f, n }) => <li key={f} data-t={`${plural(n, 'estudiante', 'estudiantes')} (${porciento(n, con.length)})`}><span>{FAMILIAS[f]}</span><b>{n}</b><i><u style={{ width: `${n / ideas[0]!.n * 100}%` }} /></i></li>)}</ul>}</Tarjeta>
      <Tarjeta titulo="Últimas sesiones" icono="respuestas" className="c8"><div className="desliza"><table className="lista"><thead><tr><th>Estudiante</th><th>Sesión</th><th>Habilidad</th><th>Fecha</th><th className="a-la-derecha">Aciertos</th></tr></thead>
        <tbody>{recientes.map(({ e, fecha: f, diagnostico: d, practica: p }) => <tr key={e.id + f} onClick={() => abrir(e.id)}><td><span className="nombre"><Foto de={e.apodo} />{e.apodo}</span></td><td><span className={`tipo ${d ? 'uno' : 'dos'}`}>{d ? 'Diagnóstico' : 'Práctica'}</span></td>
          <td>{p ? nombreHabilidad(p.habilidad) : 'Todas'}</td><td className="junto">{fecha(f)}</td><td className="junto a-la-derecha"><b>{(d ?? p)!.aciertos}</b> de {d ? 8 : 2}</td></tr>)}</tbody></table></div></Tarjeta>
      <Tarjeta titulo="Atención prioritaria" icono="apoyo" className="c4" extra={apoyo.length > 0 && <Link to="/docente/estudiantes?nivel=apoyo">Ver todos</Link>}>{!apoyo.length ? <p>Ningún estudiante falló los dos retos de una habilidad.</p> :
        <div className="prioridad">{apoyo.slice(0, 6).map(e => <button key={e.id} data-t={enAlerta(e.evaluacion).map(h => h.nombre).join(', ')} onClick={() => abrir(e.id)}><Foto de={e.apodo} /><b>{e.apodo}</b><span className={`nivel ${e.evaluacion!.nivel}`}>{e.evaluacion!.aciertos} de 8</span></button>)}</div>}</Tarjeta>
    </div></>;
}
