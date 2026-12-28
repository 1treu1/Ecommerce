// Ejecutar desde Ecommerce sobre una copia de ensayo recién generada.
import { readFileSync, writeFileSync } from 'node:fs';
const src = '.ensayos/orden/apps/orden-en-casa/src/';
const leer = ruta => readFileSync(src + ruta, 'utf8');
const guardar = (ruta, texto) => writeFileSync(src + ruta, texto);
const marca = 'data/marca.ts';
let paleta = leer(marca);
for (const [a,b] of Object.entries({'#1f2421':'#142847','#1d5c4f':'#234695','#f2c14e':'#ffbd76','#e4e7e1':'#e6ebf4','#f6f6f4':'#faf8f2'}))
  paleta = paleta.replaceAll(a,b);
guardar(marca,paleta);
const inicio = 'pages/index.astro';
guardar(inicio, leer(inicio).replace(/  \['Pide por WhatsApp'.*$/m, "  ['Simula el pedido', 'Revisa el total y prueba el formulario. No se envía a WhatsApp ni se realiza ningún cobro.']").replace("import { pago } from '../modulos/pedidos';\n",''));
guardar(inicio,leer(inicio).replace(/^(---\r?\n)[^]*?import Base/, "$1import estante from '../assets/estante.svg?url';\nimport Base").replace(/<section class="portada[^]*?<\/section>/, `<section class="portada px-margen" aria-labelledby="nombre">
      <div>
        <p class="etiqueta">Catálogo de prueba · Bogotá</p>
        <h1 id="nombre" class="text-titulo">{negocio.nombre}</h1>
        <p class="pt-5 text-guia">Un lugar para las especias. Más espacio para tender.</p>
        <p class="pt-3">Envío gratis y pago contra entrega. Esta demostración no recibe compras reales.</p>
        <a class="boton mt-8" href="#productos">Explorar el catálogo</a>
      </div>
      <div class="bodegon" aria-hidden="true">
        <img src={estante} width="540" height="360" alt="" />
      </div>
    </section>`).replace('grid-template-columns: repeat(auto-fill','grid-template-columns: repeat(auto-fit')
  .replace('padding-top: clamp(3rem, 12vh, 8rem);',`
    display:grid; grid-template-columns: 1fr 1fr; align-items:center; gap:2rem;
    background:var(--foreground); color:var(--background);
    padding-block:clamp(2rem,5vw,5rem); margin-top:1rem;
  }
  .portada h1 {font-size:clamp(2.6rem,6vw,6rem);line-height:1}
  .etiqueta {color:var(--accent);font-weight:700;margin-bottom:1rem}
  .portada .boton {background:var(--accent);color:var(--foreground)}
  .bodegon img {width:100%;max-width:540px;margin:auto}
  .cuadro {border-radius:1.5rem}
  @media(max-width:760px){
    .portada{grid-template-columns:1fr}
    .bodegon img{max-width:310px}`));
const frasco = (x,y,c) => `<g transform="translate(${x} ${y})"><rect width="60" height="92" rx="14" fill="#faf8f2"/><rect x="6" y="30" width="48" height="56" rx="9" fill="${c}"/><rect x="3" y="-5" width="54" height="18" rx="6" fill="#142847"/><circle cx="30" cy="53" r="13" fill="#faf8f2"/></g>`;
const especiero = `<ellipse cx="270" cy="273" rx="180" ry="36" fill="#142847"/><ellipse cx="270" cy="260" rx="180" ry="36" fill="#789ce8"/>`+
  ['#ff9954','#8baa65','#ca5540','#f5c348'].map((c,i)=>frasco(126+i*76,i===0||i===3?165:182,c)).join('');
const tendedero = `<path d="M90 110H450V145H90Z" fill="#142847"/><path d="M100 122L150 230H390L440 122M120 165H420M138 202H402" fill="none" stroke="#234695" stroke-width="12" stroke-linejoin="round"/><path d="M160 158H270V305H160Z" fill="#ff9954"/><path d="M285 193H372V285H285Z" fill="#789ce8"/><path d="M160 278H270M285 259H372" stroke="#faf8f2" stroke-width="10"/>`;
const svg = (arte, alto, fondo) => `<svg xmlns="http://www.w3.org/2000/svg" width="540" height="${alto}" viewBox="0 0 540 ${alto}"><rect width="540" height="${alto}" rx="36" fill="${fondo}"/><g transform="translate(0 ${(alto-360)/2})">${arte}</g></svg>`;
guardar('assets/estante.svg',svg('<circle cx="270" cy="180" r="148" fill="#ffbd76"/>'+especiero,360,'#234695'));
for (const [id,arte] of Object.entries({especiero,tendedero})) {
  guardar('assets/productos/'+id+'.svg',svg(arte,540,'#e6ebf4'));
  const archivo = 'content/productos/'+id+'.md';
  const alt = id === 'especiero' ? 'Ilustración de cuatro frascos en una base giratoria' : 'Ilustración de un tendedero de pared con dos toallas';
  guardar(archivo, leer(archivo).replace(/alt: "[^"]*"/, 'alt: "'+alt+'"'));
}
