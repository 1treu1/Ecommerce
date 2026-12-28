// Lo que ve el cliente con el enlace de seguimiento (/pedido/estado/#n=…&c=…). El número y el código van
// después de #, así que no quedan en los registros de ningún servidor: se mandan en el cuerpo de un POST.
import { useEffect, useRef, useState } from 'react';
import { agregar, type Linea, type ProductoCatalogo } from '../../modulos/carrito';
import { cop, enlaceWhatsApp } from '../../modulos/base';
import { $carrito } from '../../modulos/carrito/navegador';
import { pago } from '../../modulos/pedidos';
import { negocio } from '../../negocio';

interface Estado {
  numero: string;
  creado: number;
  estado: string;
  estadoNombre: string;
  estadoTexto: string;
  historial: { t: number; estado: string; nombre: string }[];
  lineas: { slug: string; nombre: string; presentacion: string; cantidad: number; precio: number }[];
  subtotal: number;
  valorEnvio: number;
  total: number;
  envio: { empresa: string; entrega: string; estimada: boolean; diasMin: number; diasMax: number } | null;
  municipio: string;
  departamento: string;
  transportadora: string | null;
  guia: string | null;
  puedeCancelar: boolean;
  pidioCancelar: boolean;
}

const CAMINO = [
  ['nuevo', 'Recibido'],
  ['confirmado', 'Confirmado'],
  ['pagado', 'Pagado'],
  ['preparacion', 'En preparación'],
  ['enviado', 'Enviado'],
  ['entregado', 'Entregado'],
] as const;

/** Sin pago antes del envío (solo contra entrega) no hay paso «Pagado»; tampoco si el pedido siguió sin pasar por él. */
function caminoDe(estado: string, cuando: Record<string, number>) {
  const siguio = ['preparacion', 'enviado', 'entregado'].includes(estado) && !cuando.pagado;
  return !pago.pagaAntes || siguio ? CAMINO.filter(([e]) => e !== 'pagado') : CAMINO;
}

const escribirnos = (texto: string) => enlaceWhatsApp(negocio.whatsapp, texto);
const fecha = (t: number) => new Date(t).toLocaleString('es-CO', { timeZone: 'America/Bogota', dateStyle: 'medium', timeStyle: 'short' });

function leerEnlace() {
  const p = new URLSearchParams(location.hash.slice(1));
  return { n: p.get('n') ?? '', c: p.get('c') ?? '' };
}

export default function SeguirPedido() {
  const [datos, setDatos] = useState<Estado | null>(null);
  const [error, setError] = useState('');
  const [cancelando, setCancelando] = useState(false);
  const [motivo, setMotivo] = useState('');
  const [aviso, setAviso] = useState('');
  const titulo = useRef<HTMLHeadingElement>(null);

  const cargar = () => {
    const { n, c } = leerEnlace();
    if (!n || !c) {
      setError('Este enlace no trae el número del pedido. Ábrelo desde el mensaje de WhatsApp de tu pedido.');
      return;
    }
    fetch('/api/pedidos/estado', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ n, c }) })
      .then(async (r) => {
        const j = await r.json();
        if (!r.ok) throw new Error(j.error ?? 'No pudimos traer el pedido.');
        setDatos(j);
        setError('');
      })
      .catch((e) => setError(e.message || 'No pudimos traer el pedido. Revisa tu conexión.'));
  };

  useEffect(() => {
    cargar();
    addEventListener('hashchange', cargar);
    return () => removeEventListener('hashchange', cargar);
  }, []);

  const pedirCancelar = async () => {
    const { n, c } = leerEnlace();
    const r = await fetch('/api/pedidos/estado/cancelar', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ n, c, motivo }),
    }).catch(() => null);
    const j = r ? await r.json().catch(() => ({})) : {};
    if (!r?.ok) {
      setAviso(j.error ?? 'No se pudo enviar. Escríbenos por WhatsApp.');
      return;
    }
    setCancelando(false);
    setAviso('Recibimos tu solicitud de cancelación. Te escribimos por WhatsApp para confirmarla.');
    cargar();
  };

  if (error) {
    return (
      <div className="flex max-w-[40rem] flex-col items-start gap-5">
        <h1 className="text-titulo">Tu pedido</h1>
        <p className="text-guia leading-snug" role="alert">
          {error}
        </p>
        <a className="boton" href={escribirnos('Hola, quiero saber cómo va mi pedido.')}>
          Preguntar por WhatsApp
        </a>
      </div>
    );
  }
  if (!datos) return <p className="text-guia">Buscando tu pedido…</p>;

  const fuera = datos.estado === 'cancelado' || datos.estado === 'devuelto';
  const cuando = Object.fromEntries(datos.historial.map((h) => [h.estado, h.t]));
  const camino = caminoDe(datos.estado, cuando);
  const paso = camino.findIndex(([e]) => e === datos.estado);

  return (
    <div className="flex max-w-[46rem] flex-col gap-10">
      <section className="flex flex-col gap-4" aria-labelledby="estado">
        <p className="text-chico">
          Pedido {datos.numero} · hecho el {fecha(datos.creado)}
        </p>
        <h1 id="estado" ref={titulo} className="text-titulo">
          {datos.estadoNombre}
        </h1>
        <p className="text-guia leading-snug">{datos.estadoTexto}</p>
        {datos.pidioCancelar && !fuera && (
          <p className="border-l-4 border-primary pl-3 font-semibold">Pediste cancelar este pedido. Te confirmamos por WhatsApp.</p>
        )}
        {aviso && (
          <p role="status" className="bg-accent p-3 text-accent-foreground">
            {aviso}
          </p>
        )}
        {datos.guia && (
          <p>
            <strong>Guía de envío:</strong> {datos.transportadora ? `${datos.transportadora}, ` : ''}
            {datos.guia}
          </p>
        )}
      </section>

      {!fuera && (
        <ol className="camino flex flex-col gap-0" aria-label="Cómo va el pedido">
          {camino.map(([e, nombre], i) => {
            const hecho = i <= paso;
            return (
              <li key={e} className="flex items-start gap-3 pb-4" aria-current={i === paso ? 'step' : undefined}>
                <span
                  aria-hidden="true"
                  className={`mt-1 size-4 shrink-0 rounded-full border-2 ${hecho ? 'border-primary bg-primary' : 'border-muted-foreground bg-card'}`}
                />
                <span className={hecho ? 'font-semibold' : 'text-muted-foreground'}>
                  {nombre}
                  {cuando[e] ? <span className="block text-chico font-normal">{fecha(cuando[e])}</span> : null}
                  <span className="sr-only">{hecho ? ' (hecho)' : ' (pendiente)'}</span>
                </span>
              </li>
            );
          })}
        </ol>
      )}

      <section className="flex flex-col gap-3 bg-card p-5" aria-labelledby="resumen">
        <h2 id="resumen" className="font-semibold">
          Lo que pediste
        </h2>
        <ul className="flex flex-col gap-1">
          {datos.lineas.map((l) => (
            <li key={l.slug + l.presentacion}>
              {l.cantidad} × {l.nombre}, {l.presentacion}: {cop(l.precio * l.cantidad)}
            </li>
          ))}
          <li>
            Envío a {datos.municipio}, {datos.departamento}: {datos.valorEnvio ? cop(datos.valorEnvio) : 'sin costo'}
            {datos.envio?.estimada ? ' (estimado)' : ''}
            {datos.envio ? `. ${datos.envio.empresa}. ${datos.envio.entrega}.` : ''}
          </li>
        </ul>
        <p className="font-semibold">Total: {cop(datos.total)}</p>
      </section>

      <div className="flex flex-wrap gap-3 print:hidden">
        <a className="boton boton-whatsapp" href={escribirnos(`Hola, tengo una pregunta sobre mi pedido ${datos.numero}.`)}>
          Escribirnos por WhatsApp
        </a>
        <button type="button" className="boton bg-secondary text-foreground" onClick={() => window.print()}>
          Imprimir o guardar en PDF
        </button>
        <button type="button" className="boton bg-secondary text-foreground" onClick={() => repetir(datos.lineas)}>
          Pedir lo mismo otra vez
        </button>
        {datos.puedeCancelar && !cancelando && (
          <button type="button" className="boton bg-secondary text-foreground" onClick={() => setCancelando(true)}>
            Pedir que lo cancelen
          </button>
        )}
      </div>

      {cancelando && (
        <form
          className="flex flex-col gap-3 border-l-4 border-primary pl-4 print:hidden"
          onSubmit={(e) => {
            e.preventDefault();
            pedirCancelar();
          }}
        >
          <label htmlFor="motivo" className="font-semibold">
            ¿Por qué lo quieres cancelar? (opcional)
          </label>
          <textarea id="motivo" className="campo-texto" rows={3} maxLength={300} value={motivo} onChange={(e) => setMotivo(e.target.value)} />
          <p className="text-chico">Si ya pagaste, te devolvemos el dinero como dice la política de cambios.</p>
          <div className="flex flex-wrap gap-3">
            <button type="submit" className="boton">
              Enviar la solicitud
            </button>
            <button type="button" className="boton bg-secondary text-foreground" onClick={() => setCancelando(false)}>
              No, seguir con el pedido
            </button>
          </div>
        </form>
      )}

      <p className="text-chico print:hidden">
        <a className="enlace" href="/politicas/cambios/">
          Cambios, devoluciones y retracto
        </a>{' '}
        ·{' '}
        <a className="enlace" href="/reclamos/">
          Peticiones, quejas y reclamos
        </a>
      </p>
    </div>
  );
}

/**
 * Pone en el carrito lo de este pedido con los precios de hoy y lleva a /pedido/. Lo agotado se queda por
 * fuera; la página del pedido vuelve a revisar todo antes de enviarlo.
 */
async function repetir(lineas: Estado['lineas']) {
  let catalogo: ProductoCatalogo[] = [];
  try {
    catalogo = await (await fetch('/catalogo.json')).json();
  } catch {
    // sin conexión no hay precios de hoy: se abre la tienda
  }
  let carrito = $carrito.get();
  for (const l of lineas) {
    const producto = catalogo.find((p) => p.slug === l.slug && p.disponible);
    const p = producto?.presentaciones.find((x) => x.etiqueta === l.presentacion);
    if (!producto || !p) continue;
    const nueva: Linea = {
      slug: producto.slug,
      presentacion: p.etiqueta,
      cantidad: l.cantidad,
      nombre: producto.nombre,
      foto: producto.foto,
      fondo: producto.fondo,
      precio: p.precio,
      pesoGramos: p.pesoGramos,
      conservacion: producto.conservacion,
      soloMayores: producto.soloMayores,
    };
    carrito = agregar(carrito, nueva);
  }
  $carrito.set(carrito);
  location.href = carrito.length ? '/pedido/' : '/';
}
