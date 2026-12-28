# Usar esta plantilla

Una tienda nueva no se copia a mano: se arma con el generador, desde Ecommerce.

```
npm run nueva-tienda -- --datos tienda.json
```

Copia esta carpeta (sin la tienda de muestra ni lo que se genera solo), escribe la ficha con los datos de la tienda, llena sus documentos y su `CLAUDE.md`, corre las pruebas y construye. Si dices que sí, la publica en Cloudflare en estado «prueba». La forma del archivo de datos y las opciones están en [`herramientas/nueva-tienda/LEEME.md`](../../herramientas/nueva-tienda/LEEME.md).

## 1. La idea

Antes de tocar el diseño, llena esta frase con algo que solo tenga ese producto:

> En esta página, **[algo del producto]** se vuelve **[la escena que recorre la página]**.

| Tienda      | Lo del producto                    | La escena                                                              |
| ----------- | ---------------------------------- | ---------------------------------------------------------------------- |
| Cuarto Útil | Organizadores para cada cuarto     | La casa en corte; cada cuarto es una sección                           |
| Camu camu   | Del pueblo solo se sale por el río | El río y la casa de la asociación en corte; cada parada es una sección |

Funcionó en otro rubro porque se cambió la escena, no solo los colores.

## 2. Lo que cambia cada tienda

La tienda tiene tres capas (principios XIII y XIV de la constitución). Cada una cambia distinto:

| Capa          | Dónde                                                                                                                                                             | Quién la cambia                                                                                                   |
| ------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| **La ficha**  | `src/negocio.ts`, `src/data/`, `src/content/productos/`, `src/assets/productos/`                                                                                  | El generador la escribe con los datos; después, la tienda                                                         |
| **El diseño** | `src/pages/index.astro`, `src/pages/producto/`, `src/pages/404.astro`, `src/pages/[nosotros].astro`, los componentes sueltos de `src/components/` y `src/styles/` | Cada tienda, con su idea. El de aquí es neutro: sirve para ver que todo funciona, no para vender                  |
| **El núcleo** | `src/modulos/`, `worker/`, `src/components/admin/`, `src/components/islas/`, `src/components/piezas/`, `src/layouts/`, `migrations/`, `pruebas/`, `herramientas/` | Nadie, salvo que la tienda pida algo nuevo. Si sirve para todas, se hace aquí con su prueba y cada tienda lo trae |

`npm run comparar -- ../<slug>` (desde la raíz de Ecommerce) dice en qué archivos del núcleo difiere una tienda de esta plantilla, y quién cambió cada uno.

## 3. Las piezas del diseño

Un diseño nuevo usa las piezas de `src/components/piezas/`: Precio, ListaPrecios, Galeria, ElegirPresentacion, DatosParaGoogle, BotonCarrito y QuienVende. Traen por dentro las marcas que lee el servidor (para cambiar precios, agotar presentaciones y armar los datos para Google). `npm run revisar-diseno` dice qué falta en cada página, y también corre al construir: si falta una pieza, la construcción se detiene.

Las reglas de la primera versión (color, WhatsApp, fotos, pie) y las trampas que ya costaron tiempo están en el `CLAUDE.md` de cada tienda (su modelo: `herramientas/nueva-tienda/modelos/CLAUDE.md`).

## 4. La tienda de muestra

La ficha de aquí (`pruebas/ficha/`) es de una tienda inventada, con un producto por cada regla: por unidades, con tallas, congelado y con alcohol. Las pruebas la usan siempre, así pasan igual en todas las tiendas. Como es de muestra, nunca sale de «prueba».

## 5. Cómo saber que quedó

1. `npm test` (trae la prueba de arquitectura, que busca el nombre de la tienda y de sus productos en el código común) y `npm run build` (incluye `astro check`, también del Worker, y la revisión del diseño), sin errores.
2. `npm run probar-tienda`: un pedido con la ficha de la tienda, a su ciudad y a otra.
3. `npm run capturas`: cada página a 360, 768 y 1440 px, sin nada que se salga. Mirarlas antes de mostrarlas.
4. `npm run cookies -- <dirección>`: cero cookies en la parte pública.
5. Una compra de prueba en celular y en computador, hasta el mensaje de WhatsApp.
6. `npm run comparar` sin diferencias en el núcleo, si la tienda no pidió nada nuevo.
