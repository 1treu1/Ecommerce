// Prueba local de las dos islas de la guía de carga con el navegador del proyecto.
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { abrirNavegador } from '../../../apps/plantilla/herramientas/navegador.mjs';

const dist = resolve('.ensayos/camu/apps/camucamu/dist');
const tipos = { '.html':'text/html; charset=utf-8', '.js':'text/javascript', '.svg':'image/svg+xml', '.json':'application/json', '.mp4':'video/mp4', '.woff2':'font/woff2' };
const servidor = createServer(async (req,res) => {
  const ruta = new URL(req.url,'http://localhost').pathname;
  const archivo = resolve(dist,'.' + ruta + (ruta.endsWith('/') ? 'index.html' : ''));
  if (!archivo.startsWith(dist + sep)) return res.writeHead(403).end();
  if (ruta === '/api/v') return res.writeHead(204).end();
  try {
    const bytes = await readFile(archivo);
    res.writeHead(200,{'Content-Type':tipos[extname(archivo)] ?? 'application/octet-stream'}).end(bytes);
  } catch { res.writeHead(404).end(); }
});
await new Promise(ok => servidor.listen(0,'127.0.0.1',ok));
let p;
try {
  p = await abrirNavegador(9383);
  for (const width of [360,768,1440]) {
    await p.c('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile:width===360});
    await p.c('Storage.clearDataForOrigin',{origin:'http://127.0.0.1:'+servidor.address().port,storageTypes:'all'});
    await p.ir('http://127.0.0.1:'+servidor.address().port+'/');
    await p.evaluar("document.querySelector('#viaje').scrollIntoView({behavior:'instant'})");
    await p.hasta("document.querySelector('#viaje input[role=combobox]') && !document.querySelector('#viaje astro-island[ssr]')");
    await p.c('Emulation.setFocusEmulationEnabled',{enabled:true});
    await p.evaluar("document.querySelector('#viaje input[role=combobox]').focus()");
    await p.c('Input.insertText',{text:'Bogot'});
    await p.hasta("!!document.querySelector('#viaje [role=option]')");
    for (const type of ['keyDown','keyUp']) await p.c('Input.dispatchKeyEvent',{type,key:'Enter',code:'Enter',windowsVirtualKeyCode:13});
    await p.hasta("!!document.querySelector('#viaje svg[aria-label*=Bogotá] .mapa-ruta')");
    await p.evaluar("document.querySelector('#viaje [aria-label=Vino]').click()");
    await p.hasta("document.querySelector('#viaje').innerText.includes('750 ml')");
    assert.equal(await p.evaluar('document.documentElement.scrollWidth > innerWidth'),false);
    console.log(width, await p.evaluar("document.querySelector('#viaje svg[role=img]').getAttribute('aria-label')"));
    for (const ruta of ['nosotros','producto/pulpa','producto/mermelada','producto/vino','politicas/envios','reclamos','pedido']) {
      await p.ir('http://127.0.0.1:'+servidor.address().port+'/'+ruta+'/');
      await p.hasta("document.querySelectorAll('h1').length === 1");
      assert.equal(await p.evaluar('document.documentElement.scrollWidth > innerWidth'),false,ruta);
      assert.ok(await p.evaluar("!!document.querySelector('header img[src*=logo]')"),ruta);
      if (ruta.startsWith('producto/')) {
        assert.ok(await p.evaluar("!!document.querySelector('[data-galeria]') && !!document.querySelector('.como-es video')"),ruta);
      }
    }
  }
  assert.deepEqual(p.errores,[]);
} catch (error) {
  console.error(p?.errores,await p?.evaluar("document.querySelector('#viaje')?.innerText.slice(0,400)"));
  throw error;
} finally {
  servidor.close();
  await p?.cerrar();
}
