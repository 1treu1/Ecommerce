# La plantilla de tiendas

El núcleo de las tiendas de Ecommerce: la página, el carrito, el pedido por WhatsApp, el panel con sus cuentas, el inventario, las visitas sin cookies, las PQR, los datos personales y los textos legales de Colombia. Trae una **tienda de muestra** con datos inventados (un vendedor de Manizales que vende un canasto, un delantal, helado y cerveza) para ver que todo funciona.

Esta carpeta no es una tienda y **no se publica**. Cada tienda vive en su propia carpeta, al lado de Ecommerce, con su propio git, y la arma el generador.

## Hacer una tienda

Desde la raíz de Ecommerce:

```bash
npm run nueva-tienda -- --datos tienda.json
```

El generador copia esta carpeta (sin la tienda de muestra), escribe la ficha con los datos, llena el README, la guía para la IA (`CLAUDE.md`) y los documentos de la tienda, instala, corre las pruebas y construye. Solo va a Cloudflare si le dices que sí, y la deja en prueba. La forma del archivo de datos y las opciones están en [`herramientas/nueva-tienda/LEEME.md`](../../herramientas/nueva-tienda/LEEME.md). Cómo darle a la tienda su propia idea y su diseño: [PLANTILLA.md](PLANTILLA.md).

## Verla en tu computador

```bash
npm ci
npm run dev
```

Abre la dirección que aparece: casi siempre es http://localhost:4321. Es la tienda de muestra, en estado «prueba»: los pedidos no llegan a ningún WhatsApp y Google no la muestra.

**Con el panel y los pedidos.** Crea `.dev.vars` con `CLAVE_ADMIN=...`, `FIRMA_ADMIN=...` y `SELLO=...`, inventados (git no lo sube), y luego:

```bash
npx wrangler d1 migrations apply tienda-de-muestra-datos --local
npm run build
npx wrangler dev
```

En `/admin/` sale «Crear la primera cuenta», que se abre con tu `CLAVE_ADMIN`. Las fotos van a un R2 local. Para probar la limpieza de cada noche: `npx wrangler dev --test-scheduled` y abre `/__scheduled?cron=0+8+*+*+*`.

## Comandos

| Comando                                     | Qué hace                                                                                                                                 |
| ------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run dev`                               | Abre la tienda de muestra en tu computador                                                                                               |
| `npm test`                                  | Las pruebas del núcleo: la lógica, el servidor en una base local y la arquitectura                                                       |
| `npm run build`                             | Revisa los tipos (también los del Worker), arma la página en `dist` y revisa el diseño                                                   |
| `npm run preview`                           | Muestra lo que quedó en `dist`                                                                                                           |
| `npm run probar-tienda`                     | Las pruebas con la ficha de la tienda: un pedido completo sobre lo construido y los nombres de Cloudflare. Va después de `npm run build` |
| `npm run revisar-diseno`                    | Dice qué le falta a cada página de `dist`. También corre al construir                                                                    |
| `npm run fechar`                            | Pone la fecha de hoy a las políticas cuyo texto cambió y vuelve a construir                                                              |
| `npm run imagenes`                          | La imagen para compartir y el ícono de la pestaña, con el nombre y los colores de la marca                                               |
| `npm run capturas -- http://localhost:4321` | Cada página a 360, 768 y 1440 px de ancho, en `capturas/`, con aviso si algo se sale por los lados. Primero `npm run preview`            |
| `npm run cookies -- http://localhost:4321`  | Lo que la tienda guarda en el navegador y de dónde carga cosas. Sale con error si encuentra una cookie                                   |
| `npx wrangler dev`                          | La tienda con el Worker, el panel y una base local (después de `npm run build`)                                                          |

`npm run publicar` es para las tiendas. Aquí no se usa.

## Cambiar el núcleo

Un cambio que sirve para todas las tiendas se hace aquí, y cada tienda lo trae.

1. **Aquí, con su prueba.** Lo que dependa de una tienda va en la ficha, no en el código común. Si una tienda puede no quererlo, lleva su interruptor en `negocio.modulos`: lo apagado no deja rastro (ni páginas, ni pestañas, ni frases en las políticas).
2. **`npm test` y `npm run build`.** Mira la tienda de muestra con `npm run preview` y `npm run capturas`.
3. **En cada tienda,** desde la raíz de Ecommerce: `npm run comparar -- ../<slug>`. Dice qué archivos del núcleo difieren y quién los cambió: la plantilla (tráelo a la tienda), la tienda (llévalo aquí si sirve para todas) o los dos. La ficha y el diseño de la tienda no cuentan.
4. **En la tienda,** copia los archivos, corre `npm test`, `npm run build` y `npm run probar-tienda`. Si el cambio trae una migración, súbela antes de publicar: `npx wrangler d1 migrations apply <slug>-datos --remote`. Si cambió el texto de una política, `npm run fechar`. Se publica solo con permiso de su dueño.

## Cómo está hecha

| Parte                     | Con qué                                                                                                                                                                                                                    |
| ------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Páginas                   | Astro 7: se arman una vez y quedan como archivos                                                                                                                                                                           |
| Panel, pedidos y medición | Un Worker de Cloudflare en TypeScript (entra por [`worker/`](worker) y vive en [`src/modulos`](src/modulos)), una base D1 y, si la tienda sube fotos desde el panel, un depósito R2. Las gráficas del panel son SVG a mano |
| Carrito y pedido          | React 19, Base UI y nanostores, solo donde hacen falta                                                                                                                                                                     |
| Estilos                   | Tailwind 4. Los colores, las letras y el margen salen de la marca ([`src/data/marca.ts`](src/data/marca.ts)); los colores llevan los nombres de shadcn/ui                                                                  |
| Letras                    | Las de la marca, de Google Fonts, con las letras de Astro (`fonts` en [`astro.config.mjs`](astro.config.mjs))                                                                                                              |
| Municipios                | Los 1.122, con su código DANE; el navegador los descarga cuando escribes el primero                                                                                                                                        |
| Pruebas                   | Vitest. El Worker corre de verdad, con Miniflare y una base local                                                                                                                                                          |

### Las carpetas

Es la arquitectura de la [constitución](../../02-constitucion.md) (principios XIII y XIV): un **monolito modular**. Un solo programa y una sola base, divididos por dentro en módulos con fronteras claras. Cada tienda tiene tres capas: la ficha, el diseño y el núcleo ([PLANTILLA.md](PLANTILLA.md), sección 2).

```
src/
  negocio.ts                 ficha: los datos de la tienda y sus reglas (estado, vendedor, origen, frío, pagos, módulos)
  data/                      ficha: la marca, los envíos, los textos que nombran los productos, «Nosotros» y los créditos
  content/productos/         ficha: un archivo por producto
  modulos/<módulo>/          una carpeta por capacidad, sin datos de la tienda, con sus pruebas al lado
    index.ts                 puerta: corre en el navegador, en Astro y en el Worker
    navegador.ts             puerta: solo en el navegador (lo que se recuerda entre páginas, los precios de hoy)
    astro.ts                 puerta: solo al construir (lee src/content)
    servidor.ts              puerta: solo en el Worker; nunca llega al navegador
    servidor/
      rutas.ts               HTTP: lee la petición, llama al servicio y arma la respuesta
      servicio.ts            el caso de uso; no conoce la petición ni escribe SQL
      repositorio.ts         lo único que habla con D1 y R2; no decide nada
    datos/                   datos de solo lectura (los municipios)
  components/piezas/         las piezas del diseño: traen por dentro las marcas que lee el servidor
  components/admin/          el panel: una carpeta o un archivo por pestaña
  components/islas/          lo que se mueve en la tienda; pedido/ son las piezas de la página del pedido
  pages/ layouts/ scripts/ styles/ assets/    la página: Astro
worker/                      solo une: index.ts (la entrada), rutas.ts (la tabla) y limpieza.ts (la de cada noche)
migrations/                  las tablas de D1, numeradas; solo se agregan
pruebas/                     de punta a punta, contra el Worker de verdad y una base local con datos inventados
  ficha/                     la ficha de la tienda de muestra
herramientas/                construir, revisar el diseño, fechar las políticas, las imágenes, las cookies y las capturas
```

En la plantilla, `src/negocio.ts` y los archivos de `src/data/` solo traen la ficha de [`pruebas/ficha/`](pruebas/ficha). En una tienda, el generador escribe ahí la suya.

| Módulo                                   | Qué hace                                                                                                                            | Puertas                                   | Tablas de las que es dueño                |
| ---------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------- | ----------------------------------------- |
| [`ficha`](src/modulos/ficha)             | Qué datos tiene una tienda, cómo se escriben, cuáles faltan y qué frena cada uno. No llega al navegador                             | `index`, `servidor`                       | ninguna                                   |
| [`base`](src/modulos/base)               | Pesos, hora de Colombia, festivos, días hábiles y celulares. En el servidor: respuestas, tabla de rutas, sellos y videos por partes | `index`, `servidor`                       | ninguna                                   |
| [`conexiones`](src/modulos/conexiones)   | La huella diaria de una conexión, sin guardar la IP, y el límite de intentos                                                        | `servidor`                                | `sales`, `intentos`                       |
| [`catalogo`](src/modulos/catalogo)       | Precios y agotados del panel, fotos, los productos de `src/content` y las páginas con lo de hoy                                     | `index`, `navegador`, `astro`, `servidor` | `ajustes`, `cambios`, `fotos`, `galerias` |
| [`carrito`](src/modulos/carrito)         | Líneas, pesos y subtotal                                                                                                            | `index`, `navegador`                      | ninguna                                   |
| [`envios`](src/modulos/envios)           | El cotizador: zonas, rutas, frío y aeropuertos                                                                                      | `index`, `navegador`, `datos`             | ninguna                                   |
| [`pedidos`](src/modulos/pedidos)         | El mensaje de WhatsApp, la compra, los pagos, los estados, la gestión y las ventas                                                  | `index`, `servidor`                       | `pedidos`, `pedido_historial`             |
| [`inventario`](src/modulos/inventario)   | Existencias, reservas, lotes y movimientos                                                                                          | `index`, `servidor`                       | `inventario`, `inventario_control`        |
| [`solicitudes`](src/modulos/solicitudes) | Las PQR y las solicitudes sobre datos                                                                                               | `servidor`                                | `solicitudes`, `solicitud_historial`      |
| [`privacidad`](src/modulos/privacidad)   | Lo que la tienda tiene de una persona: verlo, corregirlo y borrarlo                                                                 | `servidor`                                | ninguna                                   |
| [`equipo`](src/modulos/equipo)           | La entrada, las cuentas, los roles, la tabla de rutas del panel y la actividad                                                      | `index`, `servidor`                       | `personas`, `sesiones`, `actividad`       |
| [`legal`](src/modulos/legal)             | Casillas, plazos, leyendas del licor, versiones de las políticas y autorizaciones selladas                                          | `index`, `servidor`                       | `consentimientos`, `textos_legales`       |
| [`seo`](src/modulos/seo)                 | Títulos, JSON-LD, cuándo sale en Google y el catálogo para Meta y Google                                                            | `index`                                   | ninguna                                   |
| [`medicion`](src/modulos/medicion)       | Las visitas, el resumen, el mapa de calor y los eventos del embudo                                                                  | `navegador`, `servidor`                   | `visitas`                                 |

Si un módulo tiene varios temas en el servidor, cada tema lleva su carpeta: en `pedidos/servidor` están `compra`, `gestion`, `ventas` y `limpieza`.

### Las reglas

Las revisa [`src/modulos/arquitectura.test.ts`](src/modulos/arquitectura.test.ts) en cada `npm test`. Si falla, casi nunca se cambia la prueba: se mueve el código a su sitio.

1. El SQL está solo en los `repositorio.ts`.
2. `Request` y `Response` están solo en los `rutas.ts`, en `base` y en `worker/`.
3. Cada capa llama solo a la de abajo: ruta → servicio → repositorio.
4. Cada tabla tiene un solo módulo dueño. Los demás le piden los datos por su puerta. Las consultas que juntan tablas de dos módulos están escritas en la prueba, con su razón.
5. Desde fuera se entra a un módulo solo por su puerta: `import { cop } from '../modulos/base'`, nunca `'../modulos/base/dinero'`. No hay ciclos.
6. `servidor.ts` nunca llega al navegador, e `index.ts` no arrastra Astro, React ni nanostores. La revisión de la ficha y el expediente (permisos, fuentes y cuentas) tampoco llegan al navegador.
7. Cada ruta del panel declara su permiso. Se revisa en un solo lugar, antes de llegar a la ruta.
8. Ningún archivo común (módulos, Worker, panel, islas y scripts) nombra la tienda, sus productos ni su lugar: lo lee de la ficha. El alcohol se reconoce por `conservacion: alcohol`, no por el nombre.
9. Las funciones del servidor tienen 60 líneas como mucho, y las pantallas, 300.

Además:

- **Todo o nada.** El repositorio devuelve sentencias preparadas y el servicio las junta en un solo `db.batch`. Confirmar un pedido y apartar su inventario es un solo lote.
- **Los errores esperados son respuestas.** El servicio devuelve `problema('texto para una persona', 409)`, y la ruta lo entrega con `responderCon`.
- **D1 acepta 100 valores por consulta.** Una lista que puede crecer no va en un `IN (?, ?, …)`: va en una subconsulta.

### Agregar una ruta del panel

1. **La consulta,** en el `repositorio.ts` del módulo dueño de la tabla.
2. **El caso de uso,** en `servicio.ts`: recibe el contexto y los datos, y devuelve datos o un `problema`.
3. **La ruta,** en `rutas.ts`, con su método, su camino y su permiso. `worker/rutas.ts` ya trae las de cada módulo.
4. **La prueba,** en `pruebas/`, y una fila en `pruebas/permisos.test.ts` con los roles que pueden usarla.

### Agregar un módulo

1. Crea `src/modulos/<módulo>/` solo con los archivos que necesita.
2. Si tiene tablas, agrega la migración y anota al dueño en `DUENO_DE`, en la prueba de arquitectura.
3. Si tiene rutas, júntalas en `worker/rutas.ts`. Si borra datos por plazo, en `worker/limpieza.ts`.
4. Lo propio de cada tienda va en la ficha, con un interruptor en `negocio.modulos` si se puede apagar.

### Las pruebas

Hay dos grupos ([`vitest.config.ts`](vitest.config.ts)):

- **«plantilla»** (`npm test`): el núcleo, siempre con la tienda de muestra en vez de la ficha de la tienda. Son las mismas en todas las tiendas y tienen que pasar igual en todas. La lógica tiene sus pruebas al lado del código; `pruebas/` levanta el Worker de verdad con una base local, las migraciones y secretos inventados, y cubre la compra, el panel, los permisos de cada rol, la limpieza, dos cambios a la vez, la tienda sin configurar y con todo apagado. [`pruebas/datos-viejos.test.ts`](pruebas/datos-viejos.test.ts) revisa que sirva lo que ya está guardado: sesiones, claves, autorizaciones selladas y enlaces de los clientes.
- **«tienda»** (`npm run probar-tienda`): con la ficha de verdad. Un pedido completo con los productos de lo construido ([`pruebas/mi-tienda.test.ts`](pruebas/mi-tienda.test.ts)) y que los nombres de Cloudflare sigan al `slug` ([`pruebas/mi-cloudflare.test.ts`](pruebas/mi-cloudflare.test.ts)).

**Antes de mover código sin cambiar lo que hace,** graba cómo responde y compara después. Las dos carpetas deben salir idénticas:

```bash
GRABAR=/tmp/antes npx vitest run pruebas      # antes de empezar
GRABAR=/tmp/despues npx vitest run pruebas    # al terminar
diff -r /tmp/antes /tmp/despues
```

Para las pantallas, [`pruebas/pantallas.test.ts`](pruebas/pantallas.test.ts) recorre el panel y el pedido en un Chrome de verdad y guarda cada paso, para comparar dos versiones de lo construido. No corre con `npm test`:

```bash
PANTALLAS=dist GRABAR_EN=/tmp/pantallas npx vitest run pruebas/pantallas
```

El formato está en [`.prettierrc.json`](.prettierrc.json): comillas simples, 160 columnas y líneas LF. No se reformatea lo que no se toca.

## La tienda de muestra

Su ficha está en [`pruebas/ficha/`](pruebas/ficha), sus productos en [`src/content/productos`](src/content/productos) y sus dibujos en [`src/assets/muestra`](src/assets/muestra). Todo es inventado, también el permiso sanitario, y los productos llevan `muestra: true`. Los cuatro productos cubren los casos que cambian la tienda: dos secos, uno congelado (el envío con frío) y uno con alcohol (la edad y las leyendas).

Las pruebas del núcleo de todas las tiendas usan esta ficha. Si la cambias, corre `npm test` aquí y en las tiendas.
