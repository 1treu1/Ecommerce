# Spec 003: la plantilla que arma tiendas

> Fase 1 · **Aprobada el 2026-12-16**, con dos decisiones tuyas: el pedido mínimo no va en la plantilla, y un producto sin su permiso se puede pedir (decisiones 12 y 15).
> Sale de [04-prompt-plantilla.md](../../04-prompt-plantilla.md) y de lo que se encontró en [inventario.md](inventario.md). Las claves como A1 o B2 son los arreglos del inventario.
> Dice **qué** hace la plantilla y **por qué**. El **cómo** está en [plan.md](plan.md), y el avance, en [tasks.md](tasks.md).

## En corto

- **Una tienda nueva = ficha + productos + fotos + diseño.** Lo demás ya viene hecho y probado: pedidos, panel, equipo, legal, buscadores y publicación.
- **Un comando la arma** (`npm run nueva-tienda`), la revisa y, si le dices que sí, la publica en modo de prueba.
- **La IA hace solo tres cosas:** adaptar el diseño, redactar con datos reales y construir lo que la plantilla no tenga.
- **La tienda no cambia de estado a escondidas.** Si algo falta, la publicación se detiene y dice qué.
- **Un producto sin su permiso se puede pedir, pero no sale en Google,** y la lista «Qué falta» lo recuerda.

## Para quién es

| Quién | Qué quiere | Se cumple cuando |
|---|---|---|
| **Tú** | Armar una tienda sin volver a programar | Con la ficha lista, un comando la deja en prueba en menos de 30 minutos |
| **La IA** | Saber qué hacer y qué no volver a escribir | No escribe nada del servidor si la tienda no pide algo nuevo |
| **El dueño de la tienda** | Saber qué le falta para vender | El panel le muestra la lista, y es la misma que detiene la publicación |
| **El equipo** | Entrar con su cuenta desde el primer día | Cuentas, roles y permisos funcionan sin configurar nada más |
| **El cliente final** | Que se respeten sus datos y sus derechos | Desde el primer pedido queda la prueba de lo que aceptó, hay PQR con plazos y los datos se borran a tiempo |

## 1. Cómo queda el proyecto

```
Ecommerce/
  package.json                  npm run nueva-tienda · npm run comparar
  apps/
    tienda/                     el demo publicado (Cuarto Útil). No se toca
    plantilla/                  la tienda base: núcleo, ficha de ejemplo y un diseño neutro
  herramientas/nueva-tienda/    el generador, los modelos de documentos y sus pruebas
```

Cada tienda nueva queda en su propia carpeta, al lado de Ecommerce, con su propio historial de git:

```
<slug>/
  CLAUDE.md  README.md  02-constitucion.md
  documentos/                   matriz legal, manual de datos, cuestionario, imágenes, Google
  apps/<slug>/                  la tienda, con las carpetas de la constitución
```

- **R1.** El núcleo es el de camucamu: sus 13 módulos, su servidor y su panel. La prueba de arquitectura pasa sin pendientes en la plantilla y en cada tienda.
- **R2.** `apps/plantilla` funciona sola. Su ficha de ejemplo tiene un producto por cada regla: por unidades, con tallas, congelado y con alcohol. Como son de muestra, nunca puede salir de prueba.
- **R3.** Las pruebas usan siempre esa ficha, no la de la tienda. Así pasan igual en todas (E1). Aparte, con la ficha de cada tienda se prueba un pedido completo a su propia ciudad y a otra.
- **R4.** Cada tienda guarda de qué commit de la plantilla salió. `npm run comparar -- ../<slug>` muestra en qué archivos del núcleo difieren, para llevar y traer mejoras. No hay paquete que publicar ni actualizaciones automáticas.

## 2. La ficha

Es lo único que se escribe en cada tienda. Son los mismos archivos de camucamu, más uno para la marca:

| Archivo | Qué lleva |
|---|---|
| `src/negocio.ts` | La tienda, quién vende, el estado, los pagos, los permisos, los interruptores y las reglas: de dónde sale, el frío y el inventario |
| `src/data/envios.ts` | Las zonas, los servicios y sus tarifas |
| `src/data/textos.ts` | Las frases que nombran lo que se vende |
| `src/data/marca.ts` | **Nuevo.** Colores y letras, una sola vez. De aquí salen la página, el panel, la entrada, la imagen para compartir y el ícono (C2) |
| `src/data/creditos.ts` | Las fotos de otros, con su licencia |
| `src/content/productos/` | Un archivo por producto |

**Un dato que falta hace una de dos cosas:** **frena** el cambio de estado, o solo **avisa**. Si avisa, la tienda sigue y el dato queda en la lista «Qué falta».

### La tienda y quién vende

| Dato | Regla | Si falta |
|---|---|---|
| `slug` | Minúsculas, números y guiones. Nombra el Worker, la base, las fotos y lo que guarda el navegador. No se cambia después | No se crea la tienda |
| `nombre` y `descripcion` | La descripción, de 155 letras como mucho | No se crea la tienda |
| `buscadores` | La marca que cierra los títulos y el título del inicio | No se crea la tienda |
| `estado` | `prueba`, `vendiendo` o `abierta` | Queda en `prueba` |
| `whatsapp` | 57 y 10 números. También es el teléfono del vendedor, si no da otro | Frena «vendiendo» |
| `vendedor` | Tipo (persona, sociedad o sin ánimo de lucro), nombre, NIT, dirección, ciudad y correo, como en el RUT o la Cámara de Comercio | Frena «vendiendo» |
| `pagos` | Cómo se paga: `acordado` por WhatsApp, `contra-entrega` o los dos. Y con qué medios (A5) | La forma frena «vendiendo». Los medios avisan |
| `dominio` | Con `https://` y sin barra al final. Mientras no haya, la tienda vive en la dirección gratis de Cloudflare | Frena «abierta» |
| `vendedor.notificaciones` | Dirección y correo para notificaciones judiciales, si son otros | Avisa |
| `datosPersonales` | La persona o el área que responde por los datos, y su correo | Avisa. Mientras tanto responde el vendedor |
| `impuestos` | Si cobra IVA, si factura y si pasa de 100.000 UVT en activos | Avisa |
| `revisionLegal` | Qué abogado leyó los textos y qué día | Avisa |
| `fuentes` | De cada dato delicado: de dónde salió y en qué fecha. Si dos fuentes no coinciden, van las dos | Avisa |

Con el inventario encendido, la ficha dice también si usa lotes y vencimiento, desde cuántas unidades avisa y si la tienda muestra «Últimas unidades».

### Los productos

| Atributo | Valores | Si no se dice | Qué enciende |
|---|---|---|---|
| `presentaciones` | Contenido en `g`, `ml` o `unidad`; nombre opcional («6 cajas», «Talla M»); precio; peso con empaque | Obligatorio | El selector, el carrito, el envío y el inventario (A1) |
| `conservacion` | `seco`, `congelado`, `alcohol` | Obligatorio | Cómo viaja. De aquí salen los valores de abajo, para que la ficha de camucamu no cambie |
| `permiso` | `no-necesita`, `por-confirmar` o uno de la lista de permisos | Obligatorio | Si sale en Google y en los catálogos (A4) |
| `soloMayores` | Sí o no | Sí, si es alcohol | La casilla de los 18 años. Queda fuera del catálogo de Meta |
| `retracto` | Sí, o por qué no: perecedero, hecho a la medida o de uso personal | No, si es congelado | La página del producto, la política de cambios y los datos para Google (C5) |
| `marca` y `codigoDeBarras` | Texto | La tienda, y sin código | El catálogo de Meta y Google (C3) |

Se quedan como están `nombre`, `resumen`, `descripcion` (de 110 a 160 letras, para Google), `fotos`, `ficha`, `disponible` y `muestra`. En qué sección sale cada producto es cosa del diseño.

### Los permisos

Van en una lista, porque un permiso puede cubrir varios productos. De cada uno: entidad, número, a nombre de quién está, hasta cuándo vale, **qué productos y tamaños cubre**, y su respaldo (el documento, o quién lo confirmó y qué día).

- **R5.** Si un producto o un tamaño no está cubierto, lo dice una vez y decide el cliente. La tienda no corrige el dato sola.
- **R6.** El panel avisa 90, 30 y 7 días antes de que un permiso venza. Vencido cuenta como no tenerlo: se puede pedir, pero sale de Google.
- **R7.** El generador pregunta, producto por producto, si necesita permiso, y dice cuáles suelen necesitarlo: comida, bebidas, cosméticos, aseo y medicamentos. No lo decide él.

### El envío

- **R8.** No hay pedido mínimo: era una regla de la pulpa de camucamu (A3). Si otra tienda lo pide, se construye entonces.
- **R9.** El domicilio llega también a la ciudad de donde sale, si el servicio tiene tarifa para ella (A2).
- **R10.** El envío gratis o de precio fijo es una tarifa, no un caso aparte.
- **R11.** El frío solo se pide si hay algo congelado. Los aeropuertos, solo si algún servicio entrega en aeropuerto (C6).

### Cómo se valida

- **R12.** Un solo esquema revisa la ficha en todas partes: el generador, la construcción y las pruebas. Vive en un módulo nuevo, `ficha`, que no se descarga en el navegador.
- **R13.** Los mensajes dicen el dato, el archivo y qué escribir: «Falta el NIT del vendedor. Escríbelo en `src/negocio.ts`, en `vendedor.nit`».
- **R14.** Del mismo esquema sale el cuestionario para el cliente, en palabras de todos los días y con las 9 cosas que se piden desde el primer día.
- **R15.** También revisa que el texto se lea sobre su fondo: contraste de 4,5 a 1 o más.
- **R16.** Lo que falta se escribe «por confirmar». Nunca se llena con un dato inventado.

## 3. El contrato entre el diseño y el núcleo

Para que haya poco que recordar, **el diseño no escribe las marcas que lee el servidor: usa piezas que ya las traen.**

| Pieza del núcleo | Qué hace | Marca que lleva por dentro | Si falta |
|---|---|---|---|
| Base de la página | Título, descripción, imagen para compartir, aviso de prueba, carrito y medición | `canonical` y `noindex` | Google ve mal la página y no se cuentan las visitas |
| Precio | «Desde $…» de hoy | `data-desde` | La tarjeta se queda con el precio viejo |
| Lista de precios | Todos los tamaños, con el precio de hoy | `data-lista-precios` | Lo mismo, en la página del producto |
| Elegir presentación | Tamaño, cantidad y «Agregar» | `data-producto` | No se puede comprar |
| Galería | Las fotos de la ficha y las del panel | `data-galeria` | No salen las fotos que sube el equipo |
| Datos para Google | El producto, con su precio de hoy | JSON-LD con el `Product` solo y el `sku` arriba | Google ve el precio viejo |
| Botón del carrito | Lo abre y dice cuántos llevas | `data-carrito` y `data-carrito-cuenta` | El carrito queda escondido |
| Política | Texto con versión | `data-documento`, `data-version` y `<!--fin-documento-->` | No queda prueba de lo que aceptó el cliente |
| Quién vende | Vendedor, políticas, PQR y enlace a la SIC | Ninguna | No cumple la Ley 1480, artículo 50 |

**Quién pone cada página:**

| Las pone el diseño | Las trae el núcleo, con los colores del diseño |
|---|---|
| Inicio, producto, encabezado, pie y, si hay fuentes, «Nosotros» | Pedido, seguimiento, PQR, políticas, versiones, 404, panel y los archivos para buscadores y catálogos |

**Lo que el diseño entrega en `marca.ts`:** 14 colores con nombre de papel (fondo, texto, principal, acento…), la letra de los títulos, la del texto y el margen. Los nombres son los que ya usan el panel y las islas.

- **R17.** `npm run revisar-diseno` lee la tienda construida y dice, página por página, qué le falta. Revisa las piezas de arriba, un solo título principal, descripciones, textos de las fotos, datos para Google, que no haya un precio escrito por fuera de su pieza y **que no se nombre a otra tienda**.
- **R18.** El diseño puede llegar como HTML o Figma. La IA anota qué páginas trae, qué módulos usa y **qué pide que no existe**. Eso último se conversa antes de construirlo, y lo que se construya vuelve a la plantilla.
- **R19.** Las direcciones son iguales en todas las tiendas: `/producto/<slug>/`, `/pedido/`, `/politicas/…`, `/reclamos/`, `/admin/`, `/catalogo.json`, `/catalogo.xml` y `/llms.txt`.
- **R20.** «Agregó al carrito» e «hizo el pedido» se miden dentro de las piezas. El diseño no mide nada.

## 4. Los módulos y sus interruptores

| Cuándo está | Módulos |
|---|---|
| **Siempre** | Catálogo, carrito, envíos, pedidos por WhatsApp, seguimiento, equipo y actividad, políticas, casillas con su prueba, PQR, datos personales, borrado por plazos, buscadores y videos cortos |
| **Según el producto** | Alcohol (edad, leyendas, tornaguía), frío, permiso y retracto |
| **Con interruptor** | Los de la tabla de abajo |
| **Más adelante,** cuando una tienda lo pida | Pasarela de pago, avisos de pedido nuevo por correo o Telegram, reseñas reales, cuentas de cliente y factura electrónica |

| Interruptor | Nace | Para encenderlo |
|---|---|---|
| `inventario` | Apagado | Nada. El generador lo pregunta |
| `medicion` | Encendido | Nada. No usa cookies |
| `fotosDesdeElPanel` | Encendido, si la cuenta tiene R2 | Activar R2 en Cloudflare |
| `promociones` | Apagado | Que la tienda de verdad vaya a escribir. Si no, es pedir un permiso que no se usa |
| `nosotros` | Apagado | Que cada frase tenga su fuente |
| `anuncios` | Apagado | El aviso de cookies, con «Aceptar» y «Rechazar» iguales. Un ID de Google o Meta solo no carga nada |

**R21. «Apagado no deja rastro»** quiere decir seis cosas, y las seis se prueban (B3, B4):

1. Sus direcciones responden como cualquiera que no existe.
2. Su pestaña no sale en el panel, y su código no se descarga.
3. Los roles no lo nombran.
4. Las páginas, el menú y las políticas no lo mencionan.
5. La tarea de la noche no lo toca.
6. Sus tablas existen, vacías. Así, encenderlo después solo pide publicar.

- **R22.** Las migraciones son las mismas en todas las tiendas, y nunca llevan datos de una.
- **R23.** En contra entrega, el pago se registra al entregar. Los estados del pedido no cambian.

## 5. Los tres estados

| | 1. Prueba | 2. Vendiendo | 3. Abierta |
|---|---|---|---|
| **Pedidos y PQR** | Se ve el mensaje, no se envía. El servidor los marca de prueba y los borra al otro día | Llegan a WhatsApp y se guardan | Igual |
| **Google** | Cerrada: cada página dice `noindex` | Cerrada | Abierta, menos lo privado y el producto que no esté listo |
| **La frena** | Nada. Lo que falte sale «por confirmar» | Vendedor, WhatsApp, forma de pago, una forma de envío y que no haya productos de muestra | Lo anterior, el dominio y al menos un producto listo |

Un producto está **listo** si es real, tiene foto real y tiene su permiso, si lo necesita.

- **R24.** El estado se escribe, no se deduce (B1). Pasar de uno a otro es cambiar una palabra y publicar.
- **R25.** Si al estado le falta algo, no se publica, y el mensaje dice qué. La tienda que está en línea sigue como estaba.
- **R26.** Un producto que no está listo queda él solo fuera de Google. **Nunca se lleva a los demás.**
- **R27.** Un producto que necesita permiso y no lo tiene se puede pedir, pero queda fuera de Google y de los catálogos, y sale en «Qué falta» hasta tenerlo ([decisión 12](#11-decisiones)).
- **R28.** El servidor lee el mismo estado. En prueba, todo pedido es de prueba, diga lo que diga el navegador (B2).
- **R29.** «Qué falta» es una sola lista. Sale al publicar, en el panel y en el cuestionario del cliente.

## 6. Cómo nace una tienda

`npm run nueva-tienda` pregunta los datos, o los lee de un archivo.

**En tu computador,** sin usar internet más que para instalar:

1. Valida la ficha y dice qué falta. Sigue aunque falten datos del vendedor.
2. Copia la plantilla a una carpeta nueva. Si ya existe, para.
3. Escribe la ficha, hace la imagen para compartir y el ícono, y llena los documentos.
4. Instala, revisa los tipos, corre las pruebas, construye y revisa el diseño. Si algo falla, para aquí.
5. Pregunta si guarda el primer commit.

**En Cloudflare,** solo si dices que sí. Antes muestra la cuenta y los nombres que va a crear:

6. Revisa que no exista nada con esos nombres.
7. Crea la base `<slug>-datos` y el depósito de fotos `<slug>-fotos`, y aplica las migraciones.
8. Crea los secretos al azar y los manda directo a Cloudflare, sin mostrarlos. La clave para crear la primera cuenta queda en un archivo que git ignora.
9. Publica en estado «prueba».
10. La revisa en vivo: fuera de Google, el panel pide entrar, cero cookies y un pedido de prueba con su autorización sellada.
11. Te dice la dirección, cómo el dueño crea su cuenta y qué falta para vender.

- **R30.** Si se corta, al correrlo otra vez sigue donde iba. No crea nada dos veces.
- **R31.** Nunca toca un Worker o una base que ya existan, no crea la cuenta del Dueño y no imprime secretos.
- **R32.** Los nombres y el dominio salen de la ficha. El generador los escribe también en la configuración de Cloudflare, y una prueba revisa que digan lo mismo.
- **R33.** Si Cloudflare rechaza algo por el límite del plan gratis, dice cuál. Por eso conviene **una cuenta por dueño**: en una sola caben 5 tiendas.

**Los documentos que trae cada tienda,** ya llenos con la ficha:

| Documento | Para qué |
|---|---|
| README | Operarla: cuentas, emergencia, pedidos, PQR, limpieza y copias |
| Cuestionario | Lo que el cliente tiene que dar |
| Matriz legal y manual de datos | Lo de la sección 7 |
| Imágenes y videos | De quién es cada uno, y los modelos de autorización |
| Fuentes de «Nosotros» | De dónde sale cada frase |
| Guía de Google | Search Console, Merchant Center y Perfil de Empresa, con lo que ya se sabe que preguntan |

## 7. El paquete legal de Colombia

> Es un punto de partida, no asesoría jurídica. **Ninguna tienda debería pasar a «vendiendo» sin que un abogado lea sus textos.** Cada documento lo dice.

Los textos salen de las políticas de camucamu y de su matriz legal: 51 puntos, leídos en el texto vigente el 2026-12-12.

| Documento | Se arma con | Se agrega solo si | Qué revisa el abogado |
|---|---|---|---|
| **Términos** | Vendedor, tipo, WhatsApp, forma y medios de pago | Alcohol, frío | Que las condiciones sirvan para lo que se vende |
| **Datos personales** | Vendedor, quién responde, transportadoras, plazos | Alcohol, promociones, medición, anuncios | Los datos que salen del país (Cloudflare y WhatsApp) y los plazos |
| **Cambios y retracto** | El retracto de cada producto | Perecederos, a la medida, uso personal | Qué producto no tiene retracto, y por qué |
| **Envíos** | Origen, zonas, servicios y tarifas | Frío, alcohol | Los tiempos que se prometen |
| **Cookies** | Lo que guarda el navegador | Alcohol, medición, anuncios | El aviso, si hay anuncios |
| **Aviso y casillas** | Vendedor y para qué se usan los datos | Promociones, edad | El texto exacto: es el que se guarda como prueba |
| **Manual interno de datos** | Vendedor, roles, plazos | Inventario | Quién responde por qué |
| **Autorización de fotos** | Vendedor | Personas, menores | Que se lea antes de que alguien firme |
| **Matriz legal** | La de camucamu, con su fecha | Lo propio del rubro | Lo que cambió desde esa fecha |

**Igual en todas las tiendas,** porque es de ley: los plazos de respuesta (10 y 15 días hábiles), el retracto de 5 días hábiles, la devolución en 15 días calendario, el acuse a más tardar el día calendario siguiente, el radicado de cada PQR y el enlace a la SIC. Los plazos van en un solo archivo, y de ahí los leen las políticas, el panel y la limpieza.

**Además del abogado, en cada tienda:**

- Un **contador** dice si cobra IVA y si factura.
- Si pasa de 100.000 UVT en activos ($5.237.400.000 en 2026), inscribe sus bases de datos ante la SIC.
- **El rubro tiene reglas propias.** La plantilla conoce las de alimentos y alcohol, porque camucamu las tuvo. Las de cosméticos, juguetes o eléctricos hay que investigarlas, con su fuente, antes de vender.

**Las versiones se cuidan solas:**

- **R34.** Cada política tiene fecha y huella. Si el texto cambia y la fecha no, la publicación se detiene. Cambiar la dirección del vendedor también cambia el texto.
- **R35.** El servidor archiva cada versión que se publica, y todas quedan a la vista en «Versiones anteriores». No se usan migraciones para eso (A6).
- **R36.** La matriz dice cuándo se consultó. Si tiene más de 6 meses, el generador pide revisarla.

## 8. La guía para la IA

Cada tienda trae un `CLAUDE.md`, y Ecommerce, una skill `nueva-tienda`. Dicen:

1. **Los pasos,** en orden: ficha, cuestionario, diseño, revisión, capturas y publicación.
2. **Lo que no se escribe otra vez:** servidor, panel, pedidos, cuentas y políticas.
3. **Dónde va cada cosa,** con las tres capas de la constitución.
4. **Las reglas de la primera versión** (punto 19 del prompt): 60 % neutro, 30 % oscuro y 10 % acento; WhatsApp en verde y solo para escribir; todas las fotos con el mismo marco; pie en columnas. Cada cifra se compara con su fuente.
5. **Las trampas** que ya costaron tiempo, y los límites: nada inventado, nadie reconocible sin permiso, no publicar sin preguntar.

## 9. Cómo se comprueba

| Revisión | Cuándo | ¿Ya existe? |
|---|---|---|
| Tipos, lógica, servidor en una base local y arquitectura | Siempre | Sí, en camucamu |
| Cada rol contra cada ruta del panel | Siempre | Sí |
| Un pedido completo, con su autorización sellada | Siempre, y también con la ficha de la tienda | Sí, con la de camucamu |
| La limpieza con datos viejos, también con más de 100 filas | Siempre | Sí |
| El inventario, también con dos confirmaciones a la vez | Siempre, con la ficha de ejemplo | Sí |
| Cero cookies en la parte pública | Antes de publicar | Sí, hay que volverla general |
| La ficha, el estado y los permisos | Al construir | No |
| Las piezas del diseño, y que no se nombre a otra tienda | Al construir | No |
| Que ninguna política cambie sin subir su fecha | Al construir | No |
| Títulos, descripciones y datos para Google | Al construir | En parte |
| Que lo apagado no deje rastro | Siempre, con todo apagado | En parte |
| Capturas a 360, 768 y 1440 px, y desbordes | Antes de mostrar | No |
| Lighthouse en celular | Antes de publicar | A mano |

## 10. Criterios de aceptación

| Criterio | Cómo se mide |
|---|---|
| Con la ficha lista, una tienda queda en prueba en menos de **30 minutos** de máquina | El generador anota cuánto tardó cada paso. Hoy, en este computador, las pruebas tardan 81 segundos y construir, 6 |
| Si no pide nada nuevo, **la IA no escribe nada del servidor** | `npm run comparar` sale sin diferencias. Se reportan los tokens |
| **Los organizadores del ensayo pasan completos** | Se repite el ensayo del inventario: cero palabras de camucamu, cero pruebas rotas y Bogotá entrega en Bogotá |
| **Camucamu se vuelve a armar y sale igual** | Se compara `dist` archivo por archivo, y el servidor con las grabaciones. Las únicas diferencias son las de una lista escrita, cada una con su razón: entre ellas, el pedido mínimo |
| De prueba a vendiendo y a abierta, **solo con la ficha** | Una prueba cambia la palabra y revisa pedidos, Google y mensajes |
| **Legal desde el primer pedido:** autorización sellada, PQR con plazos, limpieza y políticas con versión | La revisión en vivo del paso 10 |
| **Sin permiso no se puede hacer nada,** ni llamando al API | Cada rol contra cada ruta, en la plantilla y en cada tienda |
| **Lo apagado no deja rastro** | Las seis cosas de R21, con todo apagado |
| **Inventario:** no se aparta más de lo que hay, cada movimiento dice quién, cuándo y por qué, y lo agotado se ve solo en la tienda y en los catálogos | Sus pruebas, también con dos confirmaciones a la vez |
| **Arquitectura:** ni los módulos, ni el servidor, ni el panel nombran una tienda o un producto | La prueba de arquitectura, sin pendientes |
| **Diseño:** la primera versión cumple las reglas del punto 19 | Capturas de cada página a 360, 768 y 1440 px |
| Cero cookies en la parte pública | El inventario de cookies |
| Celular: **95 o más en rendimiento y 100 en accesibilidad** | Lighthouse, repetido |
| Nada inventado | Lo que falta dice «por confirmar», y lo delicado, su fuente |

## 11. Decisiones

Son las recomendaciones del prompt.

| # | Tema | Queda |
|---|---|---|
| 1 | Cómo se reparten | Una copia por tienda, en la cuenta de Cloudflare de su dueño |
| 2 | Qué diseños primero | HTML y Figma |
| 3 | Pagos | Acordado por WhatsApp o contra entrega. La pasarela, después |
| 4 | El demo | `apps/tienda` sigue publicado. Se reemplaza cuando una tienda generada lo supere, y con tu permiso |
| 5 | Cómo entra el equipo | Cuentas propias con clave y código del celular |
| 6 | Avisos de pedido nuevo | Solo WhatsApp. El módulo se hace cuando una tienda lo pida |
| 7 | Países | Solo Colombia |
| 8 | Inventario | Apagado al nacer. Aparta al confirmar, descuenta al enviar y no muestra cantidades |
| 9 | Constitución | La 1.2.0, igual en los dos proyectos |
| 10 | Reseñas | Después, y solo reales |

**Lo que cambia frente al prompt:**

| # | El prompt dice | Queda | Por qué |
|---|---|---|---|
| 11 | En prueba y vendiendo, `robots.txt` cerrado | Abierto siempre. Lo que no debe salir dice `noindex` | Cerrado, Google no puede leer el `noindex`. El mismo prompt lo explica en su punto 24 |
| 12 | Un producto sin su permiso se puede pedir | Igual que el prompt. Queda fuera de Google, y la ficha anota quién decidió venderlo así y qué día | **Lo decidiste tú.** Se anota porque la constitución, en su principio I, no deja «vender réplicas o productos sin permiso», y porque vender comida o licor sin permiso sanitario puede traer sanciones |
| 13 | Las políticas viejas se archivan con una migración | Se archivan solas | La migración de camucamu se le pegó a la tienda del ensayo |
| 14 | Comparar camucamu archivo por archivo | Igual, con una lista de diferencias permitidas | Algunos arreglos cambian textos a propósito |
| 15 | El pedido mínimo por distancia es un módulo | No va en la plantilla | **Lo decidiste tú:** era especial de camucamu |

## 12. Las fases que siguen

| Fase | Qué se hace | Está lista cuando |
|---|---|---|
| 2 | `plan.md` y `tasks.md` | Los apruebas |
| 3 | El núcleo pasa a `apps/plantilla`, con la ficha de ejemplo y el diseño neutro | Responde igual que camucamu en las grabaciones |
| 4 | Los arreglos A, B y C, cada uno con su prueba | Los organizadores se pueden vender |
| 5 | Ficha validada, estados, permisos y políticas | Las políticas de camucamu salen iguales desde su ficha |
| 6 | Piezas del diseño, verificador e interruptores | Lo apagado no deja rastro |
| 7 | Generador, documentos y guía para la IA | Un comando deja una tienda en prueba |
| 8 | Las dos pruebas finales: volver a armar camucamu, y armar los organizadores con otro diseño, contra entrega y sin inventario | Se cumplen los criterios, con tiempo y tokens medidos |

Cada fase termina con las pruebas en verde y algo que puedas ver. Nada se publica sin preguntarte, y agrocamucamu.com no cambia en ninguna.

El núcleo sale del commit `cf96dde` de Ecommerce-camucamu, que es lo que está publicado.

## Fuera de esta spec

Una plataforma con muchas tiendas, el hub (`specs/001`), otros países, varias bodegas, Mercado Libre y los videos con IA (`05-prompt-videos.md`).
