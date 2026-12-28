// La hoja para imprimir: la lista de empaque, con los lotes, y el rótulo del envío.
import { delAlcohol, delFrio } from '../../../data/textos';
import { ESTADOS } from '../../../modulos/pedidos';
import { celularLegible, cuando } from '../api';
import { llevaAlcohol, type Detalle, type InventarioDelPedido, type Linea } from './comunes';

/** El lote que va en la hoja de empaque: el que salió o, si todavía no sale, el sugerido. */
function loteDeEmpaque(inv: InventarioDelPedido | null, l: Linea): string {
  if (!inv) return '';
  const salidas = inv.movimientos.filter((m) => m.tipo === 'salida' && m.slug === l.slug && m.etiqueta === l.presentacion && m.lote);
  if (salidas.length) return salidas.map((m) => `${m.lote} (${m.cantidad})`).join(', ');
  const s = inv.sugeridos.find((x) => x.slug === l.slug && x.etiqueta === l.presentacion);
  return s ? s.porciones.map((x) => `${x.lote ?? 'sin lote'} (${x.cantidad})`).join(', ') : '';
}

/** Una hoja para imprimir: la lista de empaque con el rótulo del envío. */
export function imprimirEmpaque(p: Detalle) {
  const e = (s: unknown) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
  const html = `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Pedido ${e(p.numero)}</title>
<style>body{font:15px/1.45 system-ui,sans-serif;margin:2rem;color:#000}h1{font-size:1.4rem;margin:0 0 .25rem}table{border-collapse:collapse;width:100%;margin:1rem 0}
td,th{border:1px solid #999;padding:.4rem .5rem;text-align:left}.rotulo{border:3px solid #000;padding:1rem 1.25rem;margin-top:2rem;font-size:1.15rem}
.rotulo strong{font-size:1.4rem}.caja{display:inline-block;width:1.1rem;height:1.1rem;border:2px solid #000;vertical-align:middle}</style></head><body>
<h1>Pedido ${e(p.numero)}</h1><p>${e(cuando(p.creado))} · ${e(ESTADOS[p.estado].nombre)}</p>
<table><thead><tr><th>Listo</th><th>Cantidad</th><th>Producto</th><th>Presentación</th><th>Lote</th></tr></thead><tbody>
${p.lineas.map((l) => `<tr><td><span class="caja"></span></td><td>${e(l.cantidad)}</td><td>${e(l.nombre)}${l.conservacion === 'congelado' ? ' (congelado)' : ''}</td><td>${e(l.presentacion)}</td><td>${e(loteDeEmpaque(p.inventario, l))}</td></tr>`).join('')}
</tbody></table>
${p.envio ? `<p>Envío: ${e(p.envio.empresa)}. ${e(p.envio.entrega)}.${p.envio.termos ? ` ${e(delFrio.empaque(p.envio.termos))}.` : ''}</p>` : ''}
${llevaAlcohol(p) ? `<p><strong>${e(delAlcohol.alEmpacar.titulo)}</strong> ${e(delAlcohol.alEmpacar.nota)}</p>` : ''}
<div class="rotulo"><p>Para: <strong>${e(p.nombre)}</strong></p><p>${e(p.direccion ?? '')}</p><p>${e(p.municipio)}, ${e(p.departamento)}</p>
<p>Celular: ${e(celularLegible(p.celular))}</p>${p.indicaciones ? `<p>${e(p.indicaciones)}</p>` : ''}${p.guia ? `<p>Guía: ${e(p.transportadora ?? '')} ${e(p.guia)}</p>` : ''}</div>
<script>print()</script></body></html>`;
  const url = URL.createObjectURL(new Blob([html], { type: 'text/html' }));
  window.open(url, '_blank', 'noopener');
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
