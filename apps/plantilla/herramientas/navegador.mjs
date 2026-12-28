// Un navegador basado en Chromium (Edge, por defecto) sin ventana, manejado por CDP: sin instalar nada. Lo usan
// `npm run cookies` y `npm run capturas`. Otro navegador: NAVEGADOR="C:/ruta/chrome.exe".
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

export const NAVEGADOR = process.env.NAVEGADOR ?? 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
export const espera = (ms) => new Promise((r) => setTimeout(r, ms));

/** Abre el navegador con un perfil nuevo y vacío; `cerrar()` lo cierra y lo borra. */
export async function abrirNavegador(puerto = 9378) {
  const perfil = mkdtempSync(join(tmpdir(), 'navegador-tienda-'));
  const args = [
    '--headless=new',
    `--remote-debugging-port=${puerto}`,
    `--user-data-dir=${perfil}`,
    '--no-first-run',
    '--no-default-browser-check',
    'about:blank',
  ];
  const proceso = spawn(NAVEGADOR, args, { stdio: 'ignore' });
  let info;
  for (let i = 0; i < 60 && !info; i++) {
    await espera(250);
    info = await fetch(`http://127.0.0.1:${puerto}/json/version`)
      .then((r) => r.json())
      .catch(() => null);
  }
  if (!info) throw new Error('El navegador no abrió');
  const ws = new WebSocket(info.webSocketDebuggerUrl);
  await new Promise((si, no) => {
    ws.onopen = si;
    ws.onerror = no;
  });
  let n = 0;
  const pendientes = new Map();
  const oyentes = [];
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.id) {
      const p = pendientes.get(m.id);
      pendientes.delete(m.id);
      m.error ? p.no(new Error(m.error.message)) : p.si(m.result);
    } else oyentes.forEach((f) => f(m));
  };
  const cdp = (method, params = {}, sessionId) =>
    new Promise((si, no) => {
      const id = ++n;
      pendientes.set(id, { si, no });
      ws.send(JSON.stringify({ id, method, params, sessionId }));
    });

  const { browserContextId } = await cdp('Target.createBrowserContext');
  const { targetId } = await cdp('Target.createTarget', { url: 'about:blank', browserContextId });
  const { sessionId } = await cdp('Target.attachToTarget', { targetId, flatten: true });
  const c = (m, p) => cdp(m, p, sessionId);
  const errores = [];
  const urls = new Map();
  const cargados = [];
  oyentes.push((m) => {
    if (m.sessionId !== sessionId) return;
    const p = m.params;
    if (m.method === 'Runtime.exceptionThrown') errores.push('EXCEPCIÓN ' + (p.exceptionDetails.exception?.description ?? p.exceptionDetails.text));
    if (m.method === 'Network.requestWillBeSent') urls.set(p.requestId, p.request.url);
    if (m.method === 'Network.responseReceived' && p.response.status >= 400) errores.push(`HTTP ${p.response.status} ${p.response.url}`);
    if (m.method === 'Network.loadingFailed' && !p.canceled) errores.push('RED ' + p.errorText + ' ' + urls.get(p.requestId));
    if (m.method === 'Network.loadingFinished') cargados.push(urls.get(p.requestId));
  });
  for (const d of ['Page', 'Runtime', 'Network']) await c(d + '.enable');
  await c('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });

  const evaluar = async (js) => {
    const r = await c('Runtime.evaluate', { expression: js, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
    return r.result.value;
  };
  const hasta = async (js, ms = 8000) => {
    const fin = Date.now() + ms;
    while (Date.now() < fin) {
      if (await evaluar(js).catch(() => false)) return;
      await espera(100);
    }
    throw new Error('No pasó: ' + js);
  };
  const ir = async (url) => {
    await c('Page.navigate', { url });
    await espera(150);
    await hasta('document.readyState === "complete"', 20000);
    await espera(500);
  };
  const clic = async (selector) => {
    const q = await evaluar(
      `(() => { const e = document.querySelector(${JSON.stringify(selector)}); if (!e) return null; e.scrollIntoView({block:'center', behavior:'instant'}); const r = e.getBoundingClientRect(); return {x: r.x + r.width/2, y: r.y + r.height/2}; })()`,
    );
    if (!q) throw new Error('No existe ' + selector);
    await espera(200);
    for (const type of ['mousePressed', 'mouseReleased']) await c('Input.dispatchMouseEvent', { type, x: q.x, y: q.y, button: 'left', clickCount: 1 });
    await espera(350);
  };
  /** Cierra el navegador, espera a que salga y borra su perfil: en Windows deja unos 90 MB cada vez si no. */
  const cerrar = async () => {
    await cdp('Browser.close').catch(() => {});
    if (proceso.exitCode === null)
      await new Promise((listo) => {
        proceso.once('exit', listo);
        setTimeout(() => proceso.kill(), 5000);
      });
    for (let i = 0; i < 20; i++) {
      try {
        return rmSync(perfil, { recursive: true, force: true });
      } catch {
        await espera(250); // Windows suelta los archivos un momento después
      }
    }
  };
  return { c, evaluar, hasta, ir, clic, errores, cargados, cerrar };
}
