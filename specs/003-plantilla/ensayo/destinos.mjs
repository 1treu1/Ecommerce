// Reparte cada archivo de texto de apps/camucamu según a dónde va en la plantilla, y cuenta las líneas. Solo lee,
// y no abre .dev.vars ni CLAVE-ADMIN.txt. Uso: node destinos.mjs <Ecommerce-camucamu/apps/camucamu>
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
const app = process.argv[2];
const FUERA = new Set(['node_modules', 'dist', '.astro', '.wrangler', '.taste-skill', '__pycache__']);
const todos = (d) => readdirSync(d).flatMap((n) => { if (FUERA.has(n)) return []; const p = join(d, n); return statSync(p).isDirectory() ? todos(p) : [p]; });
const M = 'src/modulos/', A = 'src/components/admin/', I = 'src/components/islas/';
const ARREGLO = [
  M + 'arquitectura.test.ts',
  M + 'carrito/carrito.ts', M + 'catalogo/tienda.ts', M + 'catalogo/galeria-archivos.ts',
  M + 'envios/cotizador.ts', M + 'envios/tipos.ts', M + 'envios/geografia.ts', M + 'envios/estrategias.ts',
  M + 'envios/envios.test.ts',
  M + 'pedidos/pedido.ts', M + 'pedidos/estados.ts', M + 'pedidos/pedido.test.ts', M + 'pedidos/estados.test.ts',
  M + 'pedidos/servidor/compra/servicio.ts', M + 'solicitudes/servidor/servicio.ts',
  M + 'legal/casillas.ts', M + 'medicion/servidor/rutas.ts', M + 'seo/buscadores.ts', M + 'seo/articulos.ts', M + 'seo/buscadores.test.ts',
  M + 'equipo/permisos.ts', M + 'equipo/servidor/entrada/pantallas.ts', M + 'equipo/servidor/panel/rutas.ts',
  M + 'base/servidor/entorno.ts', M + 'base/servidor/rutas.ts',
  A + 'PanelAnalitica.tsx', A + 'inventario/AgregarEntrada.tsx', A + 'inventario/CargarCsv.tsx', A + 'pedidos/empaque.ts',
  A + 'visitas/Graficas.tsx', A + 'visitas/MapaVisitas.tsx', A + 'visitas/MapaCalor.tsx', 'src/pages/admin/index.astro',
  I + 'Carrito.tsx', I + 'HacerPedido.tsx', I + 'Lineas.tsx', I + 'Opciones.tsx', I + 'pedido/Recibo.tsx', I + 'pedido/Resumen.tsx', I + 'pedido/campos.tsx',
  'src/components/Video.astro', 'src/components/AvisoPrueba.astro', 'src/layouts/Base.astro',
  'src/pages/catalogo.xml.ts', 'src/pages/llms.txt.ts', 'src/pages/robots.txt.ts', 'src/pages/pedido.astro', 'src/pages/reclamos.astro',
  'src/content.config.ts', 'astro.config.mjs', 'wrangler.jsonc', 'package.json', 'worker/index.ts', 'worker/rutas.ts',
  'pruebas/tienda.ts', 'pruebas/pedidos.test.ts', 'pruebas/pantallas.test.ts', 'pruebas/inventario.test.ts', 'pruebas/permisos.test.ts', 'pruebas/solicitudes.test.ts', 'pruebas/a-la-vez.test.ts', 'pruebas/cuerpos.test.ts', 'pruebas/limpieza.test.ts', 'pruebas/sin-inventario.test.ts', 'pruebas/publico.test.ts',
  'herramientas/cookies.mjs',
];
const NO_VIAJA = [M + 'envios/minimo.ts', M + 'envios/minimo.test.ts', I + 'Minimo.tsx', 'migrations/0005_politicas_anteriores.sql', 'src/data/mapa.ts', 'src/data/muestras.ts', 'src/data/paradas.ts', 'src/scripts/rio.ts', I + 'Viaje.tsx', I + 'MapaViaje.tsx', I + 'guia.ts', 'src/pages/index.astro', 'src/pages/nosotros.astro', 'herramientas/escena.mjs', 'herramientas/recortar.py', 'herramientas/limpia.py'];
const FICHA = ['src/negocio.ts', 'src/data/envios.ts', 'src/data/textos.ts', 'src/data/creditos.ts'];
const DISENO = ['src/components/Encabezado.astro', 'src/components/Pie.astro', 'src/components/Marco.astro', 'src/components/Foto.astro', 'src/pages/404.astro', 'src/pages/producto/[slug].astro'];
for (const f of [...ARREGLO, ...NO_VIAJA, ...FICHA, ...DISENO]) if (!existsSync(join(app, f))) throw new Error(`no existe: ${f}`);
const clase = (r) => {
  if (ARREGLO.includes(r)) return '2 con arreglo';
  if (NO_VIAJA.includes(r) || r.startsWith('src/components/inicio/') || r.startsWith('src/components/rio/')) return '6 no viaja';
  if (FICHA.includes(r) || r.startsWith('src/content/')) return '3 ficha';
  if (r.startsWith('src/pages/politicas/') && !r.endsWith('versiones.astro')) return '4 legal que se arma con la ficha';
  if (DISENO.includes(r) || r.startsWith('src/styles/') || r.startsWith('src/assets/') || r.startsWith('public/favicon')) return '5 diseño';
  if (/^(README|AGENTS|PLANTILLA)\.md$/.test(r)) return '7 guías que se reescriben';
  return '1 igual';
};
const t = new Map(); const por = new Map();
for (const f of todos(app)) {
  const r = relative(app, f).replace(/\\/g, '/');
  if (/^(\.dev\.vars|CLAVE-ADMIN\.txt|package-lock\.json)$/.test(r) || !/\.(ts|tsx|mjs|js|astro|css|sql|md|json|jsonc|py|svg)$|_headers$|^\./.test(r) || /\.(jpe?g|png|webp|mp4)$/.test(r)) continue;
  const l = readFileSync(f, 'utf8').split('\n').length - 1;
  const c = clase(r); const x = t.get(c) ?? [0, 0]; x[0]++; x[1] += l; t.set(c, x);
  const g = `${c} | ${/\.test\.ts$/.test(r) || r.startsWith('pruebas/') ? 'pruebas' : r.split('/').slice(0, r.startsWith('src/') ? 2 : 1).join('/')}`; const y = por.get(g) ?? [0, 0]; y[0]++; y[1] += l; por.set(g, y);
}
let n = 0, l = 0; for (const [, [a, b]] of t) { n += a; l += b; }
for (const [c, [a, b]] of [...t].sort()) console.log(c.padEnd(36), String(a).padStart(4), String(b).padStart(7), `${((b / l) * 100).toFixed(0)} %`);
console.log('total'.padEnd(36), String(n).padStart(4), String(l).padStart(7)); console.log();
for (const [c, [a, b]] of [...por].sort()) console.log(c.padEnd(60), String(a).padStart(4), String(b).padStart(7));
