import { StrictMode, useCallback, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import '@fontsource-variable/urbanist/wght.css';
import './estilo.css';
import { api } from './api.ts';
import type { Yo } from './api.ts';
import { Espera } from './componentes/basicos.tsx';
import { Panel } from './paginas/docente/Panel.tsx';
import { Feria } from './paginas/Feria.tsx';
import { IngresoDocente, IngresoEstudiante, Inicio } from './paginas/Ingreso.tsx';

function App() {
  const ruta = useLocation().pathname, [yo, setYo] = useState<Yo | null | undefined>(undefined), [error, setError] = useState('');
  const revisar = useCallback(() => api.yo().then(setYo, (e: Error) => setError(e.message)), []);
  useEffect(() => { void revisar(); }, [revisar]);
  const doc = yo?.rol === 'docente' && ruta.startsWith('/docente');
  useEffect(() => { document.body.classList.toggle('doc', doc); scrollTo(0, 0); }, [doc, ruta]);
  if (yo === undefined) return <Espera error={error} />;
  // Se recarga la página para no dejar en memoria datos de la sesión anterior
  const salir = async () => { await api.salir().catch(() => undefined); window.location.assign('/'); };
  return <Routes>
    <Route path="/" element={<Inicio />} />
    <Route path="/entrar" element={<IngresoEstudiante alEntrar={revisar} />} />
    <Route path="/feria" element={yo?.rol === 'estudiante' ? <Feria apodo={yo.nombre} salir={salir} /> : <Navigate to="/entrar" replace />} />
    <Route path="/docente/entrar" element={yo?.rol === 'docente' ? <Navigate to="/docente" replace /> : <IngresoDocente alEntrar={revisar} />} />
    <Route path="/docente/*" element={yo?.rol === 'docente' ? <Panel nombre={yo.nombre} salir={salir} /> : <Navigate to="/docente/entrar" replace />} />
    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes>;
}

createRoot(document.getElementById('app')!).render(<StrictMode><BrowserRouter><App /></BrowserRouter></StrictMode>);
