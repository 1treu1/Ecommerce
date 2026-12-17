# La tienda

La página donde tus clientes ven los productos y hacen el pedido. El pedido te llega escrito a WhatsApp.

**Ya está en internet: https://ecommer.1treu1.com**, en modo de prueba. Funciona completa, pero no recibe pedidos ni sale en Google hasta que pongas tus datos, tus productos y tus fotos.

## Verla en tu computador

```bash
cd apps/tienda
npm install
npm run dev
```

Abre la dirección que aparece: casi siempre es http://localhost:4321. Cada cambio que guardes se ve de inmediato.

## Lo que debes hacer para vender

1. **Pon tus datos** en [`src/negocio.ts`](src/negocio.ts): nombre, WhatsApp, NIT, costo del envío y días de entrega. Es el único archivo de configuración.
2. **Cambia los productos** de [`src/content/productos`](src/content/productos). Los siete que hay son inventados.
3. **Pon fotos reales.** Los dibujos no sirven para vender: Meta y Google no los reciben.
4. **Lee las cuatro políticas.** Los enlaces están al final de cada página. Son un borrador; un abogado debería revisarlas.
5. **Publica** con `npm run publicar`.

La franja negra de arriba te dice qué falta. Cuando desaparece, la tienda ya recibe pedidos.

## Agregar un producto

Crea un archivo en `src/content/productos`. El nombre del archivo es la dirección: `organizador-gavetas.md` queda en `/producto/organizador-gavetas/`.

```md
---
nombre: Organizador de gavetas
resumen: Ocho compartimentos que se acomodan al tamaño de tu gaveta.
cuarto: cocina            # cocina, ropas, alcoba o bano
orden: 3                  # en qué puesto sale dentro del cuarto
unidad: juego             # cómo se llama uno
unidades: juegos          # cómo se llaman varios
packs:                    # el ahorro se calcula solo
  - { unidades: 1, precio: 89900 }
  - { unidades: 2, precio: 149900 }
fotos:                    # la primera es la principal
  - { src: ../../assets/productos/gavetas.jpg, alt: Gaveta abierta con cubiertos separados }
ficha:
  Medidas: 40 cm de ancho y 30 cm de fondo
  Garantía: 1 año
---

Aquí va la descripción, en párrafos cortos.
```

- **Fotos:** guárdalas en `src/assets/productos`, cuadradas y de 1.200 píxeles o más. La tienda las achica sola.
- **Se agotó:** agrega `disponible: false`.
- **Es de prueba:** agrega `muestra: true`.

## Publicar

La tienda vive en tu cuenta de **Cloudflare**, que no cobra por tenerla en línea. Para publicar un cambio:

```bash
npm run publicar
```

Primero corre las pruebas; si algo falla, no publica. Si te pide entrar a Cloudflare, corre `npx wrangler login`.

- **Para que siempre abra con el candado:** en Cloudflare, abre *1treu1.com → SSL/TLS → Edge Certificates* y prende *Always Use HTTPS*. Aplica para todo el dominio.
- **Para usar otro dominio:** pásalo a tu cuenta de Cloudflare y cámbialo en `src/negocio.ts` y en `wrangler.jsonc`.

## Conectarla con Facebook, Instagram y Google

- **Catálogo:** en el administrador de ventas de Meta, agrega una lista de datos programada con `https://ecommer.1treu1.com/catalogo.xml`. Google Merchant Center recibe la misma dirección. Los precios se actualizan cada vez que publicas.
- **Contar las visitas:** ya lo hace Cloudflare, sin cookies. Las ves en su panel, en *Web Analytics*.
- **Medir los anuncios:** pon tu código `GTM-…` en `src/negocio.ts`. La tienda avisa dos cosas: `add_to_cart` cuando agregan al carrito y `generate_lead` cuando hacen el pedido. Para el píxel, usa la plantilla *Facebook Pixel* de la galería de Tag Manager; un código pegado a mano no carga, por seguridad.

## Comandos

| Comando | Qué hace |
|---|---|
| `npm run dev` | Abre la tienda en tu computador |
| `npm test` | Corre las 36 pruebas |
| `npm run build` | Revisa el código y arma la página en `dist` |
| `npm run preview` | Muestra lo que quedó en `dist` |
| `npm run publicar` | Prueba, arma y publica |

## Cómo está hecha

| Parte | Con qué |
|---|---|
| Páginas | Astro 7: se arman una vez y quedan como archivos |
| Carrito y pedido | React y Base UI, solo donde hacen falta |
| Estilos | Tailwind 4, con los colores en [`src/styles/global.css`](src/styles/global.css) |
| La puerta que se abre | GSAP, solo en pantallas grandes |
| Productos | Archivos `.md`, revisados al construir: si falta un precio, te avisa |
| Alojamiento | Cloudflare |

| Carpeta | Qué tiene |
|---|---|
| `src/negocio.ts` | Tus datos |
| `src/content/productos` | Los productos |
| `src/lib` | Las cuentas: carrito, pedido, fechas de entrega y festivos |
| `src/components` | Las partes de la página |
| `src/pages` | Cada página |

**Los festivos** se calculan solos, así que las fechas de entrega siempre son reales.

**Las fotos** de Bogotá son de colecciones abiertas y el crédito sale al final del inicio. Si cambias una, bórrala de [`src/data/creditos.ts`](src/data/creditos.ts).
