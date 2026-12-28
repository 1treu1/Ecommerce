# {{nombre}}

{{descripcion}}

Esta carpeta es la tienda. La página, el panel y el servidor están en `apps/{{slug}}/`; los documentos, en `documentos/`. Salió de la plantilla el {{hoy}}, y `plantilla.json` dice de qué versión. Lo propio de la tienda es su ficha: `src/negocio.ts`, `src/data/` y `src/content/productos/`, dentro de `apps/{{slug}}/`. Lo demás es el núcleo, igual en todas las tiendas.

## En qué estado está

| Estado | Pedidos y PQR | Google |
|---|---|---|
| `prueba` | Se ve todo, pero no se envían: el servidor los marca de prueba y los borra solos | Fuera: cada página dice `noindex` |
| `vendiendo` | Llegan al WhatsApp de la tienda y se guardan | Fuera |
| `abierta` | Igual | Adentro, menos lo privado y los productos que no estén listos |

La tienda nace en `prueba`, con una franja arriba que lo avisa. Para cambiar de estado se cambia `estado` en `apps/{{slug}}/src/negocio.ts` y se publica. Si le falta algo, no se publica y el mensaje dice qué; la tienda en línea sigue como estaba. Un producto está **listo** si es real, tiene foto real (un dibujo no cuenta) y tiene su permiso, si lo necesita. El que no está listo se puede pedir, pero queda él solo fuera de Google.

**Lo que falta para recibir pedidos («vendiendo»)**, al {{hoy}}:

{{falta-vender}}

La lista al día está en el panel, en «Qué falta». Lo que falta para salir en Google, y lo que se hace fuera de la página, está en [la guía de Google](documentos/guia-google.md).

## Quién vende

La ley pide mostrar estos datos en todo momento (Ley 1480 de 2011, art. 50): salen en el pie de cada página. Se cambian en `src/negocio.ts`.

| Dato | Hoy |
|---|---|
| Vendedor | {{vendedor-nombre}} ({{vendedor-tipo}}), {{vendedor-documento}} |
| Dirección | {{vendedor-direccion}}, {{vendedor-ciudad}} |
| Correo y WhatsApp | {{vendedor-correo}} · {{whatsapp}} |
| Instagram | {{instagram}} |
| Responde por los datos personales | {{responsable-datos}} ({{correo-datos}}) |
| Pago | {{formas-de-pago}}. Medios: {{medios-de-pago}} |
| Los pedidos salen de | {{municipio}}, {{departamento}} |

Los textos legales son un punto de partida, no asesoría jurídica. Antes de vender, un abogado los lee ([la matriz legal](documentos/matriz-legal.md)) y un contador dice si cobra IVA y si factura. Lo que el vendedor tiene que mandar está en [el cuestionario](documentos/cuestionario.md).
{{#no rubro-conocido}}
Si lo que vende tiene reglas propias (cosméticos, juguetes, aparatos eléctricos…), hay que investigarlas, con su fuente, antes de vender: la plantilla solo conoce las de alimentos y alcohol.
{{/no}}

## Lo que vende

{{tabla-productos}}
{{#si con-permisos}}

Los permisos, en `expediente.permisos` de `src/negocio.ts`:

{{tabla-permisos}}

El panel avisa 90, 30 y 7 días antes de que uno venza. Vencido cuenta como no tenerlo: el producto se puede pedir, pero sale de Google y del catálogo, sin esperar a publicar.
{{/si}}
{{#si alcohol}}

Lo que lleva alcohol pide confirmar los 18 años, lleva las leyendas de ley y no sale en el catálogo (`/catalogo.xml`), que es el mismo para Meta y Google.
{{/si}}

## Comandos

Desde `apps/{{slug}}`, después de `npm install`:

| Comando | Qué hace |
|---|---|
| `npm run dev` | Abre la tienda en tu computador, casi siempre en http://localhost:4321. El panel y los pedidos piden el Worker (ver «Probar el panel en tu computador») |
| `npm test` | Las pruebas del núcleo: la lógica, el servidor con una base local y la arquitectura. Usan una ficha de ejemplo, así que pasan igual en todas las tiendas |
| `npm run build` | Revisa los tipos, la ficha y el diseño, y arma la página en `dist`. Con la tienda abierta, hace el mapa del sitio |
| `npm run probar-tienda` | Un pedido completo con los productos y los envíos de esta tienda, y los nombres de Cloudflare. Va después de `npm run build` |
| `npm run fechar` | Pone la fecha de hoy a las políticas cuyo texto cambió |
| `npm run cookies -- <dirección>` | Lo que la tienda guarda en el navegador. No debe haber cookies |
| `npm run publicar` | Pruebas, construcción, el pedido de esta tienda y, si todo pasa, la sube a Cloudflare |

Para el diseño: `npm run preview` (lo que quedó en `dist`), `npm run revisar-diseno` (qué le falta a cada página), `npm run capturas -- http://localhost:4321` (cada página a 360, 768 y 1440 px) y `npm run imagenes` (la imagen para compartir y el ícono; si hay logo, se cambian a mano).

## Publicarla

Vive en {{direccion-web}}. Quien entra por `http` o por `www` llega a la dirección segura y sin `www`. En la cuenta de Cloudflare del dueño tiene:

| Nombre | Para qué |
|---|---|
| Worker `{{worker}}` | La tienda: páginas, panel, pedidos y la limpieza de cada noche (cron `0 8 * * *`, las 3 a. m. de Colombia) |
| Base D1 `{{base}}` | Lo que guarda: pedidos, lo que aceptó cada cliente, PQR, el equipo, los precios del panel, el inventario y las visitas |
{{#si fotos-desde-el-panel}}
| Depósito R2 `{{fotos}}` | Las fotos que se suben desde el panel |
{{/si}}
| Secreto `CLAVE_ADMIN` | La clave de arranque: crea la primera cuenta y sirve en una emergencia. Está en `apps/{{slug}}/CLAVE-ADMIN.txt`, que git no guarda |
| Secretos `FIRMA_ADMIN` y `SELLO` | Firman el paso al código del celular y sellan lo que acepta cada cliente. **`SELLO` no se cambia**: los sellos guardados dejarían de cuadrar |

Para publicar un cambio, desde `apps/{{slug}}`:

```bash
npx wrangler login                                  # la primera vez, con la cuenta del dueño
npx wrangler d1 migrations apply {{base}} --remote  # solo si llegó una migración nueva
npm run publicar
```

Se detiene si una prueba falla, si a la ficha le falta algo para su estado o si cambió el texto de una política sin su fecha (corre `npm run fechar`). Las migraciones solo agregan: los pedidos en curso no se rompen. Un secreto se cambia con `npx wrangler secret put NOMBRE`, que pide el valor: no lo escribas en el comando.
{{#no hay-dominio}}

**Poner el dominio.** Sin dominio propio la tienda vende, pero no sale en Google. El dominio tiene que estar en la misma cuenta de Cloudflare. En `src/negocio.ts`, `dominio: 'https://tu-dominio.com'`, sin barra al final. En `wrangler.jsonc`, `"workers_dev": false` y `"routes": [{ "pattern": "tu-dominio.com", "custom_domain": true }, { "pattern": "www.tu-dominio.com", "custom_domain": true }]`. Luego `npm run publicar`: una prueba revisa que los dos digan lo mismo.
{{/no}}

## El panel

En `/admin/` cada persona entra con su correo, su clave y el código de 6 números de una app de autenticación en su celular (Google Authenticator, Microsoft Authenticator u otra). La sesión dura 12 horas. Cada quien ve solo lo de su rol, y el servidor revisa el permiso de cada acción.

### Las cuentas

- **La primera vez** no hay cuentas: `/admin/` muestra «Crear la primera cuenta». Se crea con la clave de arranque de `apps/{{slug}}/CLAVE-ADMIN.txt`, un nombre, un correo y una clave de 10 caracteres o más; luego se escanea el código QR con la app. Esa es la cuenta del **Dueño**, y la crea él: el generador no la crea. Desde ahí, la clave de arranque ya no abre nada. No la mandes por WhatsApp ni por correo.
- **Invitar a alguien:** Equipo → «Invitar a alguien». Sale un enlace que dura 72 horas; mándaselo, y la persona pone su clave y escanea su QR.
- **Los roles:**
  - **Dueño:** todo, incluido el equipo y «Qué falta».
  - **Ventas:** pedidos, pagos, clientes, PQR y solicitudes de datos.
  - **Bodega:** los pedidos confirmados: preparación, envío con guía y entrega.
  - **Solo lectura:** las ventas en cifras, sin datos de clientes.
- **Precios, agotados y fotos** los cambian el Dueño y quien tenga marcado «Cambia productos» en Equipo.
- **Quitar el acceso** cierra la sesión de esa persona de inmediato. Siempre queda al menos un Dueño.
- **Si alguien pierde la clave o el celular,** el Dueño toca «Restablecer clave y código» en Equipo y le manda el enlace nuevo.
- **Todo queda anotado** en Equipo → Actividad: quién, cuándo y qué. Muchos intentos fallidos desde una conexión frenan la entrada 15 minutos.

### Si nadie puede entrar

Solo si el único Dueño perdió su clave y su celular. Desde `apps/{{slug}}`, con `npx wrangler login` hecho:

```bash
npx wrangler d1 execute {{base}} --remote --command "UPDATE personas SET activo = 0, correo = correo || '.viejo' WHERE rol = 'dueno'; DELETE FROM sesiones;"
```

Con eso `/admin/` vuelve a mostrar «Crear la primera cuenta», que se abre con la clave de arranque (si ya borraste `CLAVE-ADMIN.txt`, pon una nueva con `npx wrangler secret put CLAVE_ADMIN`). Después de entrar, revisa la Actividad y, si alguien pudo entrar sin permiso, cambia `CLAVE_ADMIN` y `FIRMA_ADMIN`, nunca `SELLO`. Qué hacer ante un incidente: [el manual de datos](documentos/manual-datos.md).

### Pedidos

- **Cómo llegan.** Al tocar el botón de WhatsApp, la página guarda el pedido y abre WhatsApp con el mensaje escrito; si guardarlo falla, WhatsApp se abre igual. El servidor vuelve a calcular precios y envío con los de hoy, y anota un aviso si algo no cuadra.
- **El cliente** recibe un número, un resumen que puede imprimir o guardar en PDF y un enlace para ver cómo va (`/pedido/estado/`). Desde ahí puede pedir que se cancele mientras no haya salido, o pedir lo mismo otra vez.
- **En el panel:** filtros por fechas, estado y producto, y búsqueda. En cada pedido: el estado, el pago, la transportadora y la guía, notas internas, la lista de empaque con el rótulo, el mensaje para el cliente y la prueba de lo que aceptó. Los de prueba no cuentan en las cifras («Ver pedidos de prueba»).
- **El acuse de recibo.** La ley pide confirmarle al cliente, a más tardar el día siguiente, el tiempo de entrega, el precio, el envío y la forma de pago. Es el mensaje de «Confirmado» («Avísale al cliente»), que se manda desde el WhatsApp de la tienda. La lista marca «Acuse pendiente» en los pedidos nuevos de días anteriores.
{{#si contra-entrega}}
- **Contra entrega:** el pago se registra al entregar.
{{/si}}
- **Lo que aceptó el cliente.** Cada casilla (términos, datos y, si aplican, promociones y edad) queda guardada con su texto exacto, la versión de la política, la hora del servidor, la IP y el navegador, con un sello. Desde el panel no se puede cambiar ni borrar. «Descargar la prueba» la baja en un archivo. Las versiones de las políticas se ven en `/politicas/versiones/`.

### PQR y datos personales

`/reclamos/` radica peticiones, quejas, reclamos, reversiones del pago (`PQR-…`) y solicitudes sobre datos (`HD-…`), con fecha, hora y un enlace para ver en qué va. Llegan a Solicitudes, ordenadas por la fecha en que vence la respuesta, en días hábiles: {{dias-pqr}} para una PQR, {{dias-consulta}} para consultar datos y {{dias-reclamo}} para corregirlos o borrarlos.

En **Datos personales** se busca a una persona por su celular: ver lo que la tienda tiene de ella, descargarlo para entregárselo, corregir su nombre o su celular, o anonimizarla. Mientras tenga un reclamo de datos abierto, sale «Reclamo en trámite». Cómo atender cada caso: [el manual de datos](documentos/manual-datos.md).
{{#si promociones}}
Desde ahí también se le quitan las promociones.
{{/si}}

### Productos, precios y fotos

En Productos y precios: si cada producto se puede pedir o está agotado, el precio de hoy de cada presentación y cuáles se acabaron. Al guardar, la tienda lo muestra en menos de un minuto, sin publicar, también en los datos para Google y en el catálogo. Los precios van entre $1.000 y $5.000.000, con un aviso si uno cambia más de 50 % (para los errores de dedo). Quien tenía el precio viejo en el carrito ve el nuevo al llegar al pedido, con un aviso. Cada cambio queda en «Últimos cambios», con quién lo hizo; «Volver a lo de los archivos» lo deshace. El nombre, los textos, los pesos y los productos nuevos van en los archivos y piden publicar.

{{#si fotos-desde-el-panel}}
**Las fotos:** las de los archivos y las subidas desde el panel. Se pueden ordenar, ocultar las de los archivos, subir nuevas y editar o borrar las subidas. Cada foto nueva pide qué se ve, de dónde salió, con qué permiso y la casilla que confirma el derecho a usarla. El panel la achica en el navegador (1600, 800 y 200 px) y le quita los datos ocultos de la cámara; la ficha la muestra en menos de un minuto. La primera es la principal. Cada foto nueva se anota también en [las imágenes](documentos/imagenes.md).
{{/si}}
{{#no fotos-desde-el-panel}}
**Las fotos desde el panel están apagadas:** van en los archivos de cada producto y piden publicar. Para encenderlas: `npx wrangler r2 bucket create {{slug}}-fotos`; en `wrangler.jsonc`, `"r2_buckets": [{ "binding": "FOTOS", "bucket_name": "{{slug}}-fotos" }]`; `modulos.fotosDesdeElPanel: true`, y publicar.
{{/no}}

### Inventario

{{#si inventario}}
Lleva cuántas unidades hay de cada presentación. Lo lleva Bodega, y Ventas lo ve. Una presentación se controla desde su primera entrada o conteo: antes, se vende como siempre.

- **Para empezar,** cuenta lo que hay y regístralo en «Contar o ajustar», o todo junto con «Cargar varias entradas (CSV)». Lo que llega va en «Agregar inventario».
- **Los pedidos lo mueven solos:** confirmar aparta, enviar descuenta y cancelar antes de que salga libera. Un pedido devuelto vuelve al inventario solo si se marca que llegó en buen estado. Si no alcanza, el panel no deja confirmar. En la tienda, lo que se acaba se agota solo, también para Google y el catálogo, y no se muestra cuántas quedan.
- **Mermas y errores:** «Contar o ajustar» → «Merma, daño u otro». Nada se edita ni se borra: un error se corrige con otro movimiento. «¿Quién llevó este lote?» dice qué pedidos salieron con un lote, por si hay que retirarlo.
{{/si}}
{{#no inventario}}
Está apagado: cada producto se agota a mano, en Productos y precios. Para encenderlo, `modulos.inventario: true` en `src/negocio.ts` y publicar.
{{/no}}

### Visitas

{{#si medicion}}
La pestaña Visitas, que ven todos menos Bodega, dice cuántas hubo, de qué ciudad (aproximada), a qué hora, qué páginas, de dónde llegan, con qué aparato, qué botones tocan, el camino hasta el pedido y un mapa de calor. Se cuentan sin cookies y sin guardar la IP, y se borran a los 400 días. La política de datos lo explica y tiene el botón para no ser medido. Edad y género no se miden: una página no los sabe.
{{/si}}
{{#no medicion}}
La medición propia está apagada: la tienda no cuenta visitas. Se enciende con `modulos.medicion: true` y publicar; no usa cookies.
{{/no}}
{{#si anuncios}}
Los anuncios están encendidos: Google Tag Manager solo carga si la persona acepta en el aviso de cookies, que tiene «Aceptar» y «Rechazar» iguales.
{{/si}}

### Lo que se borra solo

Cada noche, a las 3 a. m. de Colombia, la tienda borra o deja sin datos de la persona lo que cumplió su plazo, cierra las sesiones vencidas y archiva la versión publicada de cada política. Los plazos están en `src/modulos/legal/plazos.ts`, que también leen la política de datos y el panel: no se cambian sin un abogado.

| Se borra | Días |
|---|---|
| Pedidos y PQR de prueba, con lo que movieron del inventario | {{dias-prueba}} |
| Pedidos que nadie confirmó | {{dias-sin-confirmar}} |

| Queda sin datos de la persona | Años |
|---|---|
| Pedidos cancelados, desde que se cancelaron | {{anos-cancelado}} |
| Ventas, desde su último movimiento | {{anos-venta}} |
| PQR y solicitudes de datos, desde que se respondieron, si ya no están ligadas a una venta guardada | {{anos-solicitud}} |
| Actividad del panel (esta se borra) | {{anos-actividad}} |
{{#si promociones}}
| Retiros de promociones hechos desde el panel | {{anos-retiro}} |
{{/si}}

### Copias y recuperación

- **Lo borrado sigue hasta {{dias-copias}} días** en las copias de recuperación de D1 (Time Travel). Para volver a un momento anterior: `npx wrangler d1 time-travel info {{base}}` y luego `npx wrangler d1 time-travel restore {{base}} --timestamp=<fecha ISO>`. Lo que pasó después se pierde, también los pedidos nuevos.
- **Una copia completa:** `npx wrangler d1 export {{base}} --remote --output=copia.sql`. Tiene datos personales: guárdala con acceso restringido, nunca en el repositorio, y bórrala con los mismos plazos.

### Probar el panel en tu computador

Crea `apps/{{slug}}/.dev.vars` con `CLAVE_ADMIN=...`, `FIRMA_ADMIN=...` y `SELLO=...` inventados, nunca los de verdad (git no lo guarda). Luego `npx wrangler d1 migrations apply {{base}} --local`, `npm run build` y `npx wrangler dev`. Las fotos van a un R2 local. Para probar la limpieza: `npx wrangler dev --test-scheduled` y abre `/__scheduled?cron=0+8+*+*+*`.

## Cambiar la tienda

### Agregar o cambiar un producto

Cada producto es un archivo en `apps/{{slug}}/src/content/productos/`, y su nombre es la dirección: `mochila.md` queda en `/producto/mochila/`.

```md
---
nombre: Con las palabras que la gente busca en Google
resumen: Una o dos frases, de 140 letras como mucho
descripcion: Lo que Google muestra bajo el título, de 110 a 160 letras
presentaciones: # unidad es g, ml o unidad; el peso va en gramos, con el empaque
  - { contenido: 1, unidad: unidad, precio: 45000, peso: 700 }
conservacion: seco # seco, congelado o alcohol
permiso: no-necesita # no-necesita, por-confirmar o el id de un permiso de expediente.permisos
fotos: # la primera foto real (no un dibujo) es la que ven Google y el catálogo
  - { src: ../../assets/productos/mochila/1.jpg, alt: Qué se ve en la foto }
ficha: { Medidas: Lo que la gente pregunta antes de comprar }
---

La descripción larga, en párrafos cortos. Sin promesas de salud.
```

Otros campos: `retracto` (`true`, o por qué no: `perecedero`, `a-la-medida` o `uso-personal`), `soloMayores`, `marca`, `codigoDeBarras`, `disponible: false` y `ventaSinPermiso` (quién decidió venderlo sin su permiso y qué día). Un agotado o un precio nuevo, mejor desde el panel, que no pide publicar. Las fotos nuevas se anotan en [las imágenes](documentos/imagenes.md).

### Cambiar los envíos

En `apps/{{slug}}/src/data/envios.ts`: `zonas` son grupos de departamentos, por los dos primeros números de su código DIVIPOLA (`local` es el municipio de donde sale), y `servicios`, cada forma de envío con una tarifa por zona: un valor base que cubre los primeros kilos, lo que cuesta cada kilo de más y los días hábiles. El envío gratis es una tarifa en 0. De dónde sale el pedido es `origen`, en `src/negocio.ts`.
{{#si congelado}}
El frío también está ahí, en `frio`: kilos por termo, precio del termo, lo que pesa vacío y las horas que aguanta. Las rutas que tardan más no se ofrecen.
{{/si}}
Las frases que nombran lo que se vende están en `src/data/textos.ts`.

### Un dato, una política o un módulo

Los datos de la tienda y del vendedor están en `src/negocio.ts`; las políticas, en `src/pages/politicas/`. Si un cambio toca el texto de una política (la dirección del vendedor, por ejemplo), la construcción se detiene hasta que corras `npm run fechar`: así la política queda con su fecha, los pedidos nuevos guardan el texto nuevo y la versión anterior sigue a la vista.

Los módulos se encienden o se apagan en `modulos`, en `src/negocio.ts`, y se publica. Lo apagado no deja rastro, y sus tablas ya existen. `inventario` y `medicion` no piden nada más; `fotosDesdeElPanel` pide el depósito R2; `promociones`, que de verdad se vayan a escribir; `nosotros`, párrafos con su fuente en `src/data/nosotros.ts` ([las fuentes](documentos/fuentes-nosotros.md)), y `anuncios`, el ID de Google Tag Manager en `medicion.googleTagManager`, con su aviso de cookies.
