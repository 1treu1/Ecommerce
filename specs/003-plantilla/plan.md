# Plan 003: cómo se hace la plantilla

> Fase 2 · 2026-12-16. Dice **cómo** se cumple lo que pide [spec.md](spec.md). Las claves R son de la spec y las claves A, B, C y E, del [inventario](inventario.md). El avance está en [tasks.md](tasks.md).

## En corto

- **Se parte de lo que ya funciona.** Se copia camucamu entero y se comprueba que quedó igual. Solo entonces se empieza a cambiar, de a poco y con las pruebas en verde.
- **La tienda de muestra vive con las pruebas** (`pruebas/ficha/`). Las pruebas de todas las tiendas usan esa, así que pasan igual en cualquiera.
- **Un módulo nuevo, `ficha`,** sabe qué datos hay, cuáles faltan y qué frena cada uno. Lo usan la construcción, el panel, el cuestionario y el generador.
- **Nada de camucamu se toca.** El núcleo sale de su commit `cf96dde`, leído de git.

## 1. De dónde sale el código y cómo se sabe que no se dañó

| Paso | Cómo |
|---|---|
| Copiar | `git archive` del commit `cf96dde`. Así no viajan claves, ni la base local, ni nada que git ignore |
| Comprobar la copia | Las 497 pruebas de camucamu pasan en la copia, y el servidor contesta igual, letra por letra, en las grabaciones |
| Cambiar | Un arreglo a la vez, con su prueba. Si la prueba no falla antes del arreglo, no sirve |
| Comparar al final | Las pruebas viejas de camucamu se corren contra el servidor nuevo, armado con la ficha de camucamu (`WORKER=`), y se comparan las respuestas |

Las comparaciones se hacen en una carpeta aparte (`D:\ensayo-plantilla`), que se borra al terminar. Ningún programa que borre o escriba corre sobre las carpetas reales.

## 2. La ficha

### Dónde está

| | En la plantilla | En cada tienda |
|---|---|---|
| `pruebas/ficha/` | La tienda de muestra | La misma, sin tocar |
| `src/negocio.ts` y `src/data/` | Una línea: traen la de muestra | Los datos de la tienda |
| `src/content/productos/` | Cuatro productos de muestra | Los de la tienda |

Las pruebas cambian `src/negocio.ts` y `src/data/` por los de `pruebas/ficha/` al cargarlos (E1). Lo hace un complemento de Vitest y otro de esbuild, con la misma lista de archivos. Un segundo grupo de pruebas, `pruebas/mi-tienda.test.ts`, no los cambia: hace un pedido con la ficha de verdad (R3).

### Qué cambia frente a camucamu

| Camucamu | Plantilla | Por qué |
|---|---|---|
| `memoria` | `slug` | Un solo nombre para todo |
| `recibirPedidos` | `estado` | Se escribe, no se deduce (B1) |
| `pedidoMinimo` | No está | Decisión 15 |
| `inventario.activo`, `medicion.propia` | `modulos` | Los seis interruptores juntos |
| `registroSanitario` en el producto | `permiso` en el producto y `permisos` en la ficha | Un permiso cubre varios productos, y vence (A4) |
| `parada` en el producto | `seccion`, `orden` y `fondo`, todos opcionales | La sección es del diseño |
| Colores en 8 archivos | `data/marca.ts` | C2 |

### El módulo `ficha`

| Archivo | Qué hace |
|---|---|
| `esquema.ts` | La forma de la ficha y de un producto (zod). De ahí salen los tipos de `negocio.ts` |
| `falta.ts` | Recibe la ficha y los productos. Devuelve la lista «Qué falta»: el dato, el archivo, qué escribir, la pregunta para el cliente y qué estado frena |
| `contraste.ts` | Si un texto se lee sobre su fondo |
| `permisos.ts` | Qué permiso cubre a cada producto y tamaño, y cuántos días le quedan |

- **Al construir,** un complemento de Astro pide la lista. Si algo frena el estado escrito, la muestra y para ahí. Si solo avisa, la muestra y sigue.
- **En el panel,** la lista llega dentro de la página, que pide entrar. No hay un archivo público que diga qué le falta a la tienda.
- **Al navegador del cliente no llega nada de esto.** La prueba de arquitectura lo revisa.

## 3. Los arreglos

| Clave | Cómo |
|---|---|
| A1 | `unidad` en las presentaciones, y un `nombre` opcional. La etiqueta sale de `nombre` o de la cantidad: «6 unidades». No puede haber dos iguales en un producto |
| A2 | El domicilio llega a toda zona que tenga tarifa, también la `local` |
| A3 | Se borran el mínimo, su cálculo, su isla y sus avisos |
| A4 | Cada producto dice si necesita permiso. Sin él, queda fuera de Google solo ese |
| A5 | Las frases del pago salen de una función, según la ficha. Ninguna página las escribe |
| A6 | La migración `0005` no viaja. El servidor archiva cada versión la noche siguiente de publicarla, y también cuando alguien la acepta |
| A7 | Las cinco políticas se arman por atributos: si no hay alcohol, no se habla de alcohol |
| B1, B2 | `negocio.estado`, leído también por el servidor |
| B3, B4 | Cada módulo entrega sus rutas solo si está encendido. Las pestañas se cargan al abrirlas. Los roles se arman con lo que haya |
| B5 | La dirección se pide si el envío llega a la puerta |
| B6, C1 | Las frases del frío y del alcohol, a `data/textos.ts`, escritas para que sirvan con cualquier producto |
| C2 | `data/marca.ts`. La página recibe los colores como variables y el servidor los lee del mismo archivo |
| C3 | `marca` y `codigoDeBarras` en el producto |
| C4 | El id del catálogo lo arma una sola función, y el servidor usa la misma para encontrarlo. Los de gramos y mililitros quedan como estaban |
| C5 | `retracto` en el producto |
| C6 | Los aeropuertos van con el servicio que los use, en la ficha y con su fuente |
| C7 | `ANALITICA` pasa a llamarse `BASE` |
| C8 | Las medidas del mapa van con el panel |
| E2 | La prueba de arquitectura no cuenta `America/Bogota` ni las palabras comunes |
| E3 | Las pruebas con navegador esperan a que cierre y borran su perfil |

**Un permiso que vence con la tienda publicada** se trata en el servidor: desde ese día, la página del producto sale con `noindex` y el producto desaparece del catálogo, sin volver a publicar (R6).

## 4. Las políticas

- **Se arman** en `src/pages/politicas/`, con la ficha y los productos. Los plazos salen de `legal/plazos.ts`.
- **`src/data/versiones.json`** guarda la fecha y la huella de cada una. La huella no cuenta la línea de la fecha.
- **Al construir** se compara el texto con su huella. Si cambió, para y dice qué comando correr: `npm run fechar`, que pone la fecha de hoy.
- **Mientras la tienda está en prueba** nadie ha aceptado nada, así que `fechar` no sube versiones: solo pone la fecha del día.

## 5. El diseño y sus piezas

- **`src/components/piezas/`**: Precio, ListaPrecios, Galería, DatosParaGoogle, BotónCarrito y QuiénVende. La base de la página y la de las políticas siguen en `src/layouts/`, y elegir presentación sigue siendo una isla.
- **El diseño neutro** de la plantilla usa las piezas y nada más. Sirve para ver que el núcleo funciona, no para vender.
- **`npm run revisar-diseno`** lee `dist` y dice qué falta en cada página (R17). También corre al construir.
- **Para saber si se nombra a otra tienda,** busca las palabras de la tienda de muestra en las páginas de una tienda real.
- **«Nosotros»** lee `src/data/nosotros.ts`. Cada párrafo lleva su fuente, o no pasa la revisión. Apagado, la página no existe.

## 6. El generador

Vive en `herramientas/nueva-tienda/`, en JavaScript sin dependencias propias: usa las de la plantilla.

| Archivo | Qué hace |
|---|---|
| `index.mjs` | Los pasos, en orden, y un archivo con los que ya se hicieron, para seguir donde iba (R30) |
| `preguntas.mjs` | Pregunta en la pantalla, o lee un archivo JSON |
| `ficha.mjs` | Escribe `negocio.ts`, `data/` y los productos |
| `imagenes.mjs` | La imagen para compartir y el ícono, con los colores de la marca |
| `documentos.mjs` | Llena los modelos: README, cuestionario, matriz legal, manual de datos, imágenes, Google |
| `cloudflare.mjs` | Llama a Wrangler. Es el único que sale a internet, y solo después de tu «sí» |
| `comparar.mjs` | Qué archivos del núcleo son distintos entre una tienda y la plantilla |

- **Los secretos** se crean al azar y van a Cloudflare por la entrada del programa, no por un argumento ni por un archivo. Solo la clave para la primera cuenta queda en `CLAVE-ADMIN.txt`, que git ignora.
- **La cuenta de Cloudflare** se muestra antes de crear nada, con los nombres que se van a usar.
- **Para probarlo** sin tocar internet, `cloudflare.mjs` acepta un Wrangler de mentira que anota lo que le piden.

## 7. Lo que no se hace

| Se pensó | Por qué no |
|---|---|
| Un paquete de npm con el núcleo | Obliga a publicarlo y a manejar versiones para dos o tres tiendas. La copia con `comparar` alcanza |
| Una sola base para todas las tiendas | Es la plataforma con muchas tiendas que quedó por fuera |
| Pedir que el cliente escoja entre pagar al recibir o antes | Se acuerda por WhatsApp. Se hace si una tienda lo necesita |
| Cambiar Wrangler por `cf` | La versión fija funciona. Se revisa después |
| Formatear el código viejo de a poco | La plantilla nace formateada una sola vez, al empezar. De ahí en adelante, lo que se toque |

## 8. Riesgos

| Riesgo | Qué se hace |
|---|---|
| Arreglar algo y dañar otra cosa | Una prueba por arreglo, y la comparación con camucamu al final |
| Que el diseño neutro se quede en las tiendas | El verificador avisa si la tienda usa todavía la portada de muestra y no está en prueba |
| Que la ficha pida demasiado | Solo son obligatorios los datos que la ley o la tienda necesitan. Lo demás avisa |
| Que las políticas queden mal armadas en un caso raro | Una prueba las arma con cada combinación: con y sin frío, alcohol, promociones, medición y contra entrega |
| Llenar el disco | Las pruebas con navegador borran lo suyo (E3) |
