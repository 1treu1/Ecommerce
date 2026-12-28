/**
 * npm run capturas -- http://localhost:4321 [carpeta]
 * Toma cada página de la tienda construida (dist, menos el panel) a 360, 768 y 1440 px de ancho, la guarda entera en PNG
 * y avisa si algo se sale por los lados (desborde). Las capturas son para mirarlas antes de mostrar la tienda: quedan en
 * `capturas/` (git la ignora) o en la carpeta que se diga. Sirve la tienda con `npm run preview` antes de correrlo.
 * Con movimiento reducido, para que lo que aparece al bajar ya se vea en la captura.
 */
import { mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { abrirNavegador, espera } from './navegador.mjs';

const ANCHOS = [360, 768, 1440];
const base = (process.argv[2] ?? 'http://localhost:4321').replace(/\/$/, '');
const carpeta = process.argv[3] ?? 'capturas';

/** @param {string} dir @returns {string[]} */
const html = (dir) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? html(join(dir, e.name)) : e.name.endsWith('.html') ? [join(dir, e.name)] : []));
const paginas = html('dist')
  .map(
    (f) =>
      '/' +
      relative('dist', f)
        .split(sep)
        .join('/')
        .replace(/index\.html$/, ''),
  )
  .filter((r) => !r.startsWith('/admin/'))
  .sort();
/** "/producto/helado/" → "producto-helado" */
const nombre = (ruta) =>
  ruta
    .replace(/^\/|\/$/g, '')
    .replace(/\.html$/, '')
    .replace(/\//g, '-') || 'inicio';

// Lo que se sale por los lados, sin contar lo que está dentro de algo que se desliza o se recorta (la galería).
const MEDIR = `(() => {
  const ancho = document.documentElement.clientWidth;
  const recortado = (e) => { for (let a = e.parentElement; a && a !== document.body; a = a.parentElement) { if (getComputedStyle(a).overflowX !== 'visible') return true; } return false; };
  const fuera = [...document.body.querySelectorAll('*')].filter((e) => {
    const r = e.getBoundingClientRect();
    return r.width > 1 && (r.right > ancho + 1 || r.left < -1) && getComputedStyle(e).position !== 'fixed' && !recortado(e);
  });
  const quien = (e) => e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + (typeof e.className === 'string' && e.className.trim() ? '.' + e.className.trim().split(/\\s+/).slice(0, 3).join('.') : '');
  return { sobra: document.documentElement.scrollWidth - ancho, fuera: fuera.slice(0, 4).map(quien), alto: document.documentElement.scrollHeight };
})()`;

const TODAS_LAS_FOTOS = `Promise.race([
  Promise.all([...document.images].map((i) => { i.loading = 'eager'; return i.complete ? 0 : new Promise((r) => { i.onload = i.onerror = r; }); })),
  new Promise((r) => setTimeout(r, 5000)),
])`;

mkdirSync(carpeta, { recursive: true });
const p = await abrirNavegador();
const desbordes = [];
try {
  await p.c('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  for (const ancho of ANCHOS) {
    await p.c('Emulation.setDeviceMetricsOverride', { width: ancho, height: ancho < 768 ? 780 : 900, deviceScaleFactor: 1, mobile: ancho < 768 });
    for (const ruta of paginas) {
      await p.ir(base + ruta);
      // Las fotos que esperan a que uno baje (loading="lazy") se piden ya: la captura es de la página entera.
      await p.evaluar(TODAS_LAS_FOTOS);
      await espera(300);
      const m = await p.evaluar(MEDIR);
      if (m.sobra > 0 || m.fuera.length) desbordes.push(`  ${ruta} a ${ancho} px: sobran ${m.sobra} px${m.fuera.length ? ` (${m.fuera.join(', ')})` : ''}`);
      const alto = Math.min(m.alto, 16000);
      const { data } = await p.c('Page.captureScreenshot', {
        format: 'png',
        captureBeyondViewport: true,
        clip: { x: 0, y: 0, width: ancho, height: alto, scale: 1 },
      });
      writeFileSync(join(carpeta, `${nombre(ruta)}-${ancho}.png`), Buffer.from(data, 'base64'));
    }
  }
} finally {
  await p.cerrar();
}
console.log(`${paginas.length} páginas a ${ANCHOS.join(', ')} px: ${paginas.length * ANCHOS.length} capturas en ${carpeta}/.`);
if (desbordes.length) {
  console.log(`Se sale por los lados:\n${desbordes.join('\n')}`);
  process.exitCode = 1;
} else console.log('Nada se sale por los lados.');
