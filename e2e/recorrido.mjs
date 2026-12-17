// Prueba de extremo a extremo: Chrome + web + API + base de datos.
// Cuatro estudiantes simulados juegan la feria y luego el docente revisa sus resultados.
// Uso: npm run build && npm run e2e [-- carpeta_para_capturas]
import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { clasificar, DIAGNOSTICO, evaluar, FAMILIAS, HABILIDADES, NIVELES, PERFILES, PRACTICA, responder as simular } from '../nucleo/src/index.ts';
import { DEMO } from '../servidor/src/semilla.ts';

const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe', PUERTO = 4177, URL_BASE = `http://localhost:${PUERTO}`;
const salida = process.argv[2]; if (salida) mkdirSync(salida, { recursive: true });
const temporal = mkdtempSync(join(tmpdir(), 'feria-')), pausa = ms => new Promise(r => setTimeout(r, ms));

const servidor = spawn(process.execPath, [fileURLToPath(new URL('../servidor/src/index.ts', import.meta.url))], { env: { ...process.env, PUERTO: String(PUERTO), CARPETA_DATOS: join(temporal, 'bd'), DATABASE_URL: '' } });
servidor.stderr.on('data', d => process.stderr.write(d));
await new Promise((ok, mal) => { servidor.stdout.on('data', d => String(d).includes('http') && ok()); servidor.on('exit', c => mal(new Error(`El servidor terminó (${c})`))); });
const chrome = spawn(CHROME, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${join(temporal, 'chrome')}`, '--no-first-run', 'about:blank']);
const base = await new Promise((ok, mal) => { let t = ''; chrome.on('error', mal); chrome.stderr.on('data', d => { t += d; const m = t.match(/ws:\/\/([^/]+)\//); if (m) ok(m[1]); }); });
const hoja = (await (await fetch(`http://${base}/json`)).json()).find(x => x.type === 'page');
const ws = new WebSocket(hoja.webSocketDebuggerUrl); await new Promise(r => { ws.onopen = r; });

let id = 0; const espera = new Map(), fallas = [], externas = [];
ws.onmessage = m => {
  const d = JSON.parse(m.data);
  if (d.id) { espera.get(d.id)(d); espera.delete(d.id); }
  if (d.method === 'Runtime.exceptionThrown') fallas.push(d.params.exceptionDetails.exception?.description);
  if (d.method === 'Runtime.consoleAPICalled' && d.params.type === 'error') fallas.push(d.params.args.map(a => a.value).join(' '));
  if (d.method === 'Network.requestWillBeSent' && !d.params.request.url.startsWith(URL_BASE) && !/^(data|blob|about)/.test(d.params.request.url)) externas.push(d.params.request.url);
};
const cdp = (method, params = {}) => new Promise(r => { espera.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
const js = async e => { const { result: r } = await cdp('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception.description); return r.result.value; };
const hay = async (c, que) => { for (let i = 0; i < 160; i++) { if (await js(`!!(${c})`)) return; await pausa(25); } throw new Error(`No apareció: ${que ?? c}\n${await js('document.body.innerText')}`); };
const foto = async n => { if (salida) { await pausa(250); writeFileSync(join(salida, n + '.png'), Buffer.from((await cdp('Page.captureScreenshot')).result.data, 'base64')); } };
const clic = async s => { const q = `document.querySelector(${JSON.stringify(s)})`; await hay(`${q} && !${q}.disabled`, s); await js(`${q}.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true}))`); };
const boton = async t => { const q = `[...document.querySelectorAll('button')].find(b=>b.textContent.trim()===${JSON.stringify(t)}&&!b.disabled)`; await hay(q, `botón ${t}`); await js(`${q}.click()`); };
const escribir = async (nombre, v) => { await hay(`document.querySelector('[name=${nombre}]')`); await js(`document.querySelector('[name=${nombre}]').focus()`); await cdp('Input.insertText', { text: v }); };
const ir = async r => { await cdp('Page.navigate', { url: URL_BASE + r }); await pausa(200); };
const cabe = async n => assert.equal(await js('document.documentElement.scrollWidth<=innerWidth && document.documentElement.scrollHeight<=innerHeight+1'), true, `No cabe en pantalla: ${n}`);
const pregunta = r => `document.querySelector('.reto h3')?.textContent.includes(${JSON.stringify(r.pregunta.split(/\d+\/\d+/)[0].trim().slice(0, 18))})`;

async function contestar(r, v) {
  if (r.opciones) return clic(`.op[data-v="${v}"]`);
  if (r.tipo === 'recta') await clic(`.toca[data-i="${v}"]`);
  else for (let i = 0; i < +v; i++) { await clic(`.toca[data-i="${i}"][aria-pressed="false"]`); await hay(`document.querySelector('.toca[data-i="${i}"][aria-pressed="true"]')`); }
  await clic('#listo');
}

try {
  for (const d of ['Page', 'Runtime', 'Network']) await cdp(d + '.enable');
  for (const [equipo, width, height] of [['laptop', 1366, 700], ['tablet', 1024, 768]]) {
    await cdp('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
    for (const p of PERFILES) {
      const f = async n => { await cabe(`${equipo} ${p.id} ${n}`); if (p.id === 'A') await foto(`${equipo}_${n}`); };
      await ir('/'); await hay(`document.querySelector('h1')`); await f('00-inicio'); await boton('Jugar');
      await escribir('codigo', DEMO.vacia); await escribir('apodo', `${equipo} ${p.id}`); await f('01-ingreso'); await boton('Entrar');
      await boton('Ir a la feria');
      let apoyos = 0;
      for (const [i, r] of DIAGNOSTICO.entries()) {
        if (i % 2 === 0) { await hay(`document.querySelector('[data-ir]')`); await f(`${i + 1}0-mapa`); await clic('[data-ir]'); }
        // A mitad del recorrido se recarga la página: la partida debe continuar donde quedó
        if (i === 5) { await ir('/feria'); await boton('Ir a la feria'); }
        await hay(pregunta(r), r.pregunta); await f(`${i + 1}1-reto`);
        await contestar(r, p.respuestas[i]);
        if (clasificar(r, p.respuestas[i])) { await hay(`document.querySelector('.globo b')?.textContent==='Todavía no es'`); await f(`${i + 1}2-explica`);
          if (!r.opciones) await clic('#otra');
          // El perfil A también falla el segundo intento: el juego muestra la respuesta y continúa
          const otra = p.id !== 'A' ? r.correcta : r.opciones ? r.opciones.map(o => o.valor).find(v => v !== r.correcta && v !== String(p.respuestas[i])) : String(+r.correcta === 1 ? 2 : 1);
          await contestar(r, otra); if (p.id === 'A') await hay(`document.querySelector('.globo b')?.textContent.startsWith('Así se resuelve')`); }
        await hay(`document.querySelector('#sigue')`); await f(`${i + 1}3-fin`); await clic('#sigue');
        if (i % 2) { await hay(`document.querySelector('.idea,[data-ir],.sellos')`); if (await js(`!!document.querySelector('.idea')`)) { apoyos++; await f(`${i + 1}4-apoyo`); await boton('Seguir'); } }
      }
      await hay(`document.querySelector('.sellos')`); await f('90-resultado');
      const e = evaluar(simular(p));
      assert.equal(apoyos, e.habilidades.filter(h => h.alerta).length);
      if (p.espera.foco) {
        await boton('Practicar');
        for (const r of PRACTICA.filter(x => x.habilidad === p.espera.foco)) { await hay(pregunta(r)); await f(`91-practica-${r.id}`); await contestar(r, r.correcta); await clic('#sigue'); }
        await hay(`document.querySelector('h1')?.textContent.includes('Práctica terminada')`); await boton('Mi progreso');
        await hay(`document.querySelector('.visita')`); await f('92-progreso'); await clic('.red');
      } else await boton('Terminar');
      await boton('Salir'); await hay(`document.querySelector('h1')?.textContent==='La feria de Lucky'`);
      console.log(`✔ ${equipo} ${width}x${height} · perfil ${p.id} (simulado): ${e.aciertos} de 8, ${NIVELES[e.nivel]}, apoyos inmediatos: ${apoyos}`);
    }
    await boton('Soy docente'); await escribir('usuario', DEMO.usuario); await escribir('clave', DEMO.clave); await boton('Ingresar');
    const ancho = async n => assert.equal(await js('document.documentElement.scrollWidth<=innerWidth'), true, `${equipo}: ${n} no cabe a lo ancho`);
    const seccion = async (t, espera) => { await js(`[...document.querySelectorAll('nav a')].find(a=>a.textContent===${JSON.stringify(t)}).click()`); await hay(`document.querySelector(${JSON.stringify(espera)})`); await ancho(t); };
    const aula = async n => { await js(`(()=>{const s=document.querySelector('[aria-label="Elegir aula"]');Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,'value').set.call(s,s.options[${n}].value);s.dispatchEvent(new Event('change',{bubbles:true}))})()`); await pausa(150); };
    // Aula de demostración: las tres vistas y la ventana de detalle
    await hay(`document.querySelector('.columnas')`); await ancho('Resumen'); await foto(`${equipo}_95-panel`);
    if (salida) { for (const [k, y] of [['b', 560], ['c', 9999]]) { await js(`scrollTo(0,${y})`); await foto(`${equipo}_95${k}-panel`); } await js('scrollTo(0,0)'); }
    await seccion('Habilidades', '.linea'); await foto(`${equipo}_94-habilidades`); if (salida) { await js('scrollTo(0,560)'); await foto(`${equipo}_94b-habilidades`); await js('scrollTo(0,0)'); }
    await seccion('Estudiantes', '.filtros'); await foto(`${equipo}_93-estudiantes`);
    assert.ok(await js(`document.querySelector('.hojas').offsetHeight < 60`), `${equipo}: los números de página deben ir en una sola fila`);
    if (salida) { await js('scrollTo(0,9999)'); await foto(`${equipo}_93b-estudiantes`); await js('scrollTo(0,0)'); }
    await js(`document.querySelector('[aria-label="Buscar apodo"]').focus()`); await cdp('Input.insertText', { text: 'Panda' }); await clic('button[aria-label="Ver detalle de Panda"]'); await hay(`document.querySelector('.historial')`); await foto(`${equipo}_97-detalle`);
    for (const [k, t] of [[1, 'evolucion'], [2, 'respuestas']]) { await clic(`.partes button:nth-child(${k + 1})`); await foto(`${equipo}_98-${t}`); }
    if (salida) writeFileSync(join(salida, `${equipo}_99-impresion.pdf`), Buffer.from((await cdp('Page.printToPDF', { printBackground: true, paperWidth: 8.27, paperHeight: 11.69 })).result.data, 'base64'));
    assert.ok(await js(`location.pathname==='/docente/estudiantes' && !!document.querySelector('.lista')`)); // el panel sigue detrás
    await clic('[aria-label="Cerrar"]'); await hay(`!document.querySelector('dialog')`);
    // Aula de la prueba: mismo diagnóstico que en el núcleo
    await aula(1); await hay(`document.querySelector('.codigo')?.textContent===${JSON.stringify(DEMO.vacia)}`);
    for (const p of PERFILES) {
      await clic(`button[aria-label="Ver detalle de ${equipo} ${p.id}"]`); await hay(`document.querySelector('.par')`);
      const t = await js(`document.querySelector('dialog').innerText`);
      for (const x of [NIVELES[p.espera.nivel], p.espera.repetida ? FAMILIAS[p.espera.repetida] : 'Ninguna se repite', p.espera.foco ? HABILIDADES.find(h => h.id === p.espera.foco).nombre.toLowerCase() : 'siguiente contenido']) assert.ok(t.includes(x), `${p.id}: falta «${x}» en ${t}`);
      await clic('[aria-label="Cerrar"]'); await hay(`!document.querySelector('dialog')`);
    }
    await seccion('Resumen', '.cifras'); await foto(`${equipo}_96-aula`); await aula(0);
    await boton('Salir'); await hay(`document.querySelector('h1')?.textContent==='La feria de Lucky'`);
    console.log(`✔ ${equipo} · el panel docente muestra el mismo diagnóstico de los 4 estudiantes`);
  }
  assert.deepEqual(fallas, []); assert.deepEqual(externas, []);
  console.log('✔ 8 partidas completas, con recarga a la mitad, sin errores ni conexiones a internet');
} finally { chrome.kill(); servidor.removeAllListeners('exit'); servidor.kill(); await pausa(800); try { rmSync(temporal, { recursive: true, force: true }); } catch { /* Windows puede tardar en soltar los archivos */ } }
