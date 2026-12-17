// Prueba de carga: un aula completa juega el diagnóstico al mismo tiempo, sin pausas entre respuestas.
// Uso: npm run carga [-- cantidad_de_estudiantes]   (CARGA_BD=postgres://... para un servidor PostgreSQL vacío)
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { DIAGNOSTICO, PERFILES } from '../nucleo/src/index.ts';
import { DEMO, sembrar } from '../servidor/src/semilla.ts';
import { abrir } from '../servidor/src/bd.ts';

const N = Number(process.argv[2] ?? 30), PUERTO = 4178, URL_API = `http://127.0.0.1:${PUERTO}/api`, url = process.env.CARGA_BD ?? '';
if (url) { const bd = await abrir({ url }); await sembrar(bd); await bd.cerrar(); }
const temporal = mkdtempSync(join(tmpdir(), 'feria-'));
const servidor = spawn(process.execPath, [fileURLToPath(new URL('../servidor/src/index.ts', import.meta.url))], { env: { ...process.env, PUERTO: String(PUERTO), CARPETA_DATOS: join(temporal, 'bd'), DATABASE_URL: url } });
servidor.stderr.on('data', d => process.stderr.write(d));
const motor = await new Promise((ok, mal) => { servidor.stdout.on('data', d => String(d).includes('http') && ok(String(d).split('Base de datos: ')[1].trim())); servidor.on('exit', c => mal(new Error(`El servidor terminó (${c})`))); });

const tiempos = [];
async function jugar(k) {
  let galleta = '';
  const pedir = async (ruta, cuerpo) => {
    const t = performance.now(), r = await fetch(URL_API + ruta, { method: 'POST', headers: { 'Content-Type': 'application/json', Cookie: galleta }, body: JSON.stringify(cuerpo) }), x = await r.json();
    tiempos.push(performance.now() - t); assert.ok(r.ok, `${ruta}: ${r.status} ${x.mensaje}`);
    galleta = r.headers.get('set-cookie')?.split(';')[0] ?? galleta; return x;
  };
  const p = PERFILES[k % PERFILES.length];
  await pedir('/estudiantes/ingreso', { codigo: DEMO.vacia, apodo: `carga ${k}` });
  const { id } = await pedir('/partidas', { tipo: 'diagnostico' }); let u;
  for (const [i, r] of DIAGNOSTICO.entries()) {
    u = await pedir(`/partidas/${id}/respuestas`, { reto: r.id, intento: 1, valor: String(p.respuestas[i]), ms: 1000 });
    if (!u.correcto) u = await pedir(`/partidas/${id}/respuestas`, { reto: r.id, intento: 2, valor: String(r.correcta), ms: 1000 });
  }
  assert.equal(u.evaluacion.nivel, p.espera.nivel); assert.equal(u.evaluacion.intervencion.habilidad, p.espera.foco);
}
try {
  const t = performance.now();
  await Promise.all(Array.from({ length: N }, (_, k) => jugar(k)));
  const s = tiempos.sort((a, b) => a - b), q = x => Math.round(s[Math.min(s.length - 1, Math.floor(s.length * x))]);
  console.log(`Motor: ${motor}. ${N} estudiantes simultáneos, ${s.length} solicitudes en ${((performance.now() - t) / 1000).toFixed(1)} s, 0 errores.`);
  console.log(`Tiempo de respuesta: mediana ${q(.5)} ms, percentil 95 ${q(.95)} ms, máximo ${q(1)} ms.`);
} finally { servidor.removeAllListeners('exit'); servidor.kill(); await new Promise(r => setTimeout(r, 800)); try { rmSync(temporal, { recursive: true, force: true }); } catch { /* Windows puede tardar en soltar los archivos */ } }
