// Graba cómo se ven y qué mandan las pantallas (el panel y el pedido) en un Chrome de verdad, para comparar dos
// versiones del sitio ya construido. No corre con `npm test`: solo cuando se le dice qué carpeta abrir.
//   PANTALLAS=dist GRABAR_EN=carpeta npx vitest run pruebas/pantallas      (SOLO_TIENDA=1 se salta el panel)
// Con las mismas pantallas, las dos carpetas grabadas tienen que quedar iguales. Todo es de mentira: la tienda es la
// simulada de ./tienda.ts, la página no sale a internet y WhatsApp no se abre (window.open solo anota el enlace).
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { extname, join, resolve } from 'node:path';
import { expect, test } from 'vitest';
import { negocio } from '../src/negocio';
import { ARCHIVOS } from './archivos';
import { abrirTienda, pedidoDe, solicitudDe, TIENDA, type Persona } from './tienda';

const DIST = process.env.PANTALLAS && resolve(process.env.PANTALLAS);
const SALIDA = process.env.GRABAR_EN && resolve(process.env.GRABAR_EN);
const CHROME = [
  process.env.CHROME,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  '/usr/bin/google-chrome',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
].find((p) => p && existsSync(p));

const TIPOS: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.xml': 'application/xml',
  '.txt': 'text/plain; charset=utf-8',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
  '.mp4': 'video/mp4',
  '.woff2': 'font/woff2',
};

/** El sitio construido, en lugar de los archivos inventados de las demás pruebas. */
function publicar(dist: string) {
  for (const k of Object.keys(ARCHIVOS)) delete ARCHIVOS[k];
  const recorrer = (carpeta: string, ruta: string) => {
    for (const nombre of readdirSync(carpeta)) {
      const p = join(carpeta, nombre);
      if (statSync(p).isDirectory()) recorrer(p, `${ruta}${nombre}/`);
      else ARCHIVOS[nombre === 'index.html' ? ruta : ruta + nombre] = [TIPOS[extname(nombre)] ?? 'application/octet-stream', new Uint8Array(readFileSync(p))];
    }
  };
  recorrer(dist, '/');
}

/** Corre antes que la página: la hora, el azar y lo que saldría del navegador quedan fijos y anotados. */
const ANTES = `
  const Real = Date; const HOY = ${Date.UTC(2026, 11, 16, 20, 0, 0)};
  globalThis.Date = class extends Real { constructor(...a) { if (a.length) super(...a); else super(HOY); } static now() { return HOY; } };
  let n = 7; const sig = () => { n = (Math.imul(n ^ (n >>> 15), 2246822507) + 0x9e3779b9) | 0; return (n >>> 8) & 255; };
  Math.random = () => sig() / 256;
  Object.defineProperty(crypto, 'getRandomValues', { value: (b) => { for (let i = 0; i < b.length; i++) b[i] = sig(); return b; } });
  window.__salio = [];
  window.open = (u) => { window.__salio.push('abrir ' + u); return null; };
  window.confirm = (t) => { window.__salio.push('confirmar ' + t); return true; };
  window.print = () => window.__salio.push('imprimir');
  const crear = URL.createObjectURL.bind(URL);
  URL.createObjectURL = (b) => { if (b instanceof Blob && /html|json/.test(b.type)) b.text().then((t) => window.__salio.push('archivo ' + t)); return crear(b); };
  Object.defineProperty(navigator, 'clipboard', { value: { writeText: async (t) => { window.__salio.push('copiar ' + t); } } });
  if (location.protocol === 'http:') localStorage.setItem('no-medir', '1');
  const visible = (e) => !!e.getClientRects().length;
  window.__ = {
    uno(sel, texto, raiz = document) {
      const hay = [...raiz.querySelectorAll(sel)].filter((e) => visible(e) && (!texto || e.textContent.replace(/\\s+/g, ' ').trim().startsWith(texto)));
      if (!hay.length) throw new Error('No encontré ' + sel + ' «' + (texto ?? '') + '»');
      return hay[0];
    },
    clic(texto, sel = 'button, a, summary, [role=option], [role=radio]') { this.uno(sel, texto).click(); },
    campo(texto) {
      const l = this.uno('label', texto);
      return l.control ?? l.querySelector('input, select, textarea, button');
    },
    poner(texto, valor) {
      const c = typeof texto === 'string' ? this.campo(texto) : texto;
      if (c.type === 'checkbox' || c.type === 'radio') return void c.click();
      const clase = { SELECT: HTMLSelectElement, TEXTAREA: HTMLTextAreaElement }[c.tagName] ?? HTMLInputElement;
      c.focus();
      Object.getOwnPropertyDescriptor(clase.prototype, 'value').set.call(c, valor);
      c.dispatchEvent(new Event(c.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true }));
    },
    /** Escribe hasta que salga la lista (la isla puede no haber despertado todavía) y elige el primero. */
    async municipio(campo, texto) {
      for (let i = 0; i < 40 && !document.querySelector('[role=listbox]:not([hidden]) [role=option]'); i++) {
        document.activeElement?.blur();
        await new Promise((r) => setTimeout(r, 250));
        this.poner(campo, '');
        this.poner(campo, texto);
        await new Promise((r) => setTimeout(r, 400));
      }
      this.uno('[role=option]').dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
    },
  };
`;

async function abrirChrome() {
  const perfil = mkdtempSync(join(tmpdir(), 'pantallas-'));
  const proceso = spawn(
    CHROME!,
    ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${perfil}`, '--no-first-run', '--window-size=1280,900', 'about:blank'],
    { stdio: 'ignore' },
  );
  const aviso = join(perfil, 'DevToolsActivePort');
  for (let i = 0; i < 200 && !existsSync(aviso); i++) await new Promise((r) => setTimeout(r, 100));
  const puerto = readFileSync(aviso, 'utf8').split('\n')[0];
  const [hoja] = (await (await fetch(`http://127.0.0.1:${puerto}/json/list`)).json()).filter((x: { type: string }) => x.type === 'page');
  const ws = new WebSocket(hoja.webSocketDebuggerUrl);
  await new Promise((r) => ws.addEventListener('open', r, { once: true }));
  const esperando = new Map<number, (m: any) => void>();
  const errores: string[] = [];
  ws.addEventListener('message', (e) => {
    const m = JSON.parse(String(e.data));
    if (m.id) esperando.get(m.id)?.(m);
    if (m.method === 'Runtime.exceptionThrown') errores.push(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text);
  });
  let n = 0;
  const mandar = (method: string, params: object = {}) =>
    new Promise<any>((listo, mal) => {
      const id = ++n;
      esperando.set(id, (m) => (m.error ? mal(new Error(`${method}: ${m.error.message}`)) : listo(m.result)));
      ws.send(JSON.stringify({ id, method, params }));
    });
  await mandar('Page.enable');
  await mandar('Runtime.enable');
  await mandar('Emulation.setFocusEmulationEnabled', { enabled: true }); // sin ventana, los campos no se enteran de que tienen el foco
  await mandar('Page.addScriptToEvaluateOnNewDocument', { source: ANTES });
  const ev = async (codigo: string) => {
    const r = await mandar('Runtime.evaluate', { expression: `(async () => { ${codigo} })()`, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error(`${codigo}\n${r.exceptionDetails.exception?.description ?? r.exceptionDetails.text}`);
    return r.result.value;
  };
  /** Cierra Chrome, espera a que salga y borra su perfil: en Windows deja unos 90 MB cada vez si no (E3). */
  const cerrar = async () => {
    await mandar('Browser.close').catch(() => {});
    ws.close();
    if (proceso.exitCode === null)
      await new Promise((listo) => {
        proceso.once('exit', listo);
        setTimeout(() => proceso.kill(), 5000);
      });
    for (let i = 0; i < 20; i++) {
      try {
        return rmSync(perfil, { recursive: true, force: true });
      } catch {
        await new Promise((r) => setTimeout(r, 250)); // Windows suelta los archivos un momento después
      }
    }
  };
  return { mandar, ev, errores, cerrar };
}

/** Quita lo que cambia sin que cambie la pantalla: los nombres con hash, los identificadores de React y lo que depende del reloj. */
const limpio = (html: string) =>
  html
    .replace(/(_astro\/[\w.-]+?)\.[\w-]{8}(_\w+)?\.(\w+)/g, '$1.$3')
    .replace(/_r_\w+_/g, '_r_')
    .replace(/base-ui-[\w:«»-]+/g, 'base-ui')
    .replace(/<!-- -->| (uid|props)="[^"]*"/g, '')
    .replace(/ data-andando=""/g, '') // el video de la portada arranca cuando puede
    .replace(/(Reproducir|Pausar) el video/g, 'El video')
    .replace(/></g, '>\n<');

test.skipIf(!DIST || !SALIDA || !CHROME)('las pantallas, paso a paso', { timeout: 600_000 }, async () => {
  publicar(DIST!);
  const t = await abrirTienda('', { alAzar: true });
  const equipo: Record<string, Persona> = { dueno: await t.persona('dueno'), ventas: await t.persona('ventas'), bodega: await t.persona('bodega') };
  const enviado: string[] = [];
  let quien: Persona | null = equipo.dueno;

  // Un servidor de paso: el navegador le habla por http y él le pregunta al Worker como si fuera la tienda.
  const servidor = createServer(async (req, res) => {
    const partes: Buffer[] = [];
    for await (const p of req) partes.push(p as Buffer);
    const cuerpo = Buffer.concat(partes);
    const metodo = req.method!;
    const tipo = req.headers['content-type'] ?? '';
    if (metodo !== 'GET') {
      t.pasar(1000);
      enviado.push(
        `${metodo} ${req.url} ${tipo.startsWith('multipart') ? `formulario: ${[...cuerpo.toString('latin1').matchAll(/name="([^"]+)"/g)].map((m) => m[1])}` : cuerpo.toString()}`,
      );
    }
    const r = await t.mf.dispatchFetch(TIENDA + req.url, {
      method: metodo,
      redirect: 'manual',
      headers: {
        'x-ahora': String(t.ahora),
        'user-agent': 'Mozilla/5.0 Chrome/158',
        'cf-connecting-ip': '190.0.0.77',
        ...(tipo ? { 'content-type': tipo } : {}),
        ...(quien ? { cookie: `sesion=${quien.cookie}` } : {}),
        ...(metodo === 'GET' ? {} : { origin: TIENDA, 'sec-fetch-site': 'same-origin' }),
      },
      body: cuerpo.length ? new Uint8Array(cuerpo) : undefined,
    });
    res.writeHead(
      r.status,
      Object.fromEntries([...r.headers].filter(([k]) => !['content-encoding', 'content-length', 'transfer-encoding', 'strict-transport-security'].includes(k))),
    );
    res.end(Buffer.from(await r.arrayBuffer()));
  });
  await new Promise<void>((r) => servidor.listen(0, '127.0.0.1', r));
  const sitio = `http://localhost:${(servidor.address() as AddressInfo).port}`;

  // --- Los datos: pedidos, existencias, solicitudes y visitas.
  const catalogo: { slug: string; conservacion: string; presentaciones: { etiqueta: string; precio: number }[] }[] = JSON.parse(
    new TextDecoder().decode(ARCHIVOS['/catalogo.json'][1] as Uint8Array),
  );
  const por = (c: string) => catalogo.find((p) => p.conservacion === c)!;
  const linea = (c: string, cantidad: number) => ({
    slug: por(c).slug,
    presentacion: por(c).presentaciones.at(-1)!.etiqueta,
    cantidad,
    precio: por(c).presentaciones.at(-1)!.precio,
  });
  const ver = (id: string, sesion: string, ruta: string, mas = {}) =>
    t.pedir('/api/v', {
      cuerpo: {
        id,
        sesion,
        ruta,
        ref: 'https://www.google.com/',
        utm: {},
        idioma: 'es-CO',
        ancho: 1400,
        alto: 800,
        duracion: 42000,
        scroll: 60,
        clics: [['Agregar', 2]],
        puntos: [
          ['m', 10, 20, 3],
          ['c', 10, 20, 1],
        ],
        eventos: [],
        ...mas,
      },
      cf: { country: 'CO', region: 'Valle del Cauca', city: 'Cali', latitude: '3.43722', longitude: '-76.5225' },
    });
  await ver('a1', 's1', '/', { utm: { fuente: 'volante', medio: 'qr', campana: 'feria' } });
  t.pasar(3600_000);
  await ver('a2', 's1', `/producto/${por('congelado').slug}/`, { eventos: [{ n: 'add_to_cart', v: 1 }] });
  const A = pedidoDe({ lineas: [linea('congelado', 50), linea('alcohol', 2), linea('seco', 3)] }, { mayorDeEdad: true, aceptaPromociones: true });
  const B = pedidoDe({ lineas: [linea('alcohol', 1)], totalCliente: 5 });
  const C = pedidoDe({ lineas: [linea('seco', 2)], prueba: true });
  for (const p of [A, B, C]) await t.pedir('/api/pedidos', { cuerpo: p, ip: '10.0.0.5' });
  const inv = (ruta: string, cuerpo: object) => t.pedir(`/admin/api/inventario/${ruta}`, { como: equipo.dueno, cuerpo });
  const deInv = (c: string) => ({ slug: linea(c, 1).slug, etiqueta: linea(c, 1).presentacion });
  await inv('entradas', {
    filas: [
      { ...deInv('congelado'), cantidad: 60, lote: 'A-1', vence: '2026-12-30', costo: 8000 },
      { ...deInv('congelado'), cantidad: 10, lote: 'A-2', vence: '2027-06-30' },
      { ...deInv('alcohol'), cantidad: 4, lote: 'V-1' },
    ],
  });
  await t.pedir('/api/solicitudes', { cuerpo: solicitudDe({ tipo: 'reclamo', pedido: A.numero }), ip: '10.0.0.6' });

  // --- El navegador.
  const chrome = await abrirChrome();
  mkdirSync(SALIDA!, { recursive: true });
  let paso = 0;
  const html = () =>
    chrome.ev(
      `return (document.querySelector('.panel') ?? document.querySelector('main')).outerHTML + [...document.querySelectorAll('input,select,textarea')].map((c) => '\\n' + (c.id || c.name) + '=' + (c.type === 'file' ? c.files.length : c.type === 'checkbox' || c.type === 'radio' ? c.checked : c.value)).join('')`,
    );
  /** Espera a que la pantalla se quede quieta y la guarda, con lo que mandó y lo que quiso abrir. */
  const foto = async (nombre: string) => {
    let antes = '';
    for (let i = 0, iguales = 0; i < 100 && iguales < 4; i++) {
      await new Promise((r) => setTimeout(r, 120));
      const ahora = await html();
      iguales = ahora === antes ? iguales + 1 : 0;
      antes = ahora;
    }
    const salio = await chrome.ev('return window.__salio.splice(0)');
    const texto = [limpio(antes), '--- mandó', ...enviado.splice(0), '--- salió', ...salio]
      .join('\n')
      .replaceAll(sitio, 'http://sitio')
      .replaceAll(encodeURIComponent(sitio), encodeURIComponent('http://sitio'))
      .replace(/blob:http:\/\/sitio\/[\w-]+/g, 'blob:');
    writeFileSync(join(SALIDA!, `${String(++paso).padStart(2, '0')}-${nombre}.txt`), texto);
  };
  const ir = async (ruta: string) => {
    await chrome.mandar('Page.navigate', { url: 'about:blank' });
    await chrome.mandar('Page.navigate', { url: sitio + ruta });
    for (let i = 0; i < 100; i++) {
      await new Promise((r) => setTimeout(r, 100));
      if (await chrome.ev(`return document.readyState === 'complete' && !document.querySelector('astro-island[ssr][client=only]')`).catch(() => false)) return;
    }
  };
  const hacer = async (nombre: string, ...codigos: string[]) => {
    for (const c of codigos) {
      await chrome.ev(c);
      await new Promise((r) => setTimeout(r, 60));
    }
    await foto(nombre);
  };
  const clic = (texto: string) => `__.clic(${JSON.stringify(texto)})`;
  const poner = (campo: string, valor = '') => `__.poner(${JSON.stringify(campo)}, ${JSON.stringify(valor)})`;

  try {
    if (!process.env.SOLO_TIENDA) {
      // El pedido, de principio a fin.
      await ir('/admin/#pedidos');
      await foto('pedidos');
      await hacer('pedidos-con-pruebas', poner('Ver pedidos de prueba'));
      await hacer('pedidos-nuevos', poner('Estado', 'nuevo'));
      await hacer('pedidos-buscar', poner('Buscar', 'Bogotá'), clic('Buscar'));
      await hacer('detalle-b', clic(B.numero));
      await hacer('detalle-b-cancelar', clic('Cancelado'));
      await hacer('detalle-b-cancelado', poner('Por qué se cancela', 'Se arrepintió'), clic('Pasar a «Cancelado»'));
      await hacer('detalle-a', clic('Listo'), clic('← Volver a la lista'), poner('Estado', ''), 'await new Promise((r) => setTimeout(r, 500))', clic(A.numero));
      await hacer('detalle-a-confirmar', clic('Confirmado'), poner('Nota (opcional)', 'Llamar antes'));
      await hacer('detalle-a-confirmado', clic('Pasar a «Confirmado»'));
      await hacer('detalle-a-pago', clic('Listo'), poner('Medio', 'Nequi'), poner('Valor', '$ 700.000'), poner('Referencia', 'M-1'), clic('Registrar el pago'));
      await hacer('detalle-a-nota', poner('Nota para el equipo', 'Cliente de siempre'), clic('Guardar la nota'));
      await hacer('detalle-a-envio', poner('Transportadora', 'Carga aérea'), poner('Número de guía', 'G-77'), clic('Guardar el envío'));
      await hacer('detalle-a-preparar', clic('En preparación'), clic('Pasar a «En preparación»'));
      await hacer('detalle-a-empaque', clic('Imprimir lista de empaque'), clic('copiar'));
      await hacer('detalle-a-enviar', clic('Enviado'), poner('Transportadora', 'Lancha'));
      await hacer('detalle-a-enviado', clic('Pasar a «Enviado»'));
      await hacer('detalle-a-devolver', clic('Devuelto'), poner('El producto volvió'));
      await hacer('detalle-a-devuelto', clic('Pasar a «Devuelto'));
      await hacer('detalle-a-prueba', clic('Descargar la prueba'));

      // Las demás pestañas.
      await hacer('solicitudes', clic('Solicitudes'));
      await hacer('visitas', clic('Visitas'));
      await hacer('visitas-hoy', clic('Hoy'));
      await hacer('productos', clic('Productos y precios'));
      const precio = (c: string) => `__.uno('input[aria-label="Precio de hoy, ${linea(c, 1).presentacion}"]')`;
      await hacer('productos-cambiar', `__.poner(${precio('congelado')}, '99.000')`);
      await hacer('productos-descartar', clic('Descartar'));
      await hacer('productos-malo', `__.poner(${precio('congelado')}, '5')`, clic('Guardar'));
      await hacer('productos-guardar', `__.poner(${precio('congelado')}, '14.000')`, clic('Agotado'), clic('Guardar'));
      await hacer('productos-volver', clic('Volver a lo de los archivos'));
      await hacer('fotos-formulario', clic('Agregar una foto'));
      await hacer('fotos-licencia', poner('Licencia abierta'));
      await hacer(
        'fotos-subir',
        poner('Tomada por el equipo'),
        poner('Qué se ve', 'Una foto de prueba'),
        poner('Quién la tomó', 'El equipo'),
        poner('Confirmo que'),
        `const l = Object.assign(document.createElement('canvas'), { width: 900, height: 600 }); l.getContext('2d').fillRect(0, 0, 900, 600);
         const b = await new Promise((r) => l.toBlob(r, 'image/png')); const d = new DataTransfer(); d.items.add(new File([b], 'foto.png', { type: 'image/png' }));
         const c = __.campo('La foto'); c.files = d.files; c.dispatchEvent(new Event('change', { bubbles: true }));`,
      );
      await hacer('fotos-subida', clic('Subir la foto'));
      await hacer('fotos-ordenar', `__.uno('button[aria-label="Subir la foto 2"]').click()`, clic('Ocultar'));
      await hacer('fotos-orden-guardado', clic('Guardar el orden'));
      await hacer('fotos-editar', clic('Editar'));
      await hacer(
        'fotos-editada',
        `__.poner(__.uno('.editar-foto label', 'Pie de foto').querySelector('input'), 'Un pie')`,
        `__.uno('.editar-foto button', 'Guardar').click()`,
      );
      await hacer('fotos-borrada', clic('Borrar'));

      // El inventario.
      await hacer('inventario', clic('Inventario'));
      const presentacion = (c: string) => `${deInv(c).slug}|${deInv(c).etiqueta}`;
      const en = (id: string, codigo: string) =>
        `const r = document.querySelector('[aria-labelledby="${id}"]'); const c = (t) => __.uno('label', t, r).control ?? __.uno('label', t, r).querySelector('input,select,textarea'); ${codigo}`;
      await hacer(
        'inventario-entrada',
        en(
          'titulo-entrada',
          `__.poner(c('Producto'), '${presentacion('seco')}'); __.poner(c('Cantidad'), '12'); __.poner(c('Lote'), 'M-1'); __.poner(c('Vence'), '2027-05-01'); __.poner(c('Costo'), '2.500'); __.poner(c('Nota'), 'Primera');`,
        ),
        en('titulo-entrada', `__.uno('button', 'Agregar', r).click()`),
      );
      await hacer(
        'inventario-conteo',
        en('titulo-contar', `__.poner(c('Producto'), '${presentacion('congelado')}');`),
        en('titulo-contar', `__.poner(c('Lote'), 'A-2'); __.poner(c('Cuántas'), '7');`),
      );
      await hacer('inventario-contado', en('titulo-contar', `__.uno('button', 'Guardar el conteo', r).click()`));
      await hacer(
        'inventario-ajuste',
        en('titulo-contar', `__.uno('button', 'Merma', r).click()`),
        en(
          'titulo-contar',
          `__.poner(c('Producto'), '${presentacion('alcohol')}'); __.poner(c('Cantidad'), '1'); __.poner(c('Motivo'), 'otro'); __.poner(c('Nota'), 'Degustación');`,
        ),
      );
      await hacer('inventario-ajustado', en('titulo-contar', `__.uno('button', 'Guardar el ajuste', r).click()`));
      await hacer('inventario-umbral', `__.poner(__.uno('.tabla-inventario input'), '90')`, `__.uno('.tabla-inventario button', 'Guardar').click()`);
      await hacer('inventario-dejar', `__.uno('.tabla-inventario button', 'Dejar de controlar').click()`);
      await hacer(
        'inventario-csv',
        clic('Cargar varias entradas'),
        poner('O pega las filas', `${deInv('congelado').slug}; ${deInv('congelado').etiqueta}; 5; C-1; 30/06/2027; 7000; ok\nnada; 1 kg; x`),
      );
      await hacer('inventario-csv-bien', poner('O pega las filas', `${deInv('congelado').slug}; ${deInv('congelado').etiqueta}; 5; C-1; 30/06/2027; 7000; ok`));
      await hacer('inventario-csv-guardado', clic('Guardar 1 entrada'));
      await hacer(
        'inventario-lote',
        en('titulo-lote', `__.poner(c('Presentación'), '${presentacion('congelado')}');`),
        en('titulo-lote', `__.poner(c('Lote'), 'A-1'); `),
        en('titulo-lote', `__.uno('button', 'Buscar', r).click()`),
      );
      await hacer('inventario-movimientos', en('titulo-movimientos', `__.poner(c('Presentación'), '${presentacion('alcohol')}'); __.poner(c('Desde'), '30');`));
      await hacer('datos', clic('Datos personales'));
      await hacer('equipo', clic('Equipo'));
      await hacer('cuenta', clic('Mi cuenta'));
      const D = pedidoDe({ lineas: [linea('congelado', 50), linea('seco', 1)] });
      await t.pedir('/api/pedidos', { cuerpo: D, ip: '10.0.0.7' });
      await t.pedir(`/admin/api/pedidos/${D.numero}/estado`, { como: equipo.dueno, cuerpo: { a: 'confirmado' } });
      for (const rol of ['ventas', 'bodega']) {
        quien = equipo[rol];
        await ir('/admin/#pedidos');
        await foto(`${rol}-pedidos`);
        await hacer(`${rol}-detalle`, `document.querySelector('.tabla-pedidos .enlace-boton')?.click()`);
        for (const p of ['inventario', 'productos']) await hacer(`${rol}-${p}`, `document.getElementById('pestana-${p}')?.click()`);
      }
    }

    // La tienda de muestra cotiza por municipio en el carrito.
    quien = null;
    const municipio = (etiqueta: string, texto: string) => `await __.municipio('${etiqueta}', '${texto}')`;
    await ir('/');
    await hacer('inicio-productos', `__.uno('a[href="#productos"]').click()`);
    expect(await chrome.ev(`return document.querySelectorAll('#productos a[href^="/producto/"]').length`)).toBeGreaterThan(0);
    await ir(`/producto/${por('alcohol').slug}/`);
    await foto('producto-para-mayores');
    await hacer('producto-mayor-de-edad', `__.uno('main label', 'Tengo 18').querySelector('[role=checkbox]').click()`);
    await hacer('producto-agregado', `__.uno('main button', 'Agregar').click()`);
    await chrome.ev(`localStorage.clear(); localStorage.setItem('no-medir', '1')`);
    await ir('/pedido/');
    await foto('pedido-vacio');
    const deCatalogo = JSON.stringify(
      ['congelado', 'alcohol'].map((c) => {
        const p = por(c) as any;
        const x = p.presentaciones.at(-1);
        return {
          slug: p.slug,
          presentacion: x.etiqueta,
          cantidad: c === 'congelado' ? 20 : 2,
          nombre: p.nombre,
          foto: p.foto,
          fondo: p.fondo,
          precio: x.precio - 500,
          pesoGramos: x.pesoGramos,
          contenido: x.contenido,
          conservacion: p.conservacion,
          soloMayores: p.soloMayores,
        };
      }),
    );
    await chrome.ev(`localStorage.setItem('${negocio.slug}-carrito', ${JSON.stringify(deCatalogo)})`);
    await ir('/pedido/');
    await foto('pedido-con-carrito');
    await hacer('pedido-con-errores', clic('Pedir por WhatsApp'));
    await hacer('pedido-bogota', municipio('Municipio', 'Bogot'));
    await hacer('pedido-faltan-datos', clic('Pedir por WhatsApp'));
    await hacer('pedido-mitu', municipio('Municipio', 'Mitú'));
    await hacer('pedido-local', municipio('Municipio', 'Manizales'));
    await hacer(
      'pedido-lleno',
      `__.uno('form [role=radio][aria-label="Domicilio"]').click()`,
      poner('Nombre y apellido', 'Ana Prueba'),
      poner('Celular con', '300 123 4567'),
      poner('Dirección', 'Calle 1 # 2-3'),
      poner('Algo más', 'Timbre'),
      ...[0, 1, 2, 3].map((i) => `document.querySelectorAll('form [role=checkbox]')[${i}].click()`),
    );
    await hacer('pedido-hecho', clic('Pedir por WhatsApp'));
    await hacer('pedido-recibo', clic('El mensaje que va'), clic('Copiar el pedido'), clic('Imprimir'));
    await hacer('pedido-corregir', clic('Corregir algo'));
    const seguimiento = (await t.filas<{ numero: string; codigo: string }>('SELECT numero, codigo FROM pedidos ORDER BY creado DESC LIMIT 1'))[0];
    await ir(`/pedido/estado/#n=${seguimiento.numero}&c=${seguimiento.codigo}`);
    await foto('seguimiento');
    expect(chrome.errores).toEqual([]);
  } catch (e) {
    // Para entender qué pasó: la pantalla como quedó y los errores del navegador.
    const { data } = await chrome.mandar('Page.captureScreenshot', { format: 'png' });
    writeFileSync(join(SALIDA!, 'fallo.png'), Buffer.from(data, 'base64'));
    writeFileSync(join(SALIDA!, 'fallo.txt'), [...chrome.errores, await html()].join('\n'));
    throw e;
  } finally {
    await chrome.cerrar();
    servidor.close();
  }
});
