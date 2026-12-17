import { useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api.ts';
import { Carta, Lucky, Volver } from '../componentes/basicos.tsx';

export function Inicio() {
  const ir = useNavigate();
  return <section className="centro portada"><Lucky className="gatote" /><Carta>
    <h1>La feria de Lucky</h1>
    <p>Recorre cuatro puestos y ayuda a Lucky a repartir la comida. Si te equivocas, él te explica y vuelves a intentarlo.</p>
    <div className="acc"><button className="btn" onClick={() => ir('/entrar')}>Jugar</button><button className="btn suave" onClick={() => ir('/docente/entrar')}>Soy docente</button></div>
  </Carta></section>;
}

function Formulario({ titulo, boton, enviar, children }: { titulo: string; boton: string; enviar: (d: FormData) => Promise<void>; children: ReactNode }) {
  const ir = useNavigate(), [error, setError] = useState(''), [ocupado, setOcupado] = useState(false);
  const alEnviar = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault(); setOcupado(true); setError('');
    try { await enviar(new FormData(e.currentTarget)); } catch (x) { setError((x as Error).message); setOcupado(false); }
  };
  return <><div className="cab"><Volver onClick={() => ir('/')} /></div><section className="centro ingreso"><Lucky className="gatito" /><Carta><form onSubmit={alEnviar}>
    <h1>{titulo}</h1>{children}
    {error && <p className="error" role="alert">{error}</p>}
    <button className="btn" disabled={ocupado}>{boton}</button>
  </form></Carta></section></>;
}

export function IngresoEstudiante({ alEntrar }: { alEntrar: () => Promise<void> }) {
  const ir = useNavigate();
  return <Formulario titulo="¡Hola!" boton="Entrar" enviar={async d => { await api.ingresarEstudiante(String(d.get('codigo')), String(d.get('apodo'))); await alEntrar(); ir('/feria'); }}>
    <label>Código de tu aula<input name="codigo" className="codigo" required maxLength={6} autoComplete="off" autoFocus autoCapitalize="characters" /></label>
    <label>Tu apodo<input name="apodo" required minLength={2} maxLength={20} autoComplete="off" /></label>
    <p className="nota">Usa un apodo, no tu nombre completo. Escribe siempre el mismo para guardar tu avance.</p>
  </Formulario>;
}

export function IngresoDocente({ alEntrar }: { alEntrar: () => Promise<void> }) {
  const ir = useNavigate();
  return <Formulario titulo="Ingreso docente" boton="Ingresar" enviar={async d => { await api.ingresarDocente(String(d.get('usuario')), String(d.get('clave'))); await alEntrar(); ir('/docente'); }}>
    <label>Usuario<input name="usuario" required autoComplete="username" autoFocus /></label>
    <label>Clave<input name="clave" type="password" required autoComplete="current-password" /></label>
  </Formulario>;
}
