# Inventario: qué trae camucamu, qué sirve para otra tienda y qué falta

> Fase 0 de la plantilla · 2026-12-16. Sale del código de `Ecommerce-camucamu` (rama `camucamu`, commit `cf96dde`: lo que está publicado hoy) y de `apps/tienda`. No se cambió nada en ninguno de los dos.
> Las rutas son de `Ecommerce-camucamu/apps/camucamu`, salvo que se diga otra cosa. La spec que sale de aquí está en [spec.md](spec.md).

## En corto

- **El 80 % del código de camucamu pasa a la plantilla:** 47 % tal cual y 33 % con un arreglo. El 10 % es solo de camucamu y no viaja.
- **Hoy todavía no sirve para otro rubro.** `PLANTILLA.md` dice que basta con cambiar la ficha, los productos y el diseño. Se probó con una tienda de organizadores y no es así: hay **7 cosas que la bloquean**. La peor: una tienda que sale de Bogotá no podría entregar en Bogotá.
- **Leer el código no bastaba.** Por eso se hizo un ensayo: el código de camucamu con la ficha de otra tienda, en una copia que ya se borró.
- **`apps/tienda` ya no aporta código.** Todo lo que hace está mejor hecho en los módulos de camucamu. Solo tiene dos reglas que camucamu no tiene: vender por paquetes y cobrar contra entrega.

## El ensayo

Una tienda inventada de organizadores que sale de Bogotá: dos productos, sin comida, envío incluido, sin pedido mínimo, sin inventario y con todos los datos del vendedor.

| Qué se probó | Qué pasó | Arreglo |
|---|---|---|
| Productos por unidades («6 cajas») | No pasa el esquema: solo acepta gramos o mililitros | A1 |
| Un cliente de Bogotá pide a domicilio | No le sale ninguna forma de envío. A Soacha, Cali y Medellín sí llega | A2 |
| Sin pedido mínimo | No se puede construir. El servidor responde error 500 a cada pedido | A3 |
| Ficha completa | Sigue en prueba: «Falta poner el registro sanitario de especiero giratorio y tendedero de pared». Las 15 páginas, fuera de Google | A4 |
| Base de datos recién creada | Ya publica cuatro políticas de la asociación, con su nombre y su NIT | A6 |
| Política de envíos con otras zonas | No se puede construir: nombra las cinco zonas de camucamu | A7 |
| Buscar palabras de camucamu en lo publicado | 269: camu camu, pulpa, vino, Leguízamo, Putumayo, tornaguía… En las páginas y en los archivos que baja el navegador | C1, D1 |
| Pedido hecho con la tienda en prueba | El servidor lo guardó como un pedido real | B2 |
| Medición propia apagada | La visita se guardó igual | B3 |
| Las pruebas de camucamu con esa ficha | Fallan 88 de 482. Con el inventario encendido y un mínimo de 0 kg, siguen fallando 25 de 491 | E1 |

La copia sin cambios pasó sus 497 pruebas, así que lo de arriba viene de la ficha y no de la copia.

**La tienda inventada, para repetir el ensayo:** un especiero giratorio (1 por $89.900, 2 por $149.900; cada uno pesa 1,8 kg y mide 22 cm) y un tendedero de pared (1 por $119.900, 2 por $199.900; cada uno pesa 2,4 kg y mide 80 cm). Envío en $0 a todo el país: de 2 a 4 días en Bogotá y de 3 a 5 al resto.

## A dónde va cada cosa

290 archivos de texto, 24.008 líneas. No cuenta fotos, videos ni el `package-lock.json`.

| Destino | Archivos | Líneas | | Qué es |
|---|---|---|---|---|
| **Núcleo, tal cual** | 166 | 11.202 | 47 % | Casi todos los módulos, el panel, las migraciones, la medición y 21 archivos de pruebas |
| **Núcleo, con arreglo** | 66 | 7.868 | 33 % | Los de las listas A a E. 16 son pruebas que hay que soltar de la ficha de camucamu |
| **Ficha** | 7 | 369 | 2 % | `negocio.ts`, `data/envios.ts`, `data/textos.ts`, `data/creditos.ts` y los productos |
| **Legal** | 5 | 547 | 2 % | Las cinco políticas: se vuelven a armar desde la ficha |
| **Diseño** | 18 | 1.036 | 4 % | Encabezado, pie, marco, ficha del producto, estilos, logo. La plantilla trae uno base |
| **Guías** | 3 | 527 | 2 % | `README`, `AGENTS` y `PLANTILLA`: se reescriben |
| **No viaja** | 25 | 2.459 | 10 % | La portada, la escena del río, «Nosotros», el dibujo, las políticas viejas y el pedido mínimo |

## Los 13 módulos

| Módulo | Qué hace | Líneas | Depende de | ¿Se apaga hoy? | Qué le falta |
|---|---|---|---|---|---|
| `base` | Pesos, hora, festivos, WhatsApp; respuestas, rutas, sellos y videos por partes | 539 | Nadie | Siempre va | C7 |
| `conexiones` | La huella diaria de una conexión y el límite de intentos | 64 | `base` | Siempre va | Nada |
| `catalogo` | Productos, precios y agotados del panel, fotos y las páginas con lo de hoy | 1.050 | `base`, `carrito`, `equipo`, `legal`, `seo` | Siempre va | A4, B1 |
| `carrito` | Líneas, pesos, subtotal y cuánto falta para el mínimo | 190 | `envios` (solo tipos) | Siempre va | A1 |
| `envios` | El cotizador: zonas, rutas, frío, aeropuertos y mínimo por distancia | 349 | Solo la ficha | Siempre va | A2, A3, C6 |
| `pedidos` | El mensaje de WhatsApp, la compra, los estados, la gestión y las ventas | 1.141 | Los otros, menos `privacidad` y `seo` | Siempre va | A5, B2, B5 |
| `inventario` | Existencias, reservas, lotes y movimientos | 1.076 | `base`, `carrito`, `catalogo`, `equipo` | **Sí**, casi | B4 |
| `solicitudes` | PQR y solicitudes sobre datos personales | 313 | `base`, `conexiones`, `equipo`, `legal` | Siempre va | B2 |
| `privacidad` | Lo que la tienda tiene de una persona: verlo, corregirlo y borrarlo | 183 | `base`, `equipo`, `legal`, `pedidos`, `solicitudes` | Siempre va | Nada |
| `equipo` | La entrada, las cuentas, los roles y la actividad | 886 | `base`, `conexiones` | Siempre va | B4, C2 |
| `legal` | Casillas, plazos, leyendas del licor, versiones y autorizaciones selladas | 322 | `base` | Siempre va | C1 |
| `seo` | Títulos, datos para Google y cuándo sale la tienda | 200 | Solo la ficha | Siempre va | A4, C3, C5 |
| `medicion` | Visitas, resumen, mapa de calor y embudo | 330 | `base`, `conexiones`, `equipo` | **A medias** | B3 |

Son 6.643 líneas sin contar las pruebas. No hay ciclos, y cada una de las 18 tablas tiene un solo dueño.

**Alrededor de los módulos:**

| Pieza | Líneas | Estado |
|---|---|---|
| Panel (`components/admin` y su página) | 4.783 | Genérico. Le faltan B4, C1, C2 y C8 |
| Islas de la compra (`components/islas`, sin las tres del mapa) | 1.373 | Genéricas. Les faltan A5, B6, C1 y C2 |
| Worker | 93 | Solo une. Le falta C7 |
| Migraciones | 317 | Genéricas, menos la `0005` |
| Pruebas | 4.504 | Levantan el Worker de verdad con una base local. Les falta E1 |

## Lo que parece de camucamu, pero es un módulo

Estas reglas ya se encienden con un atributo del producto, no con su nombre. Lo que sigue escrito para camucamu está a la derecha.

| Regla | Atributo de hoy | Lo que ya hace sola | Lo que le falta |
|---|---|---|---|
| **Alcohol** | `conservacion: alcohol`, `soloMayores` | Casilla de los 18 años, leyendas de ley, tornaguía si sale del departamento, fuera del catálogo de Meta | Las políticas nombran el Putumayo y su Gobernación |
| **Cadena de frío** | `conservacion: congelado` y `negocio.frio` | Termos, peso, precio y rutas que no llegan a tiempo | «Icopor» y «viaja congelada» están en el código (C1) |
| **Mínimo por distancia** | El mismo del frío | Calcula los kilos según el municipio y avisa en el carrito y en el pedido | No va en la plantilla (A3) |
| **Permiso sanitario** | `registroSanitario` | El producto sin permiso queda él solo fuera de Google | Se lo pide a todos (A4), y es un texto suelto: sin vigencia, titular ni respaldo |
| **Retracto** | El mismo del frío | Sale en la ficha del producto y en los datos para Google | No es un atributo: lo hecho a la medida tampoco tiene retracto, y hoy no se puede decir (C5) |

## Lo que hay que arreglar

### A. Bloquea a una tienda de otro rubro

| # | Qué pasa | Dónde | Arreglo |
|---|---|---|---|
| A1 | Solo se vende por gramos o mililitros | `content.config.ts:22`, `carrito/carrito.ts:10,49` | Agregar `unidad` y un nombre opcional: «6 cajas», «Talla M» |
| A2 | El domicilio descarta la ciudad de donde sale | `envios/estrategias.ts:28` | Quitar esa condición: llega si el servicio tiene tarifa para la zona `local`. Los de camucamu no la tienen, así que ahí no cambia nada |
| A3 | Sin pedido mínimo, todo se cae | `envios/minimo.ts:21`, `politicas/envios.astro:32` | El pedido mínimo no va en la plantilla: lo decidió el usuario, porque era especial de camucamu |
| A4 | A todo producto se le pide registro sanitario | `catalogo/tienda.ts:32`, `seo/buscadores.ts:144`, `producto/[slug].astro:70`, `catalogo.xml.ts:18`, `astro.config.mjs` | Que el producto diga si necesita permiso |
| A5 | «El pago lo acordamos por WhatsApp» está escrito en 12 archivos | Carrito, pedido, recibo, estados, políticas, ficha, portada y `llms.txt` | Forma de pago en la ficha, con sus frases en un solo lugar |
| A6 | La migración `0005` son las políticas viejas de la asociación | `migrations/0005_politicas_anteriores.sql` | No viaja. Las políticas se archivan solas, no con una migración |
| A7 | Las políticas están escritas para camucamu | `politicas/*.astro` | Armarlas desde la ficha (ver la spec, paquete legal) |

### B. Hace algo distinto de lo que dice la ficha

| # | Qué pasa | Dónde | Arreglo |
|---|---|---|---|
| B1 | El estado de la tienda no se declara, se deduce. Con la ficha completa vende aunque `recibirPedidos` sea `false`. Y **un solo producto de muestra o sin foto real saca toda la tienda de Google**, sin avisar | `catalogo/tienda.ts:27-52`, `layouts/Base.astro:24` | `estado` escrito en la ficha. Si falta algo, se detiene la publicación y dice qué |
| B2 | El servidor no sabe si la tienda está en prueba: le cree al navegador | `pedidos/servidor/compra/servicio.ts:108`, `solicitudes/servidor/servicio.ts:42` | En prueba, el servidor lo marca él mismo |
| B3 | Con `medicion.propia: false` la ruta, el resumen y la pestaña «Visitas» siguen vivos | `medicion/servidor/rutas.ts` | Que el interruptor quite las rutas, como en inventario |
| B4 | Con el inventario apagado, su pantalla se descarga igual y los roles lo nombran | `admin/PanelAnalitica.tsx`, `equipo/permisos.ts` | Cada pestaña se carga al abrirla, y los roles salen de lo encendido |
| B5 | La dirección se pide según el transporte, no según dónde se entrega. Un envío en avión a la puerta no la pediría | `pedidos/pedido.ts:41` | Preguntar por la cobertura |
| B6 | Si no hay cómo enviar, la tienda habla de la pulpa y del frío aunque no haya nada congelado | `islas/Opciones.tsx:47` | Un texto general, y el del frío solo si lleva algo congelado |

B1 vale también para camucamu hoy: si se agrega un cuarto producto sin foto real, toda la tienda pasa a `noindex` y `robots.txt` se cierra.

### C. Palabras, colores y nombres fijos

| # | Qué pasa | Dónde | Arreglo |
|---|---|---|---|
| C1 | «Icopor» (3 archivos), «viaja congelada» (1) y «cosecha» (3) están en el código común | `pedido.ts`, `Opciones.tsx`, `empaque.ts`, `Lineas.tsx`, `casillas.ts`, `AgregarEntrada.tsx`, `CargarCsv.tsx` | Pasar a `data/textos.ts` |
| C2 | Los colores de camucamu están en 8 archivos comunes | La entrada y la página del panel, las gráficas, el mapa de visitas, el mapa de calor, los campos del pedido, el video y `Base.astro` | Los colores de la marca, una sola vez en la ficha |
| C3 | La marca de cada producto es siempre el nombre de la tienda, y el catálogo dice siempre «sin código de barras». Quien revende marcas necesita los dos | `seo/buscadores.ts:115`, `seo/articulos.ts:34` | Dos datos opcionales del producto |
| C4 | El catálogo arma el id con el contenido: dos tallas tendrían el mismo id | `catalogo.xml.ts:28` | Que el id sea único, sin cambiar los de camucamu |
| C5 | El retracto cuelga de `conservacion` | `seo/buscadores.ts:25` | Un atributo propio. `conservacion` solo da el valor por defecto |
| C6 | Los 54 aeropuertos no son todos los del país: no están Cartagena, Santa Marta, Pereira ni Pasto. Parecen los de una sola aerolínea, y la lista no dice de dónde salió | `envios/datos/aeropuertos.json` | Que vaya con su servicio de envío, en la ficha y con su fuente |
| C7 | La base se llama `ANALITICA`, pero guarda pedidos y autorizaciones | 6 archivos | Llamarla `BASE` |
| C8 | El mapa del panel toma sus medidas del archivo que dibuja la lancha | `data/mapa.ts` | Partirlo: las medidas van con el panel |

### D. Lo que todavía nombra a camucamu en las páginas

| # | Página | Qué dice |
|---|---|---|
| D1 | Todas | El pie («Pulpa, vino y mermelada de camu camu…»), el menú (que lleva a secciones del río), el color de la barra del celular y la imagen para compartir |
| D2 | Ficha del producto | El video de los racimos, los termos, «También del camu camu». La galería, que es genérica, vive aquí y debe pasar al núcleo |
| D3 | Políticas de datos y términos | «Entidad sin ánimo de lucro», la tornaguía, las transportadoras por su nombre, «la asociación» |
| D4 | Política de envíos | El río, SATENA, la pulpa, el vino y las zonas |
| D5 | Política de cambios | Vino, mermelada y pulpa por su nombre |
| D6 | Cookies y 404 | «En cada vino», «se la llevó el río» |

De paso apareció una diferencia en los términos publicados: un párrafo promete responder «al día hábil siguiente» y otro «el día siguiente». La ley pide el acuse «a más tardar el día calendario siguiente» (Ley 1480, artículo 50, literal d). La plantilla deja solo el de la ley. Cambiarlo en camucamu sube la versión de los términos y lo decides tú.

### E. Pruebas

| # | Qué pasa | Arreglo |
|---|---|---|
| E1 | 25 pruebas usan la ficha de camucamu: SATENA, Bogotá a 50 kg, el saludo | Una ficha de prueba propia. Así pasan igual en cualquier tienda |
| E2 | La prueba de arquitectura se confunde. Una tienda de **Bogotá** falla por la hora de Colombia (`America/Bogota`), y una que se llame «Tienda…» falla por la palabra «tienda»: 34 alarmas falsas | Palabras que no cuentan |
| E3 | Las pruebas con navegador dejan en Windows un perfil de unos 90 MB cada vez. Llegaron a llenar el disco C | Esperar a que el navegador cierre y borrar |

## Lo que es solo de camucamu y no viaja

- **La portada y su escena:** `components/inicio`, `components/rio`, `scripts/rio.ts`, `data/paradas.ts`, `data/muestras.ts`, la guía de carga (`Viaje.tsx`, `MapaViaje.tsx`, `guia.ts`) y el camino de la lancha.
- **«Nosotros»**, con sus fuentes. La plantilla trae la página vacía y la regla: cada frase con su origen.
- **Las fotos, los videos, los dibujos y la marca.** También los programas que los hicieron: `escena.mjs`, `recortar.py` y `limpia.py`.
- **La migración `0005`.**
- **El pedido mínimo por distancia:** `envios/minimo.ts`, sus pruebas y `islas/Minimo.tsx`.
- **Sus documentos** (`specs/002` a `006`). No se copian, pero de ahí salen los modelos: matriz legal, manual de datos, imágenes, cuestionario y guía de Google.

El mapa de Colombia (`assets/dibujos/mapa.svg`) sí viaja: lo usa la pestaña «Visitas».

## Lo que sobra en Ecommerce

- **`apps/tienda`** (Cuarto Útil, unas 3.650 líneas): `src/lib`, sus islas y sus cuatro políticas quedaron atrás. Sigue publicada como demo, sin tocarla. Sirven para la segunda tienda de ejemplo sus siete productos de muestra, sus dibujos y sus dos reglas: paquetes y contra entrega.
- **Los documentos `00`, `01`, `03`, `05`, `research/` y `specs/001`** son de este proyecto, no de la plantilla. Se quedan donde están, y el generador no los copia.

## Lo que no existe en ningún lado y hay que hacer

1. La validación de la ficha, con un mensaje claro por cada dato que falte.
2. El estado de la tienda escrito en la ficha, y «Qué falta» visible en el panel.
3. Los permisos con vigencia, titular y respaldo, y el aviso antes de que venzan.
4. Las políticas armadas desde la ficha, y el freno si un texto cambia sin subir su versión.
5. El generador (`npm run nueva-tienda`), con la imagen para compartir y el ícono.
6. El verificador del contrato: qué le falta a un diseño para que los módulos funcionen.
7. El aviso de cookies para los anuncios. Hoy, sin él, Google Tag Manager nunca carga.
8. Las capturas de cada página a 360, 768 y 1440 px.
9. El comando que compara una tienda con la plantilla, para llevar y traer mejoras.

## Riesgos

| Riesgo | Qué hacer |
|---|---|
| **El plan gratis de Cloudflare es por cuenta:** 5 tareas programadas, 10 bases de datos y 100 Workers ([Workers](https://developers.cloudflare.com/workers/platform/limits/), [D1](https://developers.cloudflare.com/d1/platform/limits/), consultados el 2026-12-16). Cada tienda usa una tarea para borrar datos por plazos: en una sola cuenta caben 5 | Cada tienda, en la cuenta de su dueño. Si Cloudflare rechaza algo por el límite, el generador lo explica |
| **R2 pide activar una suscripción en la cuenta,** aunque la parte gratis alcance ([R2](https://developers.cloudflare.com/r2/get-started/)) | Las fotos desde el panel se pueden apagar, y el generador avisa si falta |
| **Las copias de la base duran 7 días en el plan gratis,** 30 en el de pago. La política dice «hasta 30» y sigue siendo cierta | Decirlo en el README de cada tienda |
| **Cloudflare ya recomienda otro programa, `cf`,** en lugar de Wrangler | Seguir con la versión fija de Wrangler. Revisarlo después, no ahora |
| **Camucamu tenía 6 archivos publicados sin commit** | Guardados el mismo día, en el commit `cf96dde` |

## Cómo se comprobó

- **Las cuentas** salen de un programa que recorre los archivos y los reparte con una lista escrita, [destinos.mjs](ensayo/destinos.mjs). No son a ojo.
- **El ensayo** corrió el mismo día en una copia fuera de los dos proyectos, sin claves, sin la base local y sin publicar nada. Se cambió lo que dice `PLANTILLA.md`: la ficha, los productos y el diseño. Para poder ver las páginas hubo que tapar A3 y A7 en la copia. Las palabras de camucamu se cuentan con [palabras.mjs](ensayo/palabras.mjs).
- **Los pedidos, la medición y las políticas** se probaron con el Worker de verdad en una base local, con datos inventados.
- **Lo de Google** (A4, B1) se comprobó llamando la función que decide, con productos inventados.
- **No se probó con el ensayo,** y sale solo de leer el código: B5, B6, C3, C4 y C6.
