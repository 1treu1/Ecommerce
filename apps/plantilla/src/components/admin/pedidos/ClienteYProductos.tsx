// Quién pidió y qué pidió, con lo que el inventario dice de cada línea.
import { cop } from '../../../modulos/base';
import { saludar } from '../../../modulos/pedidos';
import { negocio } from '../../../negocio';
import { celularLegible, whatsappA } from '../api';
import { llevaAlcohol, type Detalle, type InventarioDelPedido, type Linea } from './comunes';
import { imprimirEmpaque } from './empaque';

const VERBOS_INVENTARIO = { reserva: 'Apartado', liberacion: 'Liberado', salida: 'Salió', devolucion: 'Volvió' } as const;

/** Lo que el inventario dice de una línea: «Apartado 2 · Salió 2 (lote L-12)» o el lote sugerido. */
function inventarioDeLinea(inv: InventarioDelPedido | null, l: Linea): string {
  if (!inv) return '';
  const propios = inv.movimientos.filter((m) => m.slug === l.slug && m.etiqueta === l.presentacion);
  const hechos = propios.map((m) => `${VERBOS_INVENTARIO[m.tipo]} ${m.cantidad}${m.lote ? ` (lote ${m.lote})` : ''}`);
  const sugerido = inv.sugeridos.find((s) => s.slug === l.slug && s.etiqueta === l.presentacion);
  if (sugerido) hechos.push(`Sacar de: ${sugerido.porciones.map((x) => `${x.lote ?? 'sin lote'} (${x.cantidad})`).join(', ')}`);
  return hechos.join(' · ');
}

export const Cliente = ({ p, alCopiar }: { p: Detalle; alCopiar: () => void }) => (
  <section className="tarjeta" aria-labelledby="cliente">
    <h3 id="cliente">Cliente</h3>
    {p.anonimizado ? (
      <p className="nota">Los datos de este cliente se anonimizaron.</p>
    ) : (
      <dl className="datos-pedido">
        <dt>Nombre</dt>
        <dd>{p.nombre}</dd>
        <dt>Celular</dt>
        <dd>
          <a href={whatsappA(p.celular, saludar(p.nombre, `pedido ${p.numero}`))} target="_blank" rel="noopener">
            {celularLegible(p.celular)}
          </a>
        </dd>
        {p.direccion && (
          <>
            <dt>Dirección</dt>
            <dd>{p.direccion}</dd>
          </>
        )}
        <dt>Municipio</dt>
        <dd>
          {p.municipio}, {p.departamento}
        </dd>
        {p.indicaciones && (
          <>
            <dt>Indicaciones</dt>
            <dd>{p.indicaciones}</dd>
          </>
        )}
        {negocio.modulos.promociones && (
          <>
            <dt>Promociones</dt>
            <dd>{p.promociones ? 'Sí quiere recibirlas' : 'No'}</dd>
          </>
        )}
        {llevaAlcohol(p) && (
          <>
            <dt>Mayor de edad</dt>
            <dd>{p.mayor_de_edad ? 'Lo confirmó' : 'No lo confirmó'}</dd>
          </>
        )}
      </dl>
    )}
    <p className="nota">
      Enlace de seguimiento del cliente:{' '}
      <button type="button" className="enlace-boton" onClick={() => navigator.clipboard?.writeText(p.enlace).then(() => alCopiar())}>
        copiar
      </button>
    </p>
  </section>
);

export const Productos = ({ p }: { p: Detalle }) => (
  <section className="tarjeta" aria-labelledby="productos-pedido">
    <h3 id="productos-pedido">Lo que pidió</h3>
    <table className="lista">
      <tbody>
        {p.lineas.map((l) => (
          <tr key={l.slug + l.presentacion}>
            <th scope="row" className="nombre">
              {l.cantidad} × {l.nombre}, {l.presentacion}
              {inventarioDeLinea(p.inventario, l) && <small>{inventarioDeLinea(p.inventario, l)}</small>}
            </th>
            <td className="num">{cop(l.precio * l.cantidad)}</td>
          </tr>
        ))}
        <tr>
          <th scope="row" className="nombre">
            Envío{p.envio?.estimada ? ' (estimado)' : ''}: {p.envio ? `${p.envio.empresa}. ${p.envio.entrega}` : '—'}
          </th>
          <td className="num">{cop(p.valor_envio)}</td>
        </tr>
        <tr>
          <th scope="row">
            <strong>Total</strong>
          </th>
          <td className="num">
            <strong>{cop(p.total)}</strong>
          </td>
        </tr>
      </tbody>
    </table>
    {p.total_cliente !== null && p.total_cliente !== p.total && <p className="nota">El cliente vio {cop(p.total_cliente)}.</p>}
    <button type="button" className="boton-suave" onClick={() => imprimirEmpaque(p)}>
      Imprimir lista de empaque y rótulo
    </button>
  </section>
);
