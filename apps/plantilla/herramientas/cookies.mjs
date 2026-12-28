/**
 * Inventario de cookies, almacenamiento y terceros de la tienda (la tabla está en /politicas/cookies/).
 * Abre Edge sin ventana (por CDP, sin instalar nada) y recorre inicio, la ficha del primer producto, Nosotros,
 * la política de datos, un producto para mayores (si hay) con la edad confirmada y agregado al carrito, /pedido/ y
 * el seguimiento. Al final imprime las cookies, lo que quedó en localStorage y sessionStorage, los hosts que
 * cargaron y los errores. Los productos los toma de src/content/productos.
 * Sale con 1 si encontró alguna cookie: la parte pública no pone ninguna mientras nadie acepte los anuncios. El
 * generador la usa así para revisar una tienda recién publicada.
 *
 * Uso: npm run cookies -- https://mitienda.com      (o http://localhost:4321 con `npm run preview`)
 * Otro navegador basado en Chromium: NAVEGADOR="C:/ruta/chrome.exe" node herramientas/cookies.mjs <base>
 * En Git Bash, anteponer MSYS_NO_PATHCONV=1.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { abrirNavegador, espera } from './navegador.mjs';

/** Los productos de la tienda, en su orden: el nombre del archivo es la dirección de la ficha. */
const productos = readdirSync('src/content/productos')
  .filter((f) => f.endsWith('.md'))
  .map((f) => {
    const texto = readFileSync(join('src/content/productos', f), 'utf8');
    return {
      slug: f.replace(/\.md$/, ''),
      orden: Number(texto.match(/^orden:\s*(\d+)/m)?.[1] ?? 99),
      // Con o sin comillas: el generador escribe así las palabras sueltas, pero alguien puede escribirlas con comillas.
      mayores: /^conservacion:\s*["']?alcohol\b/m.test(texto) || /^soloMayores:\s*true/m.test(texto),
    };
  })
  .sort((a, b) => a.orden - b.orden || a.slug.localeCompare(b.slug));
const primero = productos.find((p) => !p.mayores) ?? productos[0];
const paraMayores = productos.find((p) => p.mayores);

const base = process.argv[2] ?? 'http://localhost:4321';

const marcar = (js, id) => `(() => { const el = ${js}; if (!el) return false; el.setAttribute('data-prueba', '${id}'); return true; })()`;
const boton = (t) => `[...document.querySelectorAll('button')].find(b => b.textContent.includes(${JSON.stringify(t)}))`;

const p = await abrirNavegador();
try {
  for (const ruta of ['/', primero ? `/producto/${primero.slug}/` : null, '/nosotros/', '/politicas/datos/'].filter(Boolean)) {
    await p.ir(base + ruta);
    await espera(1500);
  }
  if (paraMayores) {
    await p.ir(base + `/producto/${paraMayores.slug}/`);
    await p.hasta(`!!document.querySelector('[role=checkbox]')`);
    await p.evaluar(marcar(`document.querySelector('[role=checkbox]')`, 'edad'));
    await p.clic('[data-prueba=edad]');
  } else if (primero) await p.ir(base + `/producto/${primero.slug}/`);
  await p.evaluar(marcar(boton('Agregar'), 'agregar'));
  await p.clic('[data-prueba=agregar]');
  await espera(1200);
  await p.ir(base + '/pedido/');
  await espera(2500);
  await p.ir(base + '/pedido/estado/#n=000000-XXXX&c=x'); // pedido inventado: el 404 de /api/pedidos/estado es lo esperado
  await espera(1500);
  const hosts = new Set();
  for (const url of p.cargados)
    if (url)
      try {
        hosts.add(new URL(url).host);
      } catch {}
  const { cookies } = await p.c('Network.getAllCookies');
  const almacen = await p.evaluar(
    `({ local: Object.keys(localStorage).map(k => [k, localStorage.getItem(k).slice(0, 80)]), sesion: Object.keys(sessionStorage).map(k => [k, String(sessionStorage.getItem(k)).slice(0, 40)]) })`,
  );
  const vence = (c) => (c.expires > 0 ? new Date(c.expires * 1000).toISOString() : 'sesión');
  console.log(
    JSON.stringify(
      {
        base,
        cookies: cookies.map((c) => ({
          nombre: c.name,
          dominio: c.domain,
          ruta: c.path,
          httpOnly: c.httpOnly,
          secure: c.secure,
          sameSite: c.sameSite,
          vence: vence(c),
        })),
        ...almacen,
        hosts: [...hosts].sort(),
        errores: p.errores,
      },
      null,
      1,
    ),
  );
  process.exitCode = cookies.length ? 1 : 0;
} finally {
  await p.cerrar();
}
