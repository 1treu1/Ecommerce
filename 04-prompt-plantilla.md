# Prompt: convertir Ecommerce en una plantilla que arma tiendas en minutos

> Escrito el 2026-12-12, después de terminar la tienda de camu camu (agrocamucamu.com). Al día con todo lo aprendido ahí hasta el 2026-12-16.

| Fecha | Qué se sumó a este prompt |
|---|---|
| 12-dic | La ronda 003 («tienda robusta»): cuentas del equipo, pedidos guardados, prueba del consentimiento, PQR, limpieza por plazos, fotos desde el panel y cookies |
| 13-dic | El módulo de inventario y la ronda 004 (buscadores) |
| 16-dic | La arquitectura por módulos, los tres estados de una tienda, la apertura a Google, los permisos sanitarios, los videos, lo que el usuario corrigió del diseño, lo que hay que pedirle al cliente desde el primer día y las trampas al trabajar |
| 16-dic | La ronda 006: el servidor también por módulos y por capas, las buenas prácticas como reglas que una prueba vigila, y el método para mover código sin romper nada |
| 16-dic | **Fases 0 y 1 hechas:** [inventario](specs/003-plantilla/inventario.md) y [spec](specs/003-plantilla/spec.md). El usuario las aprobó con dos decisiones: el pedido mínimo era especial de camucamu y no va en la plantilla, y un producto sin su permiso se puede pedir, pero no sale en Google |
| 17-dic | **Fases 2 a 6 hechas:** [plan](specs/003-plantilla/plan.md) y [tareas](specs/003-plantilla/tasks.md); el núcleo en `apps/plantilla`, con la tienda de muestra, los arreglos, la ficha validada, los estados, los permisos y las políticas; las piezas del diseño con su revisor, el aviso de cookies de los anuncios, todo apagado sin rastro y las capturas. Pruebas en verde, sin commit y sin publicar |

## Contexto

- `D:\EPM\proyectos\Ecommerce` es la plantilla. Tiene las specs SDD, `apps/tienda` (publicada en ecommer.1treu1.com) y el hub, que está por construir.
- `D:\EPM\proyectos\Ecommerce-camucamu` (rama `camucamu`) es la primera tienda real hecha con ella: agrocamucamu.com. Recibe pedidos reales desde el 12 de diciembre de 2026 y está abierta a Google desde el 13. Ahí se resolvió mucho que la plantilla todavía no tiene.
- **Ronda 002, la tienda:**
  - los datos y las reglas del negocio en un solo archivo (`negocio.ts`);
  - productos con presentaciones, peso y conservación;
  - cotizador de envíos con los municipios DANE, el frío y pedidos mínimos;
  - pedido por WhatsApp, con el carrito revisado contra los precios de hoy;
  - políticas de Colombia y avisos de alcohol;
  - SEO: JSON-LD, catálogo para Meta y Google, `llms.txt`;
  - modo de prueba (noindex);
  - medición propia sin cookies;
  - precios y agotados que se cambian en vivo desde el panel;
  - Worker y D1 en Cloudflare, con migraciones;
  - pruebas de punta a punta y publicación con un comando.
- **Ronda 003, robusta:**
  - cuentas del equipo con clave y código del celular (TOTP), invitaciones, roles y permisos revisados en el servidor, y registro de actividad;
  - pedidos guardados en D1 antes de abrir WhatsApp, con estados, historial, panel de gestión y seguimiento para el cliente;
  - políticas versionadas, casillas separadas y sin marcar, aviso de privacidad y registro de consentimiento sellado con el texto exacto que se aceptó;
  - PQR y solicitudes de datos personales con radicado, plazos de ley y seguimiento;
  - borrado y anonimización automáticos según los plazos de conservación;
  - galería de N fotos por producto, manejada desde el panel (R2), con el origen y el permiso de cada foto;
  - página «Nosotros» solo con fuentes verificables;
  - inventario de cookies con el navegador y regla para los anuncios.
- **Inventario** (pedido aparte, después de la 003): existencias, reservas, lotes y movimientos, unidos a los pedidos.
- **Ronda 004, buscadores:**
  - nombres de producto con la fruta, títulos que cierran con la marca y descripción por producto;
  - datos para Google desde un módulo con pruebas, compatibles con la reescritura de precios del Worker;
  - catálogo con `identifier_exists` y destinos excluidos para lo que tiene pedido mínimo;
  - guía de lo que se hace fuera de la página: Search Console, Bing, Merchant Center, Perfil de Empresa, enlaces y redirecciones.
- **Después de la 004:**
  - videos cortos de la asociación, sin caras y sin sonido;
  - la tienda abierta a Google, con la dirección y el permiso del INVIMA;
  - el código reordenado en módulos, con una prueba que vigila las carpetas.
- **Ronda 006, arquitectura:**
  - el servidor en TypeScript, dentro de cada módulo, con ruta, servicio y repositorio; antes eran 14 archivos en `worker/`, con 149 consultas repartidas;
  - ningún archivo común nombra la tienda ni sus productos;
  - las pantallas grandes, partidas en piezas;
  - pruebas de punta a punta guardadas: compra, inventario, PQR, cuentas, permisos y limpieza;
  - la constitución 1.2.0, con los principios XIII (módulos) y XIV (buenas prácticas que se comprueban).
- **Dónde está lo aprendido** (en `Ecommerce-camucamu`):
  - `02-constitucion.md`, versión 1.2.0, idéntica a la de este proyecto: los principios XIII y XIV y la sección «Carpetas»;
  - `apps/camucamu/README.md` (operación, carpetas, reglas y cómo agregar una ruta o un módulo), `apps/camucamu/AGENTS.md` (la guía para la IA) y `apps/camucamu/PLANTILLA.md` (las 20 piezas que se cambian para otro producto);
  - `specs/002-camucamu/informe.md`;
  - `specs/003-tienda-robusta/`: `informe.md`, `spec.md`, `plan.md`, `matriz-legal.md`, `cookies.md`, `imagenes.md`, `fuentes-nosotros.md`, `manual-datos.md`, `diagnostico.md` y `preguntas-asociacion.md`;
  - `specs/004-seo/`: `informe.md` y `guia.md`;
  - `specs/006-arquitectura/`: `plan.md` e `informe.md`.
  - Las specs de las rondas 002 a 004 nombran el código como `src/lib/…` y `worker/….js`. Esos archivos ya no existen: las tablas «antes y ahora» están en el README.
- **Ojo: los commits de la rama `camucamu` son locales** (`83d5cbc`, de antes de la ronda 006, y `4897369`, con ella). El último, `cf96dde`, es lo que está publicado: el paso de `http` a `https` y el `robots.txt` sin bloqueos. Antes de copiar nada se revisa con `git status`, y si hay cambios sin guardar se le pide al usuario el commit.

## Objetivo

Que una tienda nueva salga de la plantilla gastando poca IA:

1. Lo que se repite en todas las tiendas viene en la plantilla como código ya probado: backend, servicios, panel, equipo, legal, SEO y publicación. La IA no lo vuelve a escribir.
2. Cada tienda nueva solo aporta su ficha (datos y reglas del negocio), sus productos, sus fotos y su diseño.
3. Una tienda nueva nace con cuentas, prueba del consentimiento, PQR y plazos funcionando desde el primer pedido. Lo legal cambia con los datos del vendedor, no con código nuevo.
4. Un comando arma la tienda, crea lo de Cloudflare y la publica en modo de prueba.
5. La IA hace solo lo que no se puede automatizar:
   - adaptar el diseño;
   - redactar los textos con los datos reales;
   - escribir un módulo cuando la tienda pide algo que la plantilla no tiene. Ese módulo vuelve a la plantilla.

## La arquitectura: un monolito modular

Ya está hecha en camucamu (ronda 006) y es el punto de partida del núcleo. Es un solo programa y una sola base, divididos por dentro en módulos con fronteras claras. Para un negocio pequeño es lo que conviene: un despliegue, costo bajo y pocas piezas que cuidar. No hace falta framework de backend, ni contenedor de dependencias, ni varios servicios.

```
apps/<tienda>/
  src/
    negocio.ts  data/  content/      1. LA FICHA: lo propio de la tienda
    modulos/<módulo>/                2. LOS MÓDULOS: una carpeta por capacidad
      index.ts                          puerta: lógica pura, corre en todas partes
      navegador.ts                      puerta: solo en el navegador
      astro.ts                          puerta: solo al construir el sitio
      servidor.ts                       puerta: solo en el servidor
      servidor/
        rutas.ts                        HTTP: lee la petición y arma la respuesta
        servicio.ts                     casos de uso
        repositorio.ts                  la base y los archivos guardados
      datos/                            datos de solo lectura
      *.test.ts                         las pruebas, al lado de lo que prueban
    pages/ layouts/ components/      3. LAS SUPERFICIES: lo que ven el cliente y el equipo
    scripts/ styles/ assets/
  worker/                            3. LAS SUPERFICIES: el servidor. Solo une los módulos
  migrations/                        las tablas, numeradas; solo se agregan
  pruebas/                           de punta a punta: compra, panel, permisos, limpieza
  herramientas/  public/
```

**En el servidor, cada capa llama solo a la de abajo:** la ruta habla con el navegador, el servicio hace el caso de uso y el repositorio habla con la base. Copiar la carpeta de un módulo se lleva la capacidad completa.

**Los 13 módulos que ya existen:** `base`, `conexiones`, `catalogo`, `carrito`, `envios`, `pedidos`, `inventario`, `solicitudes`, `privacidad`, `equipo`, `legal`, `seo` y `medicion`. Qué hace cada uno y de qué tablas es dueño está en el README de camucamu.

**Los patrones, y para qué:**

| Patrón | Dónde | Para qué |
|---|---|---|
| Repositorio | `repositorio.ts` de cada módulo | Cambiar una tabla sin buscar por todo el código |
| Tabla de rutas | `rutas.ts` y el servidor | Permisos, mismo sitio y tamaño máximo en un solo lugar |
| Máquina de estados | Los pedidos | Un pedido no se salta pasos ni vuelve atrás |
| Estrategia | Las formas de envío | Agregar una sin tocar las demás |
| Solo se agregan filas | Inventario, autorizaciones, actividad | Nada se borra por error y todo se puede explicar |
| Idempotencia | Pedidos, solicitudes, avisos de plataformas | Repetir un envío no duplica |

**Las reglas las vigila una prueba** (`src/modulos/arquitectura.test.ts`), sin pendientes:

1. El SQL está solo en los repositorios.
2. `Request` y `Response` están solo en las rutas, en `base` y en `worker/`.
3. Cada tabla tiene un solo módulo dueño. Las consultas que juntan tablas de dos módulos se escriben en la prueba, con su razón.
4. A un módulo se entra solo por su puerta, no hay ciclos y `servidor.ts` nunca llega al navegador.
5. Cada ruta del panel declara su permiso.
6. Ningún archivo común (módulos, Worker, panel, islas y scripts) nombra la tienda, sus productos ni su lugar.
7. Las funciones del servidor tienen 60 líneas como mucho, y las pantallas, 300.

Y sin prueba de arquitectura, pero igual de obligatorias: TypeScript estricto también en el servidor, errores esperados como respuestas (`problema('texto', estado)`), lo que debe pasar junto en un solo lote de la base, y cada caso de uso con su prueba contra una base local.

**Lo que es de un diseño no es un módulo.** La escena dibujada, el mapa, el collage y la guía de carga del inicio viven junto al componente que los usa.

### Lo que ya no tiene escrito el nombre de camucamu

El código común quedó limpio. Esto es lo que ahora sale de la ficha:

| Qué | Dónde está |
|---|---|
| El punto de salida y las reglas (frío, pedido mínimo, inventario) | `src/negocio.ts` |
| Las zonas de envío, con sus departamentos y tarifas | `src/data/envios.ts` |
| Las frases que nombran los productos: mínimo, frío, alcohol, carrito vacío | `src/data/textos.ts` |
| El alcohol y lo que cuenta para el mínimo | `conservacion` de cada producto, no su nombre |
| El nombre de lo que se guarda en el navegador | `negocio.memoria` |

**Lo que sí sigue siendo de cada tienda,** y la plantilla tiene que volver a armar: las páginas, el inicio, el encabezado, el pie y la escena. Son contenido y diseño, no lógica.

### Cómo mover código sin romper nada

Sirvió en camucamu, con la tienda recibiendo pedidos reales, y es el método para llevar el núcleo a la plantilla:

1. **Un commit** antes de empezar.
2. **Grabar cómo responde el servidor.** Las pruebas levantan el Worker de verdad en una base local, con el reloj y el azar controlados, y guardan cada petición, cada respuesta y cómo quedó la base. Después de mover cada módulo se graba otra vez: las dos grabaciones deben salir idénticas.
3. **Grabar las pantallas.** Un Chrome sin ventana recorre el panel y el pedido, y guarda 80 pasos.
4. **Comparar `dist`,** archivo por archivo.
5. **Guardar datos hechos con el código viejo** (una sesión, una clave, unas autorizaciones selladas) y probar que el nuevo los acepta.
6. **Meter una violación de cada regla** y ver que la prueba la detecta.
7. **Los errores que aparezcan se arreglan aparte,** con su prueba. Grabar sacó tres que nadie había visto.

## Qué significa "dado un front, crear el backend"

El backend no se genera de cero en cada tienda. La plantilla trae módulos y un contrato.

**Módulos que se encienden o se apagan:**

| Grupo | Módulos |
|---|---|
| Vitrina | Catálogo, carrito, SEO, modo de prueba, medición propia, «Nosotros», videos cortos |
| Venta | Pedido por WhatsApp guardado, envíos (DANE, frío, mínimos), seguimiento, repetir pedido, productos con restricción de edad, productos con permiso sanitario |
| Panel | Equipo y roles, pedidos, precios y agotados, **inventario (opcional)**, fotos (R2), visitas, PQR y datos personales, actividad |
| Legal (Colombia) | Políticas versionadas desde la ficha, casillas, aviso de privacidad, registro de consentimiento, PQR con plazos, limpieza por plazos, archivo de versiones |
| Base | Worker, D1 con migraciones, R2, cron, secretos, publicación, pruebas, prueba de arquitectura |

**Contrato:** lo que un diseño debe tener para que los módulos funcionen. Queda documentado, y un verificador dice qué le falta a un front. Lo que hoy lee el Worker:

| Marca en el HTML | Para qué |
|---|---|
| `data-desde="<slug>"` | Escribir el «Desde $…» de hoy en las tarjetas |
| `data-lista-precios="<slug>"` | Escribir la lista de precios de hoy en la ficha |
| `data-producto="<slug>"` dentro de la isla | Ocultarla hasta que tenga el precio de hoy, para que nadie alcance a ver el viejo |
| `data-galeria="<slug>"` | Poner las fotos que se subieron desde el panel |
| `<script type="application/ld+json">` con el `Product` solo y el `sku` arriba | Cambiar precio, disponibilidad y fotos para Google |
| `data-documento`, `data-version` y `<!--fin-documento-->` en cada política | Sacar el texto exacto que se sella con cada consentimiento |

Y además:
- las islas y el componente de casillas;
- las rutas, entre ellas `/producto/<slug>/`, `/catalogo.json`, `/catalogo.xml`, `/llms.txt` y las políticas;
- los eventos de medición (`medir`).

**Flujo:**
1. Llega un diseño (Figma, HTML, capturas o un sitio existente).
2. La IA lo lee y arma un manifiesto: qué páginas tiene y qué módulos usa.
3. El generador enciende esos módulos.
4. Si el diseño pide algo que no existe (pagos en línea, cuentas de cliente, factura electrónica), se anota como módulo nuevo. Se construye una sola vez dentro de la plantilla y queda para las siguientes tiendas.

## Los tres estados de una tienda

Recibir pedidos y salir en Google son dos interruptores distintos. En camucamu empezaron juntos y hubo que separarlos, porque el cliente quiso vender antes de tener los permisos.

| Estado | Pedidos | Google | Cuándo |
|---|---|---|---|
| 1. Prueba | Se muestra el mensaje, no se envía | `noindex` y `robots.txt` cerrado | Como nace toda tienda |
| 2. Vendiendo | Llegan a WhatsApp y se guardan | Cerrado | Lo decide el cliente (`recibirPedidos`) |
| 3. Abierta | Igual | Abierto | Están los datos del vendedor, los productos son reales, tienen foto real y al menos uno tiene su permiso |

- **El permiso se revisa por producto.** En el estado 3, a un producto que necesita permiso sanitario y no lo tiene se le puede hacer un pedido, pero queda él solo fuera de Google: `noindex`, sin mapa del sitio y sin catálogo.
- **La tienda dice qué le falta.** En camucamu una función devuelve la lista de lo pendiente y con ella se arma el aviso de prueba. En la plantilla, esa misma lista sale también en el panel y en el cuestionario para el cliente.
- **Pasar de un estado a otro no es programar:** se llena la ficha y se publica.

## Lo que camucamu ya resolvió y la plantilla debe traer hecho

### La venta

1. **El pedido se guarda sin frenar la venta.**
   - Se guarda en segundo plano y WhatsApp se abre en el mismo toque. Si el servidor falla, la venta sigue.
   - El servidor recalcula precios, envío y mínimo, y anota avisos si algo no cuadra.
   - El número y el código del pedido evitan duplicados si se envía dos veces.
2. **Nada personal en las URL.**
   - El seguimiento lleva el número y el código después de `#` y se consulta por POST.
   - La medición no guarda ni la IP ni datos de la persona.
3. **Las reglas de venta son de un producto, no de toda la tienda.** El pedido mínimo empezó contando todo el carrito, y el usuario aclaró que era solo para la pulpa. En la plantilla, el mínimo, el frío, la edad, el retracto y el permiso son atributos de cada producto.

### Lo legal

4. **La prueba del consentimiento es un módulo, no un texto.**
   - El Worker guarda el texto exacto de cada política por su huella SHA-256 (`textos_legales`).
   - Cada casilla queda con versión, huella, IP, navegador y un sello HMAC (secreto `SELLO`), en una tabla a la que solo se le agregan filas.
   - Cambiar una política crea una versión nueva. Las anteriores se archivan con una migración y se publican en `/politicas/versiones/`.
   - Los datos del vendedor van dentro de las políticas: llenar la dirección cambió el texto de términos y datos, y por eso las dos subieron de versión. Antes de publicar se compara la huella de cada política. Si cambió y la versión no, la publicación se detiene.
5. **Los plazos van en un solo archivo** (`modulos/legal/plazos.ts`): los tipos de PQR con sus días y `CONSERVAR` con los tiempos de conservación. Lo leen las políticas, el panel y la limpieza diaria, así que los tres dicen lo mismo.
6. **Los permisos sanitarios se guardan con su respaldo.**
   - Un permiso puede cubrir varios productos, y solo ciertos tamaños. El PDF de camucamu nombra la pulpa de 500 g a 20 kg. El usuario confirmó que también cubre la bolsa de 250 g, el vino y la mermelada, y que falta la resolución que lo amplía.
   - En la ficha cada permiso lleva: número, vigencia, a nombre de quién está, qué productos y tamaños cubre, y su respaldo (el documento, o quién lo confirmó y en qué fecha).
   - Si el documento y lo que se vende no coinciden, se avisa una vez, se anota y decide el cliente. La tienda no cambia el dato por su cuenta.
   - El panel avisa antes de que un permiso se venza (nuevo: camucamu no lo tiene).
   - El PDF no se copia al proyecto si trae datos de personas. Solo se anotan los datos del permiso.
7. **El alcohol tiene reglas en cada canal.** Además de la edad, las leyendas de ley y la tornaguía: Meta no lo acepta en el catálogo, y la política de WhatsApp Business lo restringe en la app (verificar el texto vigente antes de vender por ahí).

### El panel y la seguridad

8. **Cuentas propias con TOTP por defecto.**
   - Cloudflare Access exige que el dueño de la cuenta de Cloudflare configure Zero Trust. Las cuentas propias funcionan desde el primer minuto.
   - La primera cuenta de Dueño se crea con una clave de arranque (`CLAVE_ADMIN`), que después no abre nada.
   - Hay un procedimiento de emergencia en el README. Access queda como opción delante de `/admin`.
9. **El panel es seguro por defecto.**
   - Los permisos se revisan en cada ruta del API, y está probado con cada rol.
   - Los cambios solo se aceptan desde el mismo sitio (Origin y Sec-Fetch-Site).
   - Hay límites por hora; la IP se guarda resumida con una sal que cambia cada día.
   - Las cookies del panel van con `Path=/admin; HttpOnly; Secure; SameSite=Strict`.
   - No se puede quitar al último Dueño, y quitar a alguien le cierra la sesión.
10. **Ningún tercero se carga sin permiso.**
    - En camucamu bastaba poner el ID de Google Tag Manager para que se cargara sin preguntar, aunque la política decía lo contrario. Ya se corrigió.
    - En la plantilla, un ID en la configuración no basta: hace falta el «sí» de un aviso de cookies con botones iguales.
    - Lo comprueba el inventario automático (`herramientas/cookies.mjs`), que en una tienda nueva debe dar cero cookies en la parte pública.
11. **La medición dice lo que se puede saber.** Ciudad aproximada, hora, páginas, botones, embudo y mapa de calor, sin cookies. Edad y género no: una página no los conoce, y solo los estiman Google o Meta con cookies de publicidad. Se explica cuando el cliente los pida.

### Google

12. **Lo que leen los buscadores sale de la ficha y de los productos.**
    - El nombre del producto lleva lo que la gente busca («Pulpa de camu camu congelada»). Cada título cierra con la marca (`buscadores.marca`), y cada producto trae su descripción de 110 a 160 letras.
    - El JSON-LD sale de un módulo con pruebas. El `Product` va solo en su `<script>`, con el `sku` arriba y una oferta por presentación, para que el Worker le cambie precio y disponibilidad. Las migas van en otro `<script>`.
    - La política de devolución va en cada oferta, según la conservación: lo perecedero, sin devolución; lo demás, con el plazo del retracto.
    - El catálogo dice `identifier_exists = no` si no hay código de barras. Lo que tiene pedido mínimo lleva `excluded_destination` para Google, porque Google pide el precio de lo mínimo que se puede comprar.
    - Google pide fotos de 500 × 500 o más desde el 31 de enero de 2027, y nunca SVG. La foto real que va a Google y a la imagen para compartir es la primera que no es dibujo.
    - Astro quita los espacios entre etiquetas: un título partido en `<span>` necesita `{' '}` entre ellos, o Google lee las palabras pegadas.
    - El mapa del sitio no lleva páginas privadas ni duplicadas (consultas, versiones viejas de las políticas).
    - Al alargar los nombres hay que mirar el carrito a 360 px. En camucamu la fila pasó a decidir por el ancho de su columna (consulta de contenedor).
13. **Sin estrellas inventadas.** Search Console avisa que faltan `aggregateRating` y `review`. Son opcionales: la ficha es válida sin ellos. Se llenan solo con opiniones reales de clientes. Inventarlas arriesga una acción manual de Google y es publicidad engañosa (Ley 1480).
14. **Lo de fuera de la página va como guía, con sus respuestas.** La plantilla trae `guia-google.md` (sale de `specs/004-seo/guia.md`) con los pasos del dueño y lo que ya se sabe que pregunta:
    - verificar el dominio por TXT en Cloudflare crea una propiedad de tipo **dominio**, y esa pide la dirección completa del mapa: `https://<dominio>/sitemap-index.xml`. Con solo el nombre del archivo responde «Dirección de sitemap no válida»;
    - «No se ha podido obtener» con tipo «Desconocido», recién enviado, es normal: Google todavía no lo ha leído. Se revisa si sigue igual a la semana;
    - pedir la indexación de cada página no depende del mapa;
    - «Rastreado correctamente» no es «indexada»: lo que confirma es «La URL está en Google»;
    - las dos semanas son para leer los informes, no para aparecer.

### Fotos y videos

15. **Cada foto lleva su derecho.**
    - Al subirla son obligatorios el origen, la licencia o la autorización, y el crédito con año.
    - Las fotos de archivo nunca se presentan como producto.
    - Cada ficha dice que las fotos no están a escala.
    - El panel guarda tres tamaños sin los datos de la cámara.
    - Que una foto salga del Instagram del cliente muestra de dónde viene, pero no es una autorización. La autorización firmada debe nombrar fotos, videos, voz y logo, y permitir «adaptar» (recortar, limpiar el fondo, redibujar).
16. **Una persona reconocible no sale sin su permiso firmado.** Si es menor, firman los padres. Mientras tanto se usan encuadres sin caras: manos, fruta, canasta. Los originales van en `media/`, fuera de git, y no se suben a servicios de terceros.
17. **Los videos cortos son un componente.**
    - `Video.astro`: sin sonido, en bucle, se descarga solo al verse, tiene botón de pausa y respeta «menos movimiento» y el ahorro de datos.
    - Cada clip se recorta con ffmpeg sin audio ni datos del archivo (`-an -map_metadata -1`), a unos 432 px de ancho y menos de 1 MB, con su primer cuadro como cartel.
    - Cloudflare entrega los archivos enteros, y así Safari no reproduce los `.mp4`. El Worker los corta por partes (`modulos/base/servidor/videos.ts`, con pruebas).
    - Un clip que muestra el mundo del producto va fuera de la galería, para que no entre en los datos para Google ni en los catálogos.
    - Lo averiguado sobre videos con IA está en [05-prompt-videos.md](05-prompt-videos.md): lo real primero, y lo generado solo de apoyo y con etiqueta.

### El diseño: lo que el usuario corrigió y no debería repetirse

18. **La idea sale del producto.** La exploración de la plantilla funcionó en otro rubro porque se cambió la escena, no solo los colores: la casa pasó a ser el río. La frase para encontrarla está en `PLANTILLA.md`.
19. **Reglas de la primera versión.** Cada una salió de una corrección:

    | Lo que pasó | Regla |
    |---|---|
    | «Siento que hay mucho color»: 7 fondos en 9 secciones | 60 % neutro, 30 % oscuro de la marca, 10 % acento. El acento, solo en botones y enlaces |
    | El cierre y el pie, muy grandes y desordenados | Pie en columnas con título, logo pequeño y créditos en letra chica |
    | WhatsApp se perdía entre los demás botones | Verde, con su ícono y texto oscuro (con blanco no alcanza el contraste), solo en la acción de escribir. Las redes, con ícono y enlace |
    | Un producto tenía selector y otro no; no se podía seguir comprando | Todos con el mismo selector de tamaño y contador. El carrito trae «Seguir comprando» y sugiere lo que no llevas |
    | Fotos con marco y sin marco | Un solo componente de marco para toda foto puesta sobre la página |
    | El mapa, desfasado de la tarjeta y con un hueco al lado | Lo que va en pareja se centra entre sí, aunque una parte crezca. Sin columnas vacías |
    | «Esto quedó muy grande»: al agregar una sección, una foto que ocupaba dos filas se estiró | Las fotos no se estiran con la cuadrícula ni pasan de su tamaño original. Al agregar una sección se miran también las vecinas |
    | La ola «cortada»: un dibujo del mismo color del fondo la tapaba | Lo que se cruza en una escena lleva colores distintos |
    | Foto de producto mala | Se limpia el fondo, se avisa en el pie y se pide el original. El collage de recortes reales dentro del dibujo fue lo que más gustó |
    | La ficha, con una sola foto | N fotos a la izquierda, manejadas desde el panel |
    | «Un vaso» se volvió «una jarra» al mejorar el texto | Mejorar la redacción no puede cambiar el dato. Cada cifra se compara con su fuente |

20. **Detalles de código que rompen el diseño:**
    - `content-visibility` necesita la altura real de cada sección: si no, los enlaces del menú caen en otro lugar. Se mide otra vez al cambiar una sección.
    - En los `.md`, un texto alternativo con comas va entre comillas. Sin ellas, YAML lo corta en la primera coma.
    - La imagen para compartir (`compartir.jpg`) se quedó con la de la plantilla. El generador la rehace siempre.

### Publicar y trabajar

21. **Las pruebas en vivo no ensucian.**
    - Los pedidos y las PQR de prueba van con `prueba: true`. La limpieza los borra al día siguiente, o se borran a mano.
    - Nunca se escribe al WhatsApp real ni se cambian precios reales.
    - El inventario en vivo solo se lee: un conteo de prueba dejaría el producto controlado, y quizá agotado.
22. **Todo se nombra con el slug de la tienda.**
    - En camucamu el Worker se llama `ecommer-camucamu`, y la base `camucamu-analitica` guarda pedidos y consentimientos, no solo visitas. El generador usa `<slug>`, `<slug>-datos` y `<slug>-fotos`.
    - Lo que se guarda en el navegador sale de `negocio.memoria` (`<slug>-carrito`). Aparece en la política de cookies, y cambiarlo vacía los carritos abiertos: se decide una vez.
23. **El orden de publicación importa.** Primero las migraciones en remoto y los secretos, después `npm run publicar`.
24. **Una sola dirección.** El Worker manda `http` y `www` a la dirección segura y sin `www`, con un solo 301 que conserva el camino. Cloudflare no pasa de `http` a `https` por su cuenta: en camucamu el panel y el pedido abrieron sin cifrar hasta que se notó. Para que `wrangler dev` no dé vueltas, la configuración lleva `"dev": { "upstream_protocol": "https" }`. Lo que no debe salir en Google dice `noindex` y no se bloquea en `robots.txt`, porque bloqueado Google no lee el `noindex`. El dominio va en la ficha y en `wrangler.jsonc`, y el generador escribe los dos. Al cambiarlo, Cloudflare suelta el anterior.
25. **Lighthouse varía con la carga de la máquina.** Se repite antes de concluir y se anota el índice de CPU.

## Módulo nuevo: inventario

Camucamu ya lo tiene (2026-12-13): `src/modulos/inventario/` (con su servidor) y las migraciones `0006_inventario.sql` y `0007_un_cambio_por_estado.sql` de `apps/camucamu` son la referencia para llevarlo a la plantilla. Se construye una vez, apagado por defecto, y se enciende desde la ficha.

**Lo que dejó camucamu**
- **Encender no cambia nada.** Una presentación se controla desde su primera entrada o conteo; mientras no, se vende como antes, con el «agotado» manual. Así se publica sin riesgo y el equipo cuenta cuando pueda.
- **Un pedido sale de cada estado una sola vez.** En las pruebas, «Enviado» y «Cancelado» al mismo tiempo pasaban los dos: el pedido quedaba cancelado y el inventario lo descontaba. El arreglo va en la base (un índice único sobre el historial: pedido y estado de salida), vale para todos los estados y deshace el lote completo.
- **Los movimientos de un pedido de prueba se borran con él.**
- **En un CSV para Excel, los números negativos van como números.** La protección contra fórmulas (anteponer `'`) es solo para textos.

**Agregar inventario**
- Desde el panel, también en el celular, porque se usa en la bodega.
- Se escriben el producto, la presentación, la cantidad y una nota. El lote y la fecha de vencimiento, si la tienda los usa.
- El conteo inicial y las entradas grandes también se pueden cargar con un CSV. Antes de guardar, el panel muestra lo que va a sumar.

**Existencias**
- Se llevan por presentación: cada presentación es una referencia («Pulpa · 1 kg»).
- Lo disponible es lo que hay menos lo reservado.

**Todo es un movimiento**
- Las existencias no se editan: son la suma de los movimientos.
- Tipos de movimiento:
  - entrada: cosecha, producción o compra;
  - reserva;
  - salida por venta;
  - devolución;
  - ajuste: merma, daño, vencido o conteo.
- Cada movimiento queda con quién, cuándo, cuánto y por qué, en una tabla a la que solo se le agregan filas, como los consentimientos.
- Para un error se registra un movimiento contrario; nada se borra.
- **Conteo físico:** se escribe lo que hay en la bodega, el panel muestra la diferencia y la registra como ajuste con su motivo.

**Unido a los pedidos** (estados de `src/modulos/pedidos/estados.ts`)
- «Confirmado» reserva, «Enviado» descuenta y «Cancelado» libera la reserva.
- «Devuelto» vuelve a sumar solo si el producto regresa en buen estado. Lo marca el equipo; si no, es merma.
- Un pedido «Nuevo» no reserva: muchos nunca se confirman y dejarían existencias bloqueadas.
- Si dos personas confirman a la vez la última unidad, solo una reserva. La comprobación va en la misma operación de la base, no en dos pasos.

**En la tienda**
- **Agotado automático:** sin disponible, la presentación sale agotada sola en la ficha, el carrito, el JSON-LD y los catálogos de Meta y Google. El «agotado» manual sigue sirviendo para pausar una venta aunque haya existencias.
- **El carrito no deja pedir más de lo disponible.** Si lo disponible cambió mientras tanto, el servidor anota un aviso en el pedido y WhatsApp se abre igual: decide el equipo (punto 1 de la sección anterior: no frenar la venta).
- **Las cantidades exactas no se muestran por defecto.** «Últimas unidades» sale solo si es verdad, según el umbral de la ficha. Nada de escasez inventada: sería publicidad engañosa (Ley 1480).
- **Si algo se agota después de confirmar,** se aplica la política que ya existe: el cliente puede cancelar y recibir su dinero en 15 días calendario.

**Lotes y vencimiento** (opcional, para perecederos)
- Al preparar el pedido, el panel sugiere el lote que vence primero.
- El pedido guarda qué lote llevó. Si hay que retirar un lote, el panel dice qué pedidos lo llevaron y a qué celulares avisar.

**Alertas, permisos y reportes**
- **Alertas en el panel:** existencias bajo el umbral de cada presentación y lotes que vencen pronto. Si se elige un canal de avisos (decisión 6), también llegan por ahí.
- **Permiso «inventario»** para registrar entradas, ajustes y conteos. Por defecto lo tienen Dueño y Bodega; Ventas solo ve. Todo pasa al registro de actividad.
- **Reportes y CSV:** existencias de hoy, movimientos por fechas, mermas y, si se registra el costo, el valor del inventario. El costo es opcional y nunca se muestra en la tienda.

**Queda para después**
- Varias bodegas y compras a proveedores.
- Armar bolsas desde granel.
- Sincronizar existencias con Mercado Libre y otros canales.

Quedan anotados como módulos siguientes.

**Pruebas del módulo**
- Las cuentas de existencias.
- Cada cambio de estado del pedido: reserva, descuento, liberación y devolución.
- Dos confirmaciones al mismo tiempo por la última unidad.
- Dos cambios de estado distintos al mismo tiempo sobre el mismo pedido (enviar y cancelar).
- El agotado automático en la ficha, el JSON-LD y los catálogos.
- Un conteo con diferencia.
- Un lote retirado que encuentra sus pedidos.

## La ficha de tienda

Además de los productos y las reglas del negocio, trae los datos legales del vendedor:
- razón social, NIT, dirección de notificación judicial, correo y teléfono;
- la persona o el área que atiende los datos personales;
- medios de pago, si cobra IVA y si factura electrónicamente;
- si debe inscribirse en el Registro Nacional de Bases de Datos;
- los permisos sanitarios con su respaldo (punto 6) y las restricciones (alcohol).

De cada producto trae los atributos que encienden reglas:
- conservación (congelado, seco, alcohol), solo mayores, si cuenta para el pedido mínimo, si tiene retracto y qué permiso lleva.

Del envío trae el punto de salida, las zonas, las tarifas, el frío y el pedido mínimo.

Para los buscadores trae:
- la marca que cierra los títulos y el título del inicio;
- la descripción del inicio, de 155 letras como mucho, y la de cada producto;
- el plazo de devolución según la conservación de cada producto.

Si la tienda usa inventario, la ficha también dice:
- si lo enciende;
- si usa lotes y vencimiento;
- el umbral de alerta por defecto (cada presentación puede tener el suyo);
- si muestra «Últimas unidades».

Reglas:
- Lo que falte sale «por confirmar», y `pendientes()` deja la tienda fuera de Google hasta completarlo.
- Cada dato delicado dice de dónde salió y en qué fecha: un documento, el catálogo del cliente o su palabra. Si dos fuentes no coinciden, se anotan las dos. En camucamu el nombre del permiso no es el del catálogo.
- Del esquema de la ficha sale el cuestionario para el cliente, como `preguntas-asociacion.md`.

### Lo que se le pide al cliente desde el primer día

En camucamu lo que detuvo la apertura no fue el código: la tienda se publicó el 11 de diciembre y siguió cerrada a Google hasta el 13, cuando llegaron la dirección y el permiso. Varias de estas cosas siguen pendientes. El cuestionario sale con la ficha, antes de diseñar:

1. El RUT o el certificado de la Cámara de Comercio, para el nombre exacto, el NIT y la dirección completa.
2. Los permisos (INVIMA u otros), con los productos y tamaños que cubren, y las etiquetas: grado de alcohol, código de barras, tabla nutricional.
3. Quién responde por los datos personales y a qué correo llegan los avisos.
4. Medios de pago, IVA, factura y valor de los activos (para el Registro Nacional de Bases de Datos).
5. Las tarifas reales de envío y desde dónde sale.
6. Fotos y videos originales, enviados como «Documento» (WhatsApp y las capturas de Instagram les quitan calidad), y quién los tomó.
7. La autorización firmada de fotos, videos y logo, y la de cada persona que se reconozca.
8. Si atiende en persona y en qué horario (sin eso no hay Perfil de Empresa en Google), y quién maneja la cuenta de Google.
9. El dominio y la cuenta de Cloudflare.

## Entregables

En SDD, dentro de `specs/003-plantilla`:

1. **`inventario.md`** (del código, no de existencias). Qué se hizo en camucamu, qué es genérico, qué es solo de camucamu y qué sobra en la plantilla.
   - Parte de lo que ya está separado: `src/modulos`, `worker/` y `components/admin` ya son genéricos, y `PLANTILLA.md` lista las 20 piezas que cambian.
   - Lo que parece solo de camucamu, pero puede ser módulo, se enciende según los atributos del producto: alcohol con edad y tornaguía, cadena de frío, mínimo por distancia, permiso sanitario.
2. **`spec.md`.**
   - La ficha de tienda, con su esquema validado.
   - El contrato front–backend.
   - Los módulos y sus interruptores.
   - Los tres estados de una tienda.
   - El flujo de «tienda nueva».
   - El paquete legal de Colombia: qué se arma con la ficha y qué debe revisar un abogado en cada tienda.
3. **`plan.md` y `tasks.md`**, por fases.
4. **La constitución** ya está en la 1.2.0, idéntica en los dos proyectos. Lo que se aprenda aquí se agrega en las dos a la vez.
5. **La implementación:**
   - **Núcleo separado del diseño**, con sus pruebas: los módulos, el Worker y el panel de camucamu, que ya no nombran la tienda, con su prueba de arquitectura y `pruebas/`.
   - **`npm run nueva-tienda`**, desde una ficha o con preguntas:
     - copia la plantilla, la llena, la valida y corre las pruebas;
     - crea el Worker, la base D1, el bucket R2, las migraciones, el cron y los secretos (`CLAVE_ADMIN`, `FIRMA_ADMIN` y `SELLO`, al azar y sin imprimirlos; la clave de arranque va a un archivo ignorado por git);
     - rehace la imagen para compartir y el favicon;
     - publica en modo de prueba: fuera de Google y sin recibir pedidos;
     - la primera cuenta de Dueño la crea el dueño de la tienda.
   - **Los documentos de cada tienda**, ya armados con la ficha:
     - matriz legal, con su fecha de consulta;
     - manual interno de datos;
     - inventario de imágenes y videos, con los modelos de autorización;
     - cuestionario para el cliente;
     - fuentes de «Nosotros»: cada frase con su origen;
     - guía de Google (punto 14);
     - README de operación: cuentas, emergencia, pedidos, PQR, limpieza y copias.
   - **Una guía para la IA** (skill y `CLAUDE.md`):
     - los pasos y lo que no debe volver a escribir;
     - dónde va cada cosa, con las tres capas;
     - las reglas de diseño del punto 19, para la primera versión;
     - las trampas de la sección siguiente.
   - **Verificaciones automáticas:**
     - tipos, pruebas de la lógica, prueba de arquitectura y `pruebas/` completas;
     - Lighthouse y desbordes a 360 px;
     - capturas de cada página a 360, 768 y 1440 px, para mirarlas antes de mostrar;
     - inventario de cookies, que debe dar cero;
     - permisos de cada rol contra el API;
     - un pedido de prueba con su consentimiento sellado;
     - la limpieza con datos viejos;
     - las pruebas del módulo de inventario, cuando está encendido;
     - títulos, descripciones y JSON-LD válidos en cada página;
     - que el texto legal no cambie sin subir su versión;
     - que ninguna página de una tienda nueva nombre a otra tienda.
6. **Dos pruebas finales:**
   - volver a armar camucamu desde la plantilla nueva, con todo lo de la ronda 003 y el inventario encendido, y compararla con agrocamucamu.com: páginas (archivo por archivo en `dist`), panel, API y consentimiento;
   - armar una tienda de ejemplo de otro rubro y con otro diseño, con el inventario apagado (para probar que apagado no deja rastro), midiendo el tiempo y los tokens.

### Trampas que ya costaron tiempo

Van en la guía para la IA:

- **Windows:**
  - en Git Bash, `MSYS_NO_PATHCONV=1` para las rutas que empiezan con `/`;
  - los parches con barras invertidas, y los scripts de Python con tildes, van en un archivo: en un heredoc o por la entrada estándar se dañan;
  - hay archivos con finales de línea LF y CRLF mezclados. La plantilla trae `.gitattributes` para que todos queden en LF.
- **Formato:** correr Prettier sin configuración reformateó archivos enteros por error. Camucamu ya tiene `.prettierrc.json` (comillas simples, 160 columnas, LF). La plantilla la trae desde el primer commit y se formatea entera una sola vez, al empezar.
- **Antes de mover mucho código:** un commit. Si no se puede, una copia en un `.tar` que deje por fuera los secretos. En camucamu esa copia salvó la reorganización cuando el script falló a la mitad.
- **Probar la prueba:** una prueba que vigila reglas se comprueba metiendo una violación a propósito.
- **D1 acepta 100 valores por consulta.** La limpieza de cada noche armaba un `IN (?, ?, …)` con todos los pedidos por borrar: con más de 100 fallaba completa, sin borrar nada. Una lista que puede crecer va en una subconsulta.
- **Un cuerpo que es `null` también es JSON válido.** Quince rutas daban error 500 al recibirlo. El cuerpo se lee con una función que siempre devuelve un objeto.
- **Las pruebas que dependen de la hora o del azar no se pueden comparar.** El banco de pruebas pone el reloj y el azar.
- **La red:** el DNS de la oficina bloquea algunos dominios y tarda en ver los nuevos. Para revisar en vivo, un DNS público o `curl --resolve`, con `--max-time`.
- **Cloudflare Web Analytics** entra solo en la zona. La política de seguridad debe permitirlo, y la de datos, decirlo.
- **El plan gratis alcanza:** 100.000 peticiones al Worker y 100.000 filas escritas en D1 por día, y 10 GB en R2. Cada archivo de una página cuenta como una petición.
- **Publicar lo decide el usuario en cada ronda.** Un cambio interno que no se ve tampoco se publica por su cuenta.

## Criterios de aceptación

- **Tiempo:** con la ficha y los productos listos, una tienda queda en modo de prueba en menos de 30 minutos de máquina.
- **Tokens:** si la tienda no pide módulos nuevos, la IA no escribe backend, y los tokens se van en diseño y textos. Se miden y se reportan.
- **Arquitectura:** la prueba pasa en la plantilla y en cada tienda generada, sin pendientes. Ningún módulo, el Worker ni el panel nombran una tienda o un producto.
- **Estados:** la tienda pasa de prueba a vendiendo, y de vendiendo a abierta, solo con la ficha. Un producto sin su permiso queda él solo fuera de Google.
- **Legal desde el primer pedido:** sin escribir código, una tienda generada:
  - guarda cada pedido con su consentimiento sellado;
  - tiene PQR con plazos y la limpieza activa;
  - publica sus políticas con versión.
- **Seguridad:** sin permiso no se puede hacer nada, ni llamando al API. Se prueba con cada rol en cada tienda generada.
- **Cookies:** el inventario de una tienda generada da cero cookies en la parte pública.
- **Inventario:**
  - con el módulo encendido, no se reserva más de lo que hay, ni con dos confirmaciones a la vez;
  - cada unidad que entra o sale tiene su movimiento, con quién, cuándo y por qué;
  - lo agotado se ve en la tienda y en los catálogos sin que nadie lo marque a mano.
- **Diseño:** la primera versión cumple las reglas del punto 19, revisadas con capturas a 360, 768 y 1440 px.
- **Pruebas:** pasan las de la plantilla y las de cada tienda generada.
- **Lighthouse en celular:** 95 o más en rendimiento y 100 en accesibilidad.
- **Datos del cliente:** lo que falte sale «por confirmar», nunca inventado, y lo delicado dice su fuente.

## Límites

- **Lo publicado:** ecommer.1treu1.com y agrocamucamu.com siguen funcionando. agrocamucamu.com recibe pedidos reales y ya está abierta a Google: sus direcciones no cambian.
- **Ecommerce-camucamu:** solo se lee, y no se hace ningún commit ahí sin pedirlo.
- **El proyecto camucamu:** `D:\EPM\proyectos\camucamu` sigue de solo lectura. No se leen sus claves ni se cierra su servidor.
- **Git:** Ecommerce es repo git desde el 16 de diciembre, sin remoto. El primer commit (`3ffa9de`) es el punto para volver atrás. Commits solo si los pido.
- **Publicar:** nada nuevo sin preguntar. No tocar la redirección de 1treu1.com.
- **Nada inventado:** ni testimonios, ni reseñas, ni certificaciones, ni INVIMA, ni beneficios de salud. Las fotos de archivo llevan origen y licencia, y nunca se presentan como producto del cliente.
- **Personas:** nadie reconocible sale sin su permiso firmado, y los originales con caras no se suben a servicios externos.
- **Lo legal:** los textos que arme la plantilla son un punto de partida, no asesoría jurídica. Cada tienda los hace revisar por un abogado.
- **Secretos:** nunca van al repositorio ni se imprimen.
- **Agentes:** trabaja tú, o con 2–3 subagentes como máximo.
- **Sin sobrediseño:** nada de una plataforma con muchas tiendas ni de base central hasta que haga falta. El hub sigue aparte.
- **Regla que cambia:** en el trabajo de camucamu la regla era "no conviertas `apps/tienda` en un sistema de temas". Este pedido la invierte: ahora sí se puede, siempre que no se rompa el demo publicado.

## Decisiones antes de empezar

Con la recomendación de cada una. La spec las toma todas. Lo que cambió está en sus decisiones 11 a 15:

1. **Cómo se reparten las tiendas.** Cada tienda puede ser una copia de la plantilla con su propio Cloudflare, o todas pueden vivir en una sola plataforma. *Recomendado: la copia por tienda.*
2. **Qué diseños se aceptan primero.** *Recomendado: HTML y Figma*; capturas y sitios existentes después.
3. **Pagos.** Seguir con el pedido por WhatsApp o agregar Wompi o Mercado Pago como módulo. *Recomendado: WhatsApp por defecto y la pasarela como módulo opcional.*
4. **El demo.** ¿`apps/tienda` sigue siendo el demo público o lo reemplaza una tienda generada?
5. **Cómo entra el equipo.** *Recomendado: cuentas propias con TOTP*, ya probadas en agrocamucamu.com. Cloudflare Access, como opción.
6. **Aviso de pedido nuevo al equipo.** Correo (necesita un servicio de envío), Telegram o solo WhatsApp. En camucamu sigue sin decidir. *Recomendado: un módulo con el canal a elegir; por defecto, solo WhatsApp.*
7. **Alcance legal.** *Recomendado: solo Colombia por ahora*, con textos y plazos parametrizados para poder sumar otro país después.
8. **Inventario.**
   - ¿Viene encendido o apagado en una tienda nueva? *Recomendado: apagado*, y el generador pregunta.
   - ¿Cuándo reserva? *Recomendado: al confirmar el pedido; descuenta al enviarlo.*
   - ¿Se muestran cantidades? *Recomendado: no; solo «agotado» y, si es verdad, «Últimas unidades».*
9. **La constitución.** *Resuelta el 16 de diciembre de 2026:* los dos proyectos usan la 1.2.0, con los principios XIII y XIV.
10. **Reseñas de clientes.** Un módulo que pida la opinión por WhatsApp después de la entrega y publique solo las reales, con la autorización de cada cliente. *Recomendado: después, cuando una tienda tenga ventas entregadas.*

## Primer paso

**Hecho el 16 de diciembre de 2026.** Solo el inventario y la spec (fases 0 y 1), con todo lo hecho en camucamu hasta hoy. No se empieza de cero: se parte de `src/modulos`, `worker/`, `components/admin`, `pruebas/` y `PLANTILLA.md`. Mostrarlos antes de mover código.
