// Estructura del panel docente: menú, encabezado, vista elegida y ventanas flotantes.
import { useState } from 'react';
import type { FormEvent } from 'react';
import { Navigate, NavLink, Route, Routes, useSearchParams } from 'react-router-dom';
import { api } from '../../api.ts';
import type { ResumenAula } from '../../api.ts';
import { Lucky, useDatos } from '../../componentes/basicos.tsx';
import { ConEtiqueta, Foto, Icono, Ventana } from './comun.tsx';
import type { NombreIcono } from './comun.tsx';
import { Estudiantes } from './Estudiantes.tsx';
import { Ficha } from './Ficha.tsx';
import { Habilidades } from './Habilidades.tsx';
import { Resumen } from './Resumen.tsx';
import './panel.css';

const MENU: [string, NombreIcono, string][] = [['/docente', 'resumen', 'Resumen'], ['/docente/estudiantes', 'estudiantes', 'Estudiantes'], ['/docente/habilidades', 'habilidades', 'Habilidades']];

export function Panel({ nombre, salir }: { nombre: string; salir: () => void }) {
  const aulas = useDatos(api.aulas, []), [elegida, setElegida] = useState(() => Number(sessionStorage.getItem('aula')) || 0);
  const [creando, setCreando] = useState(false), [q, setQ] = useSearchParams(), ficha = Number(q.get('ficha'));
  const actual = aulas.datos?.find(a => a.id === elegida) ?? aulas.datos?.[0];
  const resumen = useDatos<ResumenAula | null>(() => actual ? api.aula(actual.id) : Promise.resolve(null), [actual?.id]);
  const elegir = (id: number) => { sessionStorage.setItem('aula', String(id)); setElegida(id); };
  const abrir = (id: number) => setQ(x => { x.set('ficha', String(id)); return x; }), cerrar = () => setQ(x => { x.delete('ficha'); return x; });
  const error = aulas.error || resumen.error, datos = resumen.datos;
  return <div className="panel">
    <aside><div className="marca"><Lucky className="cara" /><div><b>La feria de Lucky</b><span>Panel docente</span></div></div>
      <nav aria-label="Secciones">{MENU.map(([ruta, i, t]) => <NavLink key={t} to={ruta} end><Icono de={i} /><span>{t}</span></NavLink>)}</nav>
      {actual && <div className="codigo-aula"><span>Código del aula</span><b className="codigo">{actual.codigo}</b></div>}
      <button onClick={() => setCreando(true)}><Icono de="mas" /><span>Nueva aula</span></button><button onClick={salir}><Icono de="salir" /><span>Salir</span></button></aside>
    <ConEtiqueta className="contenido">
      <div className="barra-superior"><label>Aula<select aria-label="Elegir aula" value={actual?.id} onChange={e => elegir(+e.target.value)}>{aulas.datos?.map(a => <option key={a.id} value={a.id}>{a.nombre}</option>)}</select></label>
        <button className="boton" onClick={() => void resumen.recargar()}><Icono de="actualizar" />Actualizar</button><div className="persona"><Foto de="owl" />{nombre}</div></div>
      {error ? <p className="fallo" role="alert">{error}</p> : aulas.datos?.length === 0 ? <p className="vacio">Crea tu primera aula para obtener un código.</p> : !datos ? <p className="vacio" role="status">Cargando…</p> :
        <Routes><Route index element={<Resumen datos={datos} abrir={abrir} />} /><Route path="estudiantes" element={<Estudiantes datos={datos} abrir={abrir} />} />
          <Route path="habilidades" element={<Habilidades datos={datos} />} /><Route path="*" element={<Navigate to="/docente" replace />} /></Routes>}
    </ConEtiqueta>
    {ficha > 0 && <Ficha key={ficha} id={ficha} aula={actual?.nombre ?? ''} cerrar={cerrar} />}
    {creando && <NuevaAula cerrar={() => setCreando(false)} lista={async id => { await aulas.recargar(); elegir(id); setCreando(false); }} />}
  </div>;
}

function NuevaAula({ lista, cerrar }: { lista: (id: number) => Promise<void>; cerrar: () => void }) {
  const [error, setError] = useState('');
  const enviar = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault(); const d = new FormData(e.currentTarget);
    try { await lista((await api.crearAula(String(d.get('nombre')), +d.get('grado')!)).id); } catch (x) { setError((x as Error).message); }
  };
  return <Ventana titulo="Nueva aula" cerrar={cerrar} className="chica"><form onSubmit={enviar}><h2>Nueva aula</h2>
    <label>Nombre<input name="nombre" required maxLength={40} placeholder="4.º C" autoFocus /></label>
    <label>Grado<select name="grado"><option value="4">4.º grado</option><option value="5">5.º grado</option></select></label>
    {error && <p className="fallo" role="alert">{error}</p>}<button className="boton principal">Crear aula</button></form></Ventana>;
}
