// Precios y disponibilidad de cada producto, en vivo. Lee y guarda en /admin/api/productos (src/modulos/catalogo/servidor/productos);
// el Worker aplica lo guardado a cada página de la tienda (…/servidor/paginas), sin volver a publicar.
// Nombres, textos, fotos, pesos y productos nuevos siguen en src/content/productos.
import { useEffect, useState } from 'react';
import { negocio } from '../../../negocio';
import { cuando } from '../api';
import { Ficha, type Fila, type Respuesta } from './Ficha';

interface Cambio {
  t: number;
  slug: string;
  texto: string;
  nombre?: string | null;
}
interface Datos {
  productos: Fila[];
  cambios: Cambio[];
}

export function EditarProductos({ puedeCambiar = true }: { puedeCambiar?: boolean }) {
  const [datos, setDatos] = useState<Datos | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let vivo = true;
    fetch('/admin/api/productos', { cache: 'no-store' })
      .then(async (r) => {
        if (r.status === 401) return location.reload();
        const j = await r.json();
        if (!r.ok) throw new Error(j.detalle ?? j.error ?? `Error ${r.status}`);
        if (vivo) setDatos(j);
      })
      .catch((e) => vivo && setError(String(e?.message ?? e)));
    return () => {
      vivo = false;
    };
  }, []);

  /** Lo que devuelve el Worker al guardar: el producto como quedó y, si cambió algo, una línea por cambio. */
  const alGuardar = (slug: string, r: Respuesta) =>
    setDatos((d) => {
      if (!d) return d;
      const t = r.actualizado ?? Date.now();
      return {
        productos: d.productos.map((f) => (f.base.slug === slug ? { ...f, ajuste: r.ajuste, hoy: r.hoy, actualizado: r.actualizado } : f)),
        cambios: [...r.cambios.map((texto) => ({ t, slug, texto })), ...d.cambios].slice(0, 40),
      };
    });

  if (error)
    return (
      <p className="aviso" role="alert">
        No se pudieron leer los productos: {error}
      </p>
    );
  if (!datos) return <p className="nota">Cargando…</p>;

  const nombres = Object.fromEntries(datos.productos.map((f) => [f.base.slug, f.base.nombre]));
  return (
    <div className="productos">
      <p className="nota intro-productos">
        {puedeCambiar
          ? `Aquí cambias los precios, lo que está agotado${negocio.modulos.fotosDesdeElPanel ? ' y las fotos de cada ficha' : ''}. Al guardar, la tienda lo muestra en menos de un minuto, sin volver a publicar. Los carritos que ya tenían el precio viejo se corrigen solos al hacer el pedido, con un aviso para el cliente.`
          : 'Los precios y lo agotado de hoy. Tu rol los ve pero no los cambia: para eso, pídele al Dueño el permiso de productos.'}
      </p>
      {datos.productos.map((f) => (
        <Ficha key={f.base.slug} fila={f} puedeCambiar={puedeCambiar} onGuardado={(r) => alGuardar(f.base.slug, r)} />
      ))}
      <section className="tarjeta historial" aria-labelledby="titulo-historial">
        <h2 id="titulo-historial">Últimos cambios</h2>
        {datos.cambios.length ? (
          <ol>
            {agrupar(datos.cambios).map((g) => (
              <li key={`${g.t}-${g.slug}`}>
                <time dateTime={new Date(g.t).toISOString()}>{cuando(g.t)}</time>
                <strong>{nombres[g.slug] ?? g.slug}</strong>
                <span>
                  {g.textos.join(' · ')}
                  {g.nombre ? ` (${g.nombre})` : ''}
                </span>
              </li>
            ))}
          </ol>
        ) : (
          <p className="vacio">Todavía no hay cambios: la tienda muestra lo de los archivos.</p>
        )}
      </section>
      <section className="tarjeta nota-final" aria-labelledby="titulo-archivos">
        <h2 id="titulo-archivos">Lo que no se cambia aquí</h2>
        <p>
          El nombre, los textos, los pesos para el envío y los productos nuevos están en los archivos de la tienda (<code>src/content/productos</code>). Después
          de cambiarlos hay que volver a publicar con <code>npm run publicar</code>. Lo que guardes aquí sigue valiendo encima de lo que digan los archivos,
          hasta que uses «Volver a lo de los archivos».
        </p>
      </section>
    </div>
  );
}

/** Las líneas del mismo guardado van juntas. */
function agrupar(cambios: Cambio[]) {
  const grupos: { t: number; slug: string; textos: string[]; nombre?: string | null }[] = [];
  for (const c of cambios) {
    const ultimo = grupos.at(-1);
    if (ultimo && ultimo.t === c.t && ultimo.slug === c.slug) ultimo.textos.push(c.texto);
    else grupos.push({ t: c.t, slug: c.slug, textos: [c.texto], nombre: c.nombre });
  }
  return grupos;
}
