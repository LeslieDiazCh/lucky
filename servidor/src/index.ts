import { crearApp } from './app.ts';
import { abrir } from './bd.ts';
import { configuracion } from './configuracion.ts';
import { sembrar } from './semilla.ts';

const c = configuracion(), bd = await abrir(c);
// La demostración local se llena sola; en una base PostgreSQL propia se usa «npm run semilla».
if (!c.url) await sembrar(bd);
const servidor = crearApp(bd, c.web).listen(c.puerto, c.anfitrion, e => {
  if (e) { console.error(`No se pudo iniciar: ${e.message}`); process.exit(1); }
  console.log(`La feria de Lucky: http://localhost:${c.puerto}   Base de datos: ${bd.motor}`);
});
const salir = () => servidor.close(async () => { await bd.cerrar(); process.exit(0); });
process.on('SIGINT', salir); process.on('SIGTERM', salir);
