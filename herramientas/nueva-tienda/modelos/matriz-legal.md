# Matriz legal de {{nombre}}

> **Este borrador no es asesoría jurídica.** Ninguna tienda debería pasar a «vendiendo» sin que un abogado lea sus textos: términos, datos personales, cambios, envíos, cookies, y el aviso y las casillas del pedido.
>
> - **Cuándo se leyeron las normas:** el {{matriz-fecha}}, en su texto vigente (Secretaría del Senado, Gestor Normativo de Función Pública, SIC, normograma de la DIAN, relatoría de la Corte Constitucional y developers.cloudflare.com). **Si pasaron más de 6 meses desde esa fecha, vuelve a revisarla antes de usarla.**
{{#si rubro-conocido}}
> - **Lo propio de la comida y del licor** (sección 9) se leyó el 11 de diciembre de 2026, en los normogramas del INVIMA y de la DIAN, la Secretaría del Senado y las políticas de Meta y WhatsApp.
{{/si}}
> - **De dónde sale:** de la matriz legal de la tienda de la que salió esta plantilla (51 puntos), sin lo que era solo de ella. Se llenó el {{hoy}} con la ficha de {{nombre}}.
> - **Qué no cubre:** las reglas propias de lo que se vende, salvo la comida y el licor (sección 9).

## La tienda

- **Tienda:** {{nombre}}, en {{direccion-web}}. {{descripcion}}
- **Vende:** {{vendedor-nombre}} ({{vendedor-tipo}}, {{vendedor-documento}}), {{vendedor-direccion}}, {{vendedor-ciudad}}. Correo: {{vendedor-correo}}. WhatsApp: {{whatsapp}}. Instagram: {{instagram}}.
- **Responde por los datos personales:** {{responsable-datos}} ({{correo-datos}}). Mientras diga «por confirmar», responde el vendedor.
- **Despacha desde:** {{municipio}}, {{departamento}}.
- **Cómo se paga:** {{formas-de-pago}}. Medios: {{medios-de-pago}}. La página no cobra: el pedido se arma en ella y se confirma por WhatsApp.
- **Productos:** {{productos}}.

{{tabla-productos}}

{{#si con-permisos}}
**Permisos**

{{tabla-permisos}}
{{/si}}
{{#no con-permisos}}
La ficha no tiene permisos. Si un producto necesita uno (suele pasar con comida, bebidas, cosméticos, aseo y medicamentos), va en `expediente.permisos` de `src/negocio.ts`.
{{/no}}

**Qué falta para recibir pedidos («vendiendo»)**

{{falta-vender}}

**Qué falta para salir en Google («abierta»)**

{{falta-google}}

{{#no vendedor-listo}}
Mientras no se sepa quién vende (tipo, nombre y documento), la factura y el registro de bases de datos (sección 7) quedan por confirmar.
{{/no}}

## Cómo se lee

Cada punto trae la norma, lo que pide y lo que hace la tienda. Los números 1 a 51 son los de la matriz original; A y L, los de comida y licor. El estado dice quién lo cumple:

- **Hecho:** la plantilla lo hace sola, desde el primer pedido.
- **Equipo:** lo hace el equipo; el panel ayuda.
- **Confirmar:** lo decide el dueño, el contador o el abogado (dice quién).
- **Apagado:** el módulo está apagado en esta tienda. Si se enciende, aplica.

Al final de cada sección va la confianza: **alta** si el texto se leyó completo; **media** si es una interpretación.

## 1. Datos personales: Ley 1581 de 2012 y Decreto 1377 de 2013

El Decreto 1377 está compilado en el Decreto 1074 de 2015, arts. 2.2.2.25.1.1 a 2.2.2.25.6.2. Va primero el número compilado y, entre paréntesis, el original.

| # | Norma | Qué pide | Qué hace la tienda | Estado |
|---|---|---|---|---|
| 1 | [Ley 1581][l1581] art. 9; [D. 1074][d1074] arts. 2.2.2.25.2.2 y 2.2.2.25.2.4 | Autorización previa, expresa e informada, que se pueda consultar después. El silencio no vale | Casilla propia y sin marcar para los datos, en `/pedido/` y en `/reclamos/` | Hecho |
| 2 | Ley 1581 art. 17 lit. b; D. 1074 art. 2.2.2.25.2.5 | Pedir y conservar la prueba de la autorización | Registro que solo agrega filas: texto de la casilla, versión y huella SHA-256 de la política, hora del servidor, IP y navegador, con un sello. En el pedido, «Descargar la prueba» | Hecho |
| 3 | [SIC, casillas premarcadas][sic-casillas] | Una casilla premarcada no es consentimiento. Aceptar la política no es autorizar | Términos, datos y, si están encendidas, promociones van en casillas aparte que empiezan sin marcar | Hecho |
| 4 | Ley 1581 art. 12 y parágrafo | Al pedir la autorización, informar la finalidad, los derechos y quién responde, con dirección y teléfono. Guardar la prueba de lo informado | Aviso corto bajo las casillas del pedido y de PQR, citado en la política (su versión queda en la huella). Trae nombre, NIT, correo y WhatsApp; la dirección está en la política, a un clic | Confirmar (abogado): si el aviso debe traer la dirección |
| 5 | D. 1074 art. 2.2.2.25.3.1 ([D. 1377][d1377] art. 13) | Contenido mínimo de la política (abajo) | `/politicas/datos/` trae los seis puntos con los datos de la ficha. Lo que falta dice «por confirmar» | Hecho |
| 6 | D. 1074 arts. 2.2.2.25.3.2 a 2.2.2.25.3.4 | Contenido mínimo del aviso. Conservar el modelo usado | Cada versión publicada de cada política se guarda y se ve en `/politicas/versiones/` | Hecho |
| 7 | Ley 1581 art. 14 | Consultas: 10 días hábiles, prorrogables 5 | «Solicitudes» dice cuándo vence cada una ({{dias-consulta}} días hábiles, sin festivos de Colombia) y la marca cuando faltan 2 días o menos | Hecho; el equipo responde |
| 8 | Ley 1581 art. 15 | Reclamos: 15 días hábiles, prorrogables 8. Incompleto: pedir lo que falta en 5 días; a los 2 meses sin respuesta, desistido. Leyenda «reclamo en trámite» en 2 días hábiles | Plazo de {{dias-reclamo}} días hábiles. «Reclamo en trámite» sale sola en el pedido y en «Datos personales» mientras haya un reclamo de datos abierto. El reclamo incompleto lo anota el equipo | Hecho; Equipo |
| 9 | D. 1074 art. 2.2.2.25.2.6 (D. 1377 art. 9) | Revocar o suprimir en todo momento, gratis y fácil, salvo un deber legal o contractual de conservar | Formulario en `/reclamos/` y, en el panel, «Anonimizar sus datos»: quita los datos de la persona y deja las cifras de la venta | Hecho |
| 10 | Ley 1581 art. 17 lit. d; art. 4 lit. g | Seguridad contra el acceso no autorizado | Cuentas personales con clave y código del celular, roles revisados en el servidor y registro de actividad | Hecho |
| 11 | Ley 1581 art. 17 lit. k | Manual interno de políticas y procedimientos | `manual-datos.md`, en esta carpeta | Hecho; Confirmar (abogado) |
| 12 | Ley 1581 art. 17 lit. n | Informar a la SIC las violaciones de seguridad que pongan en riesgo los datos | Paso de incidente en el manual | Equipo |
| 13 | D. 1074 art. 2.2.2.25.4.4 | Designar la persona o el área de protección de datos | La ficha dice: {{responsable-datos}}. Conviene que tenga rol Dueño o Ventas | Confirmar (dueño) |
| 14 | D. 1074 art. 2.2.2.25.2.8 | Guardar los datos solo el tiempo necesario y documentar los plazos | Tarea de cada noche con los plazos de la sección 6, publicados en la política | Hecho |
| 15 | D. 1074 art. 2.2.2.25.5.2 | Contrato de transmisión con los encargados (Cloudflare; Meta por WhatsApp) | La política los nombra y dice que pueden tener servidores fuera de Colombia. Falta aceptar el acuerdo de tratamiento de datos de Cloudflare y guardar copia | Confirmar (abogado) |
| 16 | D. 1074 art. 2.2.2.26.1.2 ([D. 090/2018][d090]) | Registro Nacional de Bases de Datos, solo si los activos totales pasan de 100.000 UVT | Nada: lo dice el contador (sección 7) | Confirmar (contador) |

**Lo que dice la norma**

- **Política** (art. 2.2.2.25.3.1), «en un lenguaje claro y sencillo», con por lo menos: (1) nombre, domicilio, dirección, correo y teléfono del responsable; (2) el tratamiento y su finalidad; (3) los derechos del titular; (4) la persona o el área que atiende; (5) el procedimiento para conocer, actualizar, rectificar, suprimir y revocar; (6) la fecha de vigencia y el «período de vigencia de la base de datos». Un cambio sustancial se avisa antes; si cambia la finalidad, hace falta una autorización nueva (art. 2.2.2.25.2.2).
- **Aviso** (arts. 2.2.2.25.3.2 y 2.2.2.25.3.3): para cuando no se puede poner la política a disposición; se da a más tardar al recoger los datos. Trae el responsable y su contacto, el tratamiento y su finalidad, los derechos, y cómo consultar la política y sus cambios. Si se piden datos sensibles, dice que responder es facultativo. No exime de dar a conocer la política. El modelo se conserva mientras se traten datos con él (art. 2.2.2.25.3.4).
- **Autorización:** «previa e informada», por «cualquier medio que pueda ser objeto de consulta posterior» (Ley 1581 art. 9). Vale por escrito, oral o «mediante conductas inequívocas», y «En ningún caso el silencio podrá asimilarse a una conducta inequívoca» (art. 2.2.2.25.2.4). Se informan «todas las finalidades específicas» (art. 2.2.2.25.2.2). Se conserva la prueba de la autorización y de lo que se informó, y se da copia si la piden (art. 12 parágrafo). La Ley 1581 (art. 10) no trae una excepción por «ejecución del contrato»: los datos del pedido también necesitan autorización.
- **Deberes del responsable** (art. 17, son 15): hábeas data, prueba de la autorización, informar la finalidad y los derechos, seguridad, deberes frente al encargado (lit. e a i), tramitar consultas y reclamos, manual interno, avisar al encargado si un dato está en discusión, informar el uso dado, avisar a la SIC los incidentes y cumplir sus instrucciones. Además, designar la persona o el área (art. 2.2.2.25.4.4) y poder demostrar las medidas (responsabilidad demostrada, art. 2.2.2.25.6.1).

| Trámite | Plazo | Prórroga |
|---|---|---|
| Consulta (art. 14) | 10 días hábiles desde el recibo | Hasta 5 días hábiles más, avisando el motivo y la fecha nueva |
| Reclamo (art. 15) | 15 días hábiles desde el día siguiente al recibo | Hasta 8 días hábiles más, avisando el motivo y la fecha nueva |
| Reclamo incompleto | Pedir lo que falta dentro de los 5 días siguientes (la ley no dice «hábiles») | A los 2 meses sin respuesta, se entiende desistido |
| Reclamo que llega a quien no es competente | Trasladarlo en máximo 2 días hábiles y avisar al interesado | — |
| Leyenda «reclamo en trámite» | Ponerla en máximo 2 días hábiles y mantenerla hasta decidir | — |
| Consulta gratis (art. 2.2.2.25.4.2) | Al menos una vez cada mes calendario, y cada vez que la política cambie de fondo | — |

La queja ante la SIC procede solo después de agotar la consulta o el reclamo ante el responsable (art. 16).

- **¿Una sola casilla para términos y datos?** Ninguna norma lo prohíbe en forma expresa. Pero la SIC dice que aceptar la política «no necesariamente significa que el Titular del dato autorizó el Tratamiento», y la Ley 2300 (art. 5 par. 2) pide aceptar las promociones de manera explícita y sin condicionar la compra. Por eso van separadas.
- **¿Se puede guardar la IP como prueba?** Sí, con condiciones. La SIC trata como dato personal la navegación que, sumada a otros datos, identifica a alguien ([concepto 16-172268][sic-cookies]). A favor: la Ley 1480 (art. 50 lit. e) pide probar «la identidad plena del consumidor» y «su voluntad expresa de contratar», y la Ley 527 (art. 11) mira cómo se identifica al iniciador. Condiciones: finalidad escrita («prueba del consentimiento y seguridad»), ningún otro uso, acceso solo de Dueño y Ventas, borrado junto con la prueba que respalda, y solo lo necesario (art. 2.2.2.25.2.1). La tienda las cumple.

**Confianza:** alta en el contenido mínimo, los plazos y los deberes (texto leído en el Gestor Normativo). Media en las casillas separadas (criterio de la SIC, no una regla expresa) y en la IP (interpretación).

## 2. Cookies y lo que guarda el navegador

| # | Norma | Qué pide | Qué hace la tienda | Estado |
|---|---|---|---|---|
| 17 | Ley 1581 arts. 4 y 9; concepto SIC 16-172268 | No hay norma sobre cookies. Si una cookie o una huella recoge datos personales, aplica la Ley 1581 | La parte pública no pone cookies propias (`npm run cookies` lo revisa). `/politicas/cookies/` dice lo que guarda el navegador. No hay aviso de cookies mientras no haya terceros que sigan a la persona | Hecho |
{{#si anuncios}}
| 18 | Ley 1581 arts. 9 y 26; D. 1074 art. 2.2.2.25.2.2 | Meta Pixel o Google Ads: autorización previa y separada antes de cargarlos | Con el ID de Google Tag Manager sale un aviso con «Aceptar» y «Rechazar» iguales, y nada de Google ni de Meta carga antes del sí. La decisión queda solo en el navegador (`{{slug}}-anuncios`), no en el registro de autorizaciones | Confirmar (abogado): si eso basta como prueba (art. 2.2.2.25.2.5) |
{{/si}}
{{#no anuncios}}
| 18 | Ley 1581 arts. 9 y 26; D. 1074 art. 2.2.2.25.2.2 | Meta Pixel o Google Ads: autorización previa y separada antes de cargarlos | Los anuncios están apagados: no carga nada de Google ni de Meta, aunque se ponga un ID | Apagado |
{{/no}}
| 19 | [Cloudflare Turnstile][cf-ts-pre] | Por defecto entrega un token de un solo uso. La cookie `cf_clearance` solo aparece con la «pre-clearance», que viene apagada | La plantilla no usa Turnstile. Si se agrega, va sin pre-clearance y se repite `npm run cookies` | Hecho |
| 50 | [Cloudflare Web Analytics][cf-rum] | El script no guarda nada en el navegador ni lee cookies, `localStorage` ni la IP | Si está encendido (`medicion.cloudflare`), la política lo menciona | Hecho |

- **No hay una norma colombiana ni una guía de la SIC dedicada a cookies.** La [guía de la SIC sobre comercio electrónico][sic-guia-ce] (2019) no las menciona. El concepto SIC 16-172268 (9 de agosto de 2016) dice que las cookies «eventualmente podrían conformar una base de datos» si recogen datos personales; entonces rigen los principios del art. 4 de la Ley 1581. Si no recogen datos personales, no hay autorización que pedir: basta informar.
- **Meta Pixel o Google Ads** recogen identificadores y navegación para publicidad: es otra finalidad. Hace falta autorización previa, expresa e informada solo para eso (art. 9; art. 2.2.2.25.2.2); un aviso que no cargue nada antes del sí, con «Aceptar» y «Rechazar» del mismo tamaño y nada premarcado; guardar la prueba (art. 2.2.2.25.2.5) y dejar retirarla en cualquier momento (art. 2.2.2.25.2.6); y actualizar la política (finalidad, terceros, datos que salen del país). La Ley 1581, art. 26, prohíbe transferir datos a países sin un nivel adecuado de protección, salvo autorización «expresa e inequívoca» del titular. Confirmar (abogado) si Meta y Google son encargados o responsables.

| Lo que se guarda | ¿Datos personales? | ¿Hace falta permiso? |
|---|---|---|
| `{{slug}}-carrito` y `{{slug}}-destino` (`localStorage`): el carrito y el municipio de entrega | Se quedan en el aparato; la tienda no los recibe | No. Se informa |
{{#si alcohol}}
| `{{slug}}-mayor`: que confirmó tener 18 años | Igual | No. Se informa |
{{/si}}
{{#si medicion}}
| Medición propia: huella del día (IP, navegador y sal del día) sin guardar la IP; `sesion` de la pestaña y `no-medir`; visitas borradas a los 400 días | Seudónima por un día | No: la sal se destruye al empezar el día siguiente y la huella ya no se puede rehacer. Respeta GPC y Do Not Track, y se apaga desde la política |
{{/si}}
{{#si anuncios}}
| `{{slug}}-anuncios`: si aceptó o rechazó las cookies de los anuncios | Lo que carguen Google y Meta, sí | Sí, antes de cargarlos |
{{/si}}
| Cookies `sesion` y `paso` del panel (`/admin`) | Son del equipo, no de los clientes | No. Se informan |

**Confianza:** alta en que aplica la Ley 1581. Media en que no exista una guía de cookies (es una ausencia: se buscó y no se encontró) y en Turnstile (la documentación no dice si pone cookies en el modo por defecto, aunque dice que se apoya en cookies y `localStorage`).

## 3. Comercio electrónico: Ley 1480 de 2011, con los cambios de la Ley 2439 de 2024

La Ley 2439 se publicó el 19 de diciembre de 2024. Los literales b), g) y h) del art. 50 rigen desde cuatro meses después.

| # | Norma | Qué pide | Qué hace la tienda | Estado |
|---|---|---|---|---|
| 20 | [Ley 1480][l1480b] art. 50 lit. a | Nombre o razón social, NIT, dirección de notificación judicial, teléfono y correo | El pie de cada página («Quién vende») y los términos muestran nombre, NIT, dirección, correo y WhatsApp. Si las notificaciones judiciales van a otra dirección (`vendedor.notificaciones`), esa no sale en ninguna página | Hecho; Confirmar (abogado) si hay otra dirección |
| 21 | Ley 1480 art. 50 lit. b ([Ley 2439][l2439] art. 4) | Si hay imágenes del producto, decir en qué escala están | Fila «Fotos: De referencia, no están a escala» en cada producto y en los términos | Hecho |
| 22 | [Ley 1480][l1480] art. 26 y art. 50 lit. c | Precio total en pesos, con todos los impuestos. El envío, aparte | Fichas, carrito, resumen y términos. El envío se estima aparte y se confirma por WhatsApp | Hecho; Confirmar (contador) el IVA |
| 23 | Ley 1480 art. 50 lit. c; D. 1074 art. 2.2.2.37.8 | Medios de pago y plazo de validez de la oferta y del precio | Términos: medios de pago ({{medios-de-pago}}); el precio que se ve al pedir es el de ese pedido, y el del envío queda fijo al confirmarlo | Hecho |
| 24 | Ley 1480 art. 50 lit. d | Condiciones generales accesibles, imprimibles y descargables, antes y después de comprar | `/politicas/terminos/` con su versión; las anteriores siguen en `/politicas/versiones/` | Hecho |
| 25 | Ley 1480 art. 50 lit. d | Resumen del pedido antes de terminar, corregible, imprimible o descargable | Resumen en `/pedido/`; al pedir, un recibo que se imprime o se guarda en PDF, y el mensaje de WhatsApp | Hecho |
| 26 | Ley 1480 arts. 48 y 50 lit. d | Aceptación expresa, inequívoca y verificable, con prueba | Casilla de términos, guardada en el registro (punto 2) | Hecho |
| 27 | Ley 1480 art. 50 lit. d | Acuse de recibo a más tardar el día calendario siguiente, con tiempo de entrega, precio exacto con impuestos, envío y forma de pago | El mensaje de «Confirmado» trae todo eso y queda escrito en el panel. La lista marca «Acuse pendiente» en los pedidos «Nuevo» de días anteriores. Lo envía el equipo desde el WhatsApp de la tienda | Equipo |
| 28 | Ley 1480 art. 50 lit. e; art. 46 num. 3 | Prueba de la relación comercial (identidad, voluntad, pago, entrega) en soporte duradero, por el tiempo de los documentos de comercio | Pedido en la base con estados, pago, guía, entrega e historial. «Descargar CSV» en Pedidos | Hecho; las copias, Equipo |
| 29 | Ley 1480 art. 50 lit. g (Ley 2439 art. 4) | PQR con número de radicado, fecha, hora y forma de seguimiento | `/reclamos/` da el radicado (`PQR-…` o `HD-…`) con fecha y hora; `/reclamos/estado/` dice en qué va | Hecho |
| 30 | Ley 1480 art. 50 lit. h (Ley 2439 art. 4) | Entregar en el plazo aceptado, o en 30 días calendario si no hubo plazo. Si no, el cliente cancela y recibe todo en 15 días calendario | Términos, envíos y cambios lo dicen | Hecho |
| 31 | Ley 1480 art. 50 parágrafo | Enlace visible a la SIC | En el pie de cada página | Hecho |
| 32 | Ley 1480 art. 47 (Ley 2439 art. 3; [C-192/2026][c192]) | Retracto: el dinero se devuelve en máximo 15 días calendario | `/politicas/cambios/`, producto por producto | Hecho |
| 33 | Ley 2439 art. 5 | Devolver el dinero por el medio de pago que prefiera el consumidor | Cambios y términos lo dicen. El medio que elige el cliente se anota en las notas del pedido | Hecho |
| 34 | Ley 1480 art. 51; D. 1074 arts. 2.2.2.51.1 a 2.2.2.51.8 ([D. 587/2016][d587]) | Reversión del pago: queja en 5 días hábiles, constancia con fecha y causal, 15 días hábiles para reversar | Tipo «Reversión del pago» en `/reclamos/`: el radicado, con su fecha y hora, es la constancia | Hecho; Confirmar (abogado) si aplica a su forma de pago |
| 35 | Ley 1480 arts. 8, 11 y 58 num. 5 lit. c; D. 1074 arts. 2.2.2.32.2.2, .2.8 y .2.9 ([D. 735/2013][d735]) | Garantía: respuesta escrita en 15 días hábiles, reposición en 10, devolución del dinero en 15. En perecederos, hasta el vencimiento | `/politicas/cambios/`, con esos plazos | Hecho |
| 36 | Ley 1480 art. 43 num. 1 | Es ineficaz la cláusula que limita la responsabilidad legal del proveedor | La foto «apenas lo recibas» se pide como ayuda: «no es una condición» | Hecho; Confirmar (abogado) |
| 37 | Ley 1480 art. 58 num. 5 lit. c | Responder la reclamación del consumidor en 15 días hábiles | «Solicitudes» cuenta {{dias-pqr}} días hábiles | Hecho; el equipo responde |
| 38 | D. 1074 art. 2.2.2.37.10 (D. 1499/2014) | Si el cliente la pide, copia de las condiciones del contrato en 3 días | Los términos lo prometen. «Descargar la prueba» del pedido trae el texto de cada política aceptada | Equipo |

- **Otros literales del art. 50:** lit. b, si una norma especial fija información mínima, va también en el medio electrónico, salvo el lote y el vencimiento en los alimentos; los perecederos se entregan antes de vencer; se informa la validez de la oferta y la disponibilidad. Lit. d, derecho a cancelar antes de concluir; prohibido presumir la voluntad o tomar el silencio como consentimiento. Lit. f, seguridad de la información y de la transacción: el proveedor responde por las fallas de los medios que dispuso.
- **Retracto (art. 47):** 5 días hábiles desde la entrega; el cliente devuelve el producto como lo recibió y paga el transporte. El dinero se devuelve en máximo 15 días calendario, contados «desde el momento en que ejerció el derecho y haya cumplido con las obligaciones: i) suministrar los datos correctos y completos requeridos por el proveedor para efectuar el proceso, ii) la devolución del producto», sobre el medio de pago usado o el acordado. La C-192 de 2026 (24 de junio de 2026) dijo que ese plazo aplica «de manera uniforme a todas las modalidades de contratación previstas en el artículo 47».
{{#si sin-retracto}}
- **Productos sin retracto:** la plantilla deja escoger tres razones: perecedero, hecho a la medida o de uso personal. Estas fuentes citan del art. 47 el num. 4 (bienes que «puedan deteriorarse o caducar con rapidez»), el 6 («bienes perecederos») y el 7 (uso personal). Confirmar (abogado) la razón de cada producto de la tabla de arriba, y en especial «a la medida».
{{/si}}
- **Reversión del pago** (D. 1074, arts. 2.2.2.51.1 a 2.2.2.51.10): procede en compras por «internet, PSE, Call Center» u otra tienda virtual, pagadas con «tarjeta de crédito, débito o cualquier otro instrumento de pago electrónico», por fraude, operación no solicitada, producto no recibido, que no corresponde o defectuoso. No procede por canales presenciales, y solo si el proveedor y el emisor están domiciliados en Colombia. El proveedor «deberá emitir constancia de la presentación de la misma, con indicación de la fecha y causal».
{{#si pago-acordado}}
- **Con el pago acordado por WhatsApp** (por ejemplo, una transferencia desde la app del banco), el texto no resuelve si aplica: nombra PSE e «instrumento de pago electrónico». Igual se recibe la queja y se da la constancia: cuesta poco y cubre el caso.
{{/si}}
{{#si contra-entrega}}
- **Contra entrega,** la norma no dice nada del pago al recibir. Confirmar (abogado).
{{/si}}
- **Garantía** (arts. 7 a 11; D. 1074 arts. 2.2.2.32.1.1 y siguientes): en perecederos dura hasta «la fecha de vencimiento o expiración»; si no se anunció, 1 año en productos nuevos. Respuesta por escrito en 15 días hábiles, «con las pruebas en que se basa»; reposición en 10 días hábiles y devolución del dinero en 15, desde que el cliente pone el bien a disposición; reparación en 30 días hábiles (no aplica a alimentos). Negar la garantía porque el cliente avisó tarde puede ser abusivo (art. 43 num. 1).
- **PQR:** las de consumo, en 15 días hábiles (art. 58 num. 5 lit. c); por medios electrónicos, la reclamación «se entenderá presentada por escrito» (lit. b). Las que no son de consumo siguen la [Ley 1755 de 2015][l1755] (art. 32 para organizaciones privadas, y art. 14): 15 días; 10 si se piden documentos o información.
- **Precio** (art. 26): «El proveedor está obligado a informar al consumidor en pesos colombianos el precio de venta al público, incluidos todos los impuestos y costos adicionales [...]. El precio debe informarse visualmente y el consumidor solo estará obligado a pagar el precio anunciado.»
- **Ventas a distancia** (D. 1499 de 2014, en el D. 1074 arts. 2.2.2.37.8 a 2.2.2.37.10): antes de aceptar se informan, entre otras, «las formas de pago que se pueden utilizar», «la existencia del derecho a la reversión del pago» y «el plazo de validez de la oferta y del precio». La copia de las condiciones se entrega «dentro de los tres (3) días siguientes».

**Confianza:** alta en los textos de los arts. 26, 47, 50 y 51 y de los decretos (leídos completos). Media en si la reversión aplica a las transferencias y en el alcance de la escala en las fotos de producto.

## 4. Validez de la casilla y conservación: Ley 527 de 1999

| # | Norma | Qué pide | Qué hace la tienda | Estado |
|---|---|---|---|---|
| 39 | [Ley 527][l527] arts. 5, 14 y 15 | No se niega validez a una aceptación por ser un mensaje de datos | Casilla y registro (punto 2) | Hecho |
| 40 | Ley 527 arts. 8, 9, 11, 12 y 13 | Integridad y conservación: accesible, en su formato, con origen, destino, fecha y hora. Se puede guardar a través de terceros | Huella SHA-256 del texto, sello de cada fila, hora del servidor, número del pedido, celular, IP y navegador; versiones publicadas que no cambian. La base de Cloudflare hace de tercero | Hecho |

- Art. 5: «No se negarán efectos jurídicos, validez o fuerza obligatoria a todo tipo de información por la sola razón de que esté en forma de mensaje de datos». Art. 14: «la oferta y su aceptación podrán ser expresadas por medio de un mensaje de datos»; el art. 15 dice lo mismo de toda declaración de voluntad.
- Art. 6: si la ley pide escrito, basta un mensaje de datos «accesible para su posterior consulta». Art. 7: vale un método que identifique al iniciador, «tanto confiable como apropiado»; la Ley 1581 y la Ley 1480 no piden firma para esta compra.
- Arts. 8 y 9: «alguna garantía confiable» de que la información quedó «completa e inalterada». Arts. 10 y 11: los mensajes de datos son prueba y se valoran por cómo se generaron, archivaron y comunicaron, por su integridad y por cómo se identifica al iniciador. Art. 12: accesible, en su formato o en uno que la reproduzca con exactitud, con origen, destino, fecha y hora. Art. 13: también «a través de terceros».

**Confianza:** alta en los artículos. Media en que una casilla sea prueba suficiente: depende de cómo se conserve, y la SIC pide poder demostrar la identidad.

## 5. Promociones por WhatsApp: Ley 2300 de 2023

| # | Norma | Qué pide | Qué hace la tienda | Estado |
|---|---|---|---|---|
{{#si promociones}}
| 41 | [Ley 2300][l2300] art. 5 par. 3 y art. 3 | Promociones solo de lunes a viernes de 7:00 a. m. a 7:00 p. m. y sábados de 8:00 a. m. a 3:00 p. m. Nunca domingos ni festivos | La política lo promete. La tienda no manda promociones ni mira la hora: las manda el equipo, a mano | Equipo |
| 42 | Ley 2300 arts. 3 y 5 | No más de una vez al día, ni por varios canales en la misma semana | La política promete «máximo una vez al día». Lo cuida quien las manda | Equipo |
| 43 | Ley 2300 art. 5 par. 2 | No obligar a recibirlas para comprar. Aceptación explícita. Un medio fácil para darse de baja | Casilla opcional y sin marcar. «Responde BAJA» y, en el panel, «Dejar de mandarle promociones», que deja una fila nueva en el registro | Hecho; Equipo |
{{/si}}
{{#no promociones}}
| 41 a 43 | [Ley 2300][l2300] arts. 3 y 5 | Horario, frecuencia y aceptación explícita de las promociones | Las promociones están apagadas: no hay casilla y la política no las nombra | Apagado |
{{/no}}

- **Art. 5:** la ley aplica «en los mismos términos» al envío de mensajes publicitarios por SMS, «mensajería por aplicaciones web», correos y llamadas (así en el [texto de Función Pública][l2300fp]; el del Senado tiene una línea cortada). Par. 3: solo dentro de los horarios del art. 3.
- **Art. 3:** «de lunes a viernes y de 7:00 a. m. a 7:00 p. m., y sábados de 8:00 a. m. a 3:00 p. m., excluyendo cualquier tipo de contacto con el consumidor los domingos y días festivos». No contactar «mediante varios canales dentro de una misma semana ni en más de una ocasión durante el mismo día».
- **Art. 5 par. 2:** no se puede obligar a aceptar mensajes comerciales al comprar, «salvo aquellos asuntos estrictamente relacionados con el bien o servicio adquirido»; se deben «saber y aceptar de manera explícita»; y debe haber un mecanismo «ágil, sencillo y eficiente» para cancelarlas. El art. 8 exceptúa «enviar información solicitada por el consumidor».
- Rige desde el 10 de octubre de 2023. La C-278 de 2024 la declaró exequible por el cargo analizado.
- **¿Y WhatsApp?** Es mensajería por aplicación: aplica a las promociones. Los mensajes del pedido (acuse, pago, guía, entrega) están «estrictamente relacionados» con la compra. Aun así, conviene mandarlos en ese horario.

**Confianza:** alta en el horario y en que aplica a WhatsApp. Media en la frecuencia: el art. 3 la escribe para los «gestores de cobranza» y el art. 5 la extiende «en los mismos términos». Confirmar (abogado); mientras tanto, se aplica.

## 6. Cuánto tiempo se guarda

| # | Norma | Qué pide | Qué hace la tienda | Estado |
|---|---|---|---|---|
| 44 | [C. de Comercio][ccom] art. 60; [Ley 962][l962] art. 28; Ley 1480 art. 50 lit. e | Conservar 10 años los libros, los papeles y la prueba de la venta | La tarea de cada noche quita los datos de la persona {{anos-venta}} años después del último movimiento del pedido; quedan las cifras | Hecho; Confirmar (abogado) si el vendedor es comerciante |
| 51 | [Cloudflare D1 Time Travel][cf-d1tt] | El historial de la base dura 30 días (plan de pago) o 7 (gratis), y no se puede apagar | La política dice que lo borrado puede seguir hasta {{dias-copias}} días en las copias de recuperación | Hecho |

- **C. de Comercio, art. 60:** los libros y papeles «deberán ser conservados cuando menos por diez años, contados desde el cierre de aquéllos o la fecha del último asiento, documento o comprobante». **Ley 962, art. 28:** lo mismo, en papel o en un medio electrónico que garantice su reproducción exacta; «Igual término aplicará en relación con las personas, no comerciantes, que legalmente se encuentren obligadas a conservar esta información». **Ley 1480, art. 50 lit. e:** la prueba de la venta, «por el mismo tiempo que se deben guardar los documentos de comercio». Por eso se toman 10 años aunque el vendedor no sea comerciante.
- **Tributario:** la Ley 962, art. 46 (modificado por la Ley 1819 de 2016), remite al art. 632 del Estatuto Tributario: el término de firmeza de la declaración, más corto. Queda cubierto.
- **Límite:** solo el tiempo «razonable y necesario»; cumplida la finalidad, se suprime, salvo un deber legal o contractual (art. 2.2.2.25.2.8).
- **Para fijar los demás plazos:** la facultad sancionatoria caduca «a los tres (3) años de ocurrido el hecho» ([CPACA][cpaca] art. 52), y las demandas de consumo van dentro del año siguiente al vencimiento de la garantía o al fin del contrato (Ley 1480 art. 58 num. 3).

**Lo que hace la tarea de cada noche** (3 a. m. de Colombia, con los plazos de `src/modulos/legal/plazos.ts`):

| Qué | Qué le pasa | Cuándo | Fundamento |
|---|---|---|---|
| Pedido de prueba | Se borra | Pasado {{dias-prueba}} día de hecho | Datos mínimos |
| Pedido «Nuevo» que nadie confirmó, con sus autorizaciones, IP y navegador | Se borra | {{dias-sin-confirmar}} días después de hecho | No hubo venta. Art. 2.2.2.25.2.8 |
| Pedido cancelado | Queda sin los datos de la persona | {{anos-cancelado}} años después de cancelado | CPACA art. 52; Ley 1480 art. 58 num. 3 |
| Cualquier otro pedido, como los vendidos | Queda sin los datos de la persona; quedan las cifras | {{anos-venta}} años después de su último movimiento (entrega, devolución o reembolso) | C. de Comercio art. 60; Ley 962 art. 28; Ley 1480 art. 50 lit. e |
| Autorizaciones de un pedido o de una solicitud | Siguen a su pedido o solicitud | Lo mismo | Ley 1581 art. 17 lit. b; art. 2.2.2.25.3.4 |
| PQR y solicitudes de datos ya respondidas | Quedan sin datos de la persona, sin lo que escribió y sin lo que se le respondió | {{anos-solicitud}} años después de respondidas, o cuando se anonimice la venta a la que se refieren | Ley 1480 art. 58; Ley 1581 art. 16; CPACA art. 52 |
{{#si promociones}}
| Retiros de promociones hechos en el panel | Quedan sin datos de la persona | {{anos-retiro}} años después | Responsabilidad demostrada (art. 2.2.2.25.6.1); CPACA art. 52 |
{{/si}}
| Actividad del panel | Se borra | {{anos-actividad}} años después | CPACA art. 52 |
{{#si medicion}}
| Visitas de la medición propia | Se borran (lo hace la primera visita de cada día, no la tarea) | 400 días después | Sección 2 |
{{/si}}

**Lo que no hace la tarea**, para que el abogado diga si hace falta: no quita antes las notas internas de los pedidos vendidos (la matriz original proponía hacerlo a los 2 años); no borra los datos de las cuentas del equipo que se desactivan; no anonimiza una solicitud que nunca se marcó «Respondida»; y no toca las copias descargadas (CSV, archivos de una persona o copias de la base), que siguen los mismos plazos a mano.

**Confianza:** alta en los 10 años y en los 3 años. Los demás plazos son propuestas razonables, no mandatos. Confirmar (abogado).

## 7. Impuestos, factura y registro de bases de datos: lo revisa el contador

Lo que diga va en `expediente.impuestos` de `src/negocio.ts`: `iva`, `factura` y `activosDeMasDe100000Uvt`, cada uno «si», «no» o «por-confirmar».

| # | Norma | Qué pide | Qué hace la tienda | Estado |
|---|---|---|---|---|
| 45 | D. 1625/2016 art. 1.6.1.4.2 ([Res. DIAN 227/2025][r227] art. 1.5.1.1.3.3) | Expedir factura, si el vendedor está obligado | La tienda no factura: si hace falta, el vendedor la expide por fuera | Confirmar (contador) |
| 46 | Res. DIAN 227/2025 art. 1.5.1.12.3; [Res. DIAN 165/2023][r165] | Pedir nombre, tipo y número de identificación y correo solo si el comprador quiere la factura a su nombre | No los pide | Hecho |

- **Obligados a facturar** (art. 1.5.1.1.3.3), «por todas y cada una de las operaciones»: «Los responsables del Impuesto sobre las Ventas (IVA)»; «Todas las personas o entidades que tengan la calidad de comerciantes [...] o enajenen bienes producto de la actividad agrícola o ganadera, independientemente de su calidad de contribuyentes o no contribuyentes»; y «Los comerciantes [...] en las ventas a consumidores finales». Quien está obligado expide factura electrónica con validación previa (art. 1.5.1.2.1.1).
- **No obligados** (art. 1.5.1.1.3.4): bancos, cooperativas (en sus operaciones financieras), algunas personas naturales, transporte urbano, prestadores del exterior y juntas de acción comunal.
{{#si sin-animo-de-lucro}}
- Las asociaciones y demás entidades sin ánimo de lucro **no** están en esa lista.
{{/si}}
{{#si persona}}
- Algunas personas naturales sí están en esa lista: el contador dice, con el RUT, si es el caso.
{{/si}}
- **Datos del comprador** (art. 1.5.1.12.3): solo si pide la factura a su nombre se le piden «únicamente» el nombre o razón social, el tipo y número de identificación y el correo; si no la pide, «no habrá lugar a pedir los datos». Si algún día se piden, la política de datos suma esa finalidad.
- **Conservación** (art. 1.5.1.11.2): según el art. 632 del Estatuto Tributario y el art. 46 de la Ley 962, con las condiciones de los arts. 12 y 13 de la Ley 527.
- **IVA:** los precios se muestran con todos los impuestos (punto 22). Si el vendedor es responsable de IVA, el contador revisa que estén bien.

**Registro Nacional de Bases de Datos** (punto 16):

- D. 1074 art. 2.2.2.26.1.2, modificado por el D. 090 de 2018, art. 1: se inscriben las bases de «a) Sociedades y entidades sin ánimo de lucro que tengan activos totales superiores a 100.000 Unidades de Valor Tributario (UVT). b) Personas jurídicas de naturaleza pública». El D. 090 busca «excluir las sociedades y entidades sin ánimo de lucro que cumplan lo establecido para las micro y pequeñas empresas».
- UVT de 2026: $52.374 ([Resolución DIAN 238 de 2025][r238]). Umbral: **$5.237.400.000 en activos totales**. La norma no dice con qué corte se miden los activos.
- Si pasa el umbral, cada base (pedidos, autorizaciones, PQR y solicitudes, equipo y, si se miden, visitas) se inscribe «dentro de los dos (2) meses siguientes, contados a partir de su creación» (art. 2.2.2.26.3.1).
{{#si persona}}
- El texto nombra sociedades, entidades sin ánimo de lucro y personas jurídicas públicas; no nombra a las personas naturales. Confirmar (abogado).
{{/si}}
- Quien no está obligado a inscribirse sigue obligado a todo lo demás de la Ley 1581.

**Confianza:** alta en el texto de la DIAN, en la regla del registro y en el valor de la UVT. Media en si el vendedor factura: depende de su RUT y su régimen.

## 8. Fotos, logo e imagen de las personas

| # | Norma | Qué pide | Qué hace la tienda | Estado |
|---|---|---|---|---|
| 47 | [Ley 23][l23] arts. 2, 12 ([Ley 1915][l1915]), 30 y 183 ([Ley 1450][l1450]); Decisión Andina 351 art. 31 | Las fotos son obras. Usarlas pide permiso escrito del titular, que cubre solo los usos pactados, con respeto del crédito y de la integridad | `imagenes.md` dice de quién es cada foto y trae los modelos de autorización. Las fotos de otros, con licencia, llevan su crédito (`src/data/creditos.ts`) | Confirmar (dueño) |
| 48 | Ley 23 arts. 87 y 36; [T-090/1996][t090], [T-405/2007][t405], [T-050/2016][t050] | Las personas reconocibles dan consentimiento expreso para el uso comercial de su imagen, y pueden revocarlo | Autorización individual (modelo en `imagenes.md`). Sin ella, no se publica | Confirmar (dueño) |
| 49 | Ley 23 art. 89 | Toda copia de una fotografía protegida lleva el nombre del autor y el año | Crédito al pie de la página en las fotos de otros. En las propias, depende de quién es el autor | Confirmar (dueño) |

{{#si fotos-desde-el-panel}}
Con cada foto que se sube al panel, se pide de dónde salió, con qué permiso y la casilla de que la tienda tiene derecho a usarla.

{{/si}}
- **Derecho de autor:** la Ley 23 (art. 2) protege las obras fotográficas, y la Decisión 351 las incluye entre las obras protegidas (la transcribe la [C-069 de 2019][c069]). El autor autoriza o prohíbe la reproducción y la comunicación al público, «incluyendo la puesta a disposición» (art. 12, Ley 1915 art. 3): publicar en la web es un uso que pide permiso. Puede exigir su nombre y oponerse a deformaciones, y esos derechos no se ceden (art. 30).
- **Cómo se autoriza** (art. 183, Ley 1450 art. 30): por escrito, solo para los usos, el tiempo y el territorio pactados; sin tiempo, 5 años; sin territorio, solo el país; es «inexistente» la cesión general de la producción futura. Decisión 351, art. 31: las licencias «se entenderán limitadas a las formas de explotación y demás modalidades pactadas expresamente». En una obra por encargo, el autor es el titular; se presume que transfirió los derechos a quien encargó solo si el contrato consta por escrito (art. 20, Ley 1450 art. 28). Ley 1915: se presume titular quien divulgó la obra con su nombre (art. 1); 70 años si el titular es una persona jurídica (art. 4).
{{#si hay-instagram}}
- Las fotos que salgan de {{instagram}} sirven solo si la tienda es su autora, o si tiene la autorización escrita de quien las tomó.
{{/si}}
- **Imagen propia:** toda persona puede impedir «que su busto o retrato se exhiba o exponga en el comercio sin su consentimiento expreso», y quien consintió «podrá revocarlo con la correspondiente indemnización de perjuicios» (art. 87). El art. 36 libera el retrato con fines culturales o de interés público; una tienda no entra ahí. La T-050 de 2016: las autorizaciones no son «una renuncia al derecho mismo». La foto de una persona reconocible es además un dato personal (Ley 1581); si es menor de edad, aplica el art. 2.2.2.25.2.9.

**Confianza:** alta en los textos de la Ley 23, la Ley 1450, la Ley 1915 y las tres sentencias (leídas en la relatoría). Media en el número de artículo de la Decisión 351 para la lista de obras (la C-069 la transcribe sin número; el art. 31 sí está identificado).

## 9. Lo propio de lo que vende

{{#si alimentos}}
### Comida y bebidas

Esto es para comida y bebidas. Si un permiso del INVIMA de esta tienda es de otra cosa (por ejemplo, cosméticos), sigue «Otros productos», abajo.

| # | Norma | Qué pide | Qué hace la tienda | Estado |
|---|---|---|---|---|
| A1 | [Res. 2674/2013][r2674] art. 37 (Res. 3168/2015); [Res. 719/2015][r719] | Todo alimento que se vende al consumidor necesita notificación (NSA), permiso (PSA) o registro sanitario (RSA), según su riesgo. Solo se libran las frutas frescas sin transformar. Es «fraudulento» el alimento que se «publicita o promociona» sin su número | Cada producto dice qué permiso tiene. Sin permiso vigente se puede pedir, pero no sale en Google ni en los catálogos y aparece en «Qué falta». El panel avisa 90, 30 y 7 días antes de que venza | Hecho; Confirmar (dueño) cada número |
| A2 | Ley 1480 art. 50 lit. b (Ley 2439); [Res. 5109/2005][r5109] num. 5.8 | La información mínima de la norma especial va también en la web, salvo el lote y el vencimiento. El número del permiso va en el rótulo | La página del producto no muestra el número por sí sola: va en sus «Detalles» (el campo `ficha` del producto) | Equipo |
| A3 | [Res. 810/2021][r810] (Res. 2492/2022) | Tabla nutricional y sellos en los alimentos envasados. Exentos: un solo ingrediente sin aditivos, mínimamente procesados (incluye los congelados) y típicos o artesanales, salvo que hagan declaraciones nutricionales o de salud | Nada propio: la foto de la etiqueta completa y la tabla van en la ficha del producto | Equipo; Confirmar (INVIMA) si aplica |
| A4 | Res. 810 arts. 6, 19 y 23 a 26; Res. 5109 art. 4 num. 2; Ley 1480 arts. 29 y 30 | Nada de que «alivia, trata o cura», ni «saludable». Solo los términos permitidos («Excelente fuente» o «rico en», «Buena fuente», «Libre de», «Bajo»…; «Alto en» no está). Lo anunciado obliga, y se prohíbe la publicidad engañosa | Regla de la plantilla: nada de beneficios para la salud ni datos sin fuente | Equipo |
| A5 | Ley 1480 art. 8, art. 47 num. 4 y 6, art. 50 lit. b | Garantía de los perecederos hasta su vencimiento. Se entregan antes de vencer. No tienen retracto | El producto dice si tiene retracto; lo congelado sale sin retracto, por perecedero | Hecho |

- **Declaraciones** (Res. 810): «Excelente fuente» de una vitamina pide al menos 30 % del VRN por 100 g o por porción (15 % por 100 mL en líquidos); «Buena fuente», 15 % (7,5 %). Responde el productor, con sus análisis (art. 34). Las declaraciones de salud piden respaldo científico y términos condicionales («puede», «ayuda», «contribuye a») (art. 23); las que no estén aprobadas necesitan aprobación del INVIMA (Res. 684 de 2012, art. 26). Un producto con sello no puede hacer ninguna (art. 25.4).
- **Etiqueta pequeña:** con menos de 77 cm² para etiquetar, la tabla y los sellos pueden ir en el empaque secundario, y el envase indica una web o un teléfono donde consultarlos (art. 31.4); con una cara principal de menos de 30 cm², el sello puede ir en un código QR o una página web (tabla 18). La tienda puede ser esa página. Revisar la Res. 2066 de 2024, que cambia el cálculo de los sellos desde el 23 de abril de 2026.
- **Si quien vende es agricultor:** el [C. de Comercio][ccom0], art. 23 num. 4, dice que no son mercantiles las ventas que hacen los agricultores de los frutos de su cosecha «en su estado natural», ni su transformación, salvo que sea por sí misma una empresa. Igual se guardan 10 años (sección 6), y la DIAN obliga a facturar a quien enajene «bienes producto de la actividad agrícola o ganadera» (sección 7). Confirmar (abogado).
{{#si congelado}}
- **Lo congelado** viaja con frío, solo por las rutas que llegan antes de que se descongele. Si llega descongelado por una demora del envío, se cambia o se devuelve el dinero (`/politicas/cambios/`).
{{/si}}
{{#si inventario}}
- **Con el inventario,** los lotes y el vencimiento se anotan si la ficha lo pide, y «¿Quién llevó este lote?» lista los pedidos de un lote por si hay que retirarlo.
{{/si}}

**Confianza:** alta en el permiso (A1) y en las declaraciones (A4). Media en mostrar el número en la web (A2: la norma es clara; aplicarla a la web es interpretación) y en el etiquetado (A3).

{{/si}}
{{#si alcohol}}
### Licor

| # | Norma | Qué pide | Qué hace la tienda | Estado |
|---|---|---|---|---|
| L1 | [Ley 124/1994][l124] arts. 1 y 3; [D. 1686/2012][d1686] art. 50 num. 2 y art. 54 num. 1; [D. 120/2010][d120] art. 15 | Prohibido vender a menores. Toda publicidad e información lo dice: «Prohíbase el expendio de bebidas embriagantes a menores de edad» | La leyenda sale en el producto, el carrito, el resumen, los términos y el mensaje de WhatsApp | Hecho |
| L2 | [Ley 30/1986][l30] art. 16 (Ley 1816/2016 art. 36); D. 1686 arts. 50 y 54 | «El exceso de alcohol es perjudicial para la salud», en la etiqueta y en toda publicidad. La etiqueta dice el grado alcohólico | La leyenda va junto a la anterior. El grado (% vol.) y el contenido van en la ficha del producto, con fotos de la etiqueta real | Hecho; Equipo |
| L3 | Ley 1480 art. 52; D. 120/2010 art. 12 (D. 780/2016 art. 2.8.6.2.7); [Ley 1801/2016][l1801] art. 38 num. 5 lit. b | Tomar «las medidas posibles para verificar la edad». Si hay duda, pedir la cédula | No deja agregar el producto sin confirmar 18 años. La casilla de edad queda en el registro (viene marcada si ya lo confirmó al agregarlo). Si el pedido llega sin confirmar, el panel lo avisa. La cédula la pide el equipo | Hecho; Equipo |
| L4 | D. 1686 art. 55 | En la publicidad, nadie que sea o parezca menor de edad ni mujeres embarazadas; no asociar el alcohol con el éxito ni la salud; nada de propiedades «medicinales, preventivas, curativas, nutritivas, terapéuticas o productoras de bienestar y salud» | Nada propio: lo cuidan las fotos y los textos | Equipo |
| L5 | [Ley 223/1995][l223] arts. 202, 203 y 215; D. 1625/2016 art. 2.2.1.3.2 ([D. 162/2024][d162]); [Ley 1762/2015][l1762] arts. 21 y 22 | Tornaguía para mover licor entre departamentos, sin excepción por cantidad. Sanción: 46 UVT por día y aprehensión del producto | Si el pedido sale de {{departamento}}, la casilla, el mensaje y la lista de empaque dicen que necesita tornaguía. La tienda no la tramita ni frena el envío | Confirmar (Secretaría de Hacienda del departamento) |
| L6 | [Políticas de comercio de Meta, «Alcohol»][meta-alcohol] | «El contenido de comercio no puede promocionar la compra, venta o comercialización de alcohol» (Marketplace, tiendas de Facebook e Instagram, catálogos de WhatsApp Business) | Lo que lleva alcohol no sale en `/catalogo.xml` | Hecho |
| L7 | [Política de WhatsApp Business][wa-politica] (actualizada el 23 de septiembre de 2026) | El alcohol es «Regulated Vertical»: «You are prohibited from messaging about any Regulated Verticals on the WhatsApp Business App». La API lo permite en una lista de países que incluye a Colombia, sin escribir a menores de 18 | Los pedidos de licor también llegan por WhatsApp | Confirmar (dueño y abogado): riesgo de bloqueo de la cuenta |

- **INVIMA:** el vino y los licores llevan registro sanitario (RSA) (D. 1686 art. 58), y su número va en el rótulo (art. 46 num. 5.4).
- **Retracto:** las bebidas cerradas no están en las excepciones del art. 47 que citan estas fuentes, así que tienen retracto. Confianza media: no se revisó la doctrina de la SIC.
- **Horarios:** no hay un horario nacional para la venta en línea; los alcaldes fijan los de la actividad económica ([Ley 1801][l1801b] art. 83 parágrafo). Revisar la ley seca local o electoral en cada fecha.
- **Tornaguía:** la expide en forma electrónica el jefe de rentas o impuestos de la Secretaría de Hacienda del departamento de origen, y queda en SIANCO (arts. 2.2.1.3.4 y 2.2.1.3.5). Preguntar también cómo se declara el impuesto en el departamento de destino, si pide estampillas (Ley 223 art. 218) y si la transportadora lleva licor.
- **Leyendas:** el decreto dice «Prohíbase», no «Prohíbese». Van en texto (no solo en la foto), horizontales, legibles y con contraste (D. 1686 art. 54 num. 2 y 3). El art. 3, parágrafo, de la Ley 124 pide a los «establecimientos» poner el texto de la ley a la vista; no está claro si aplica a una página web.

**Confianza:** alta en las leyendas, la prohibición a menores, la tornaguía y Meta. Media en la forma de verificar la edad y en el trámite de la tornaguía.

{{/si}}
### Otros productos

{{#no rubro-conocido}}
Lo que vende {{nombre}} ({{productos}}) no es comida ni licor, así que esta matriz no trae sus reglas propias. **Antes de pasar a «vendiendo» hay que investigarlas**, cada una con su fuente (la norma, el artículo, dónde se leyó y la fecha), y anotarlas aquí con el mismo formato. Pasa con cosméticos, juguetes, aparatos eléctricos, aseo, medicamentos y casi cualquier rubro. Para empezar:

- ¿Necesita un permiso o un registro para venderse? Si sí, va en `expediente.permisos`.
- ¿Tiene una etiqueta o una información mínima obligatoria? La Ley 1480 (art. 50 lit. b) pide ponerla también en la web.
- ¿Tiene una edad mínima, o algo que no se pueda decir en la publicidad?
- ¿Su garantía o su retracto tienen reglas propias?
{{/no}}
{{#si rubro-conocido}}
Si la tienda vende además algo que no es comida ni licor (cosméticos, juguetes, aparatos eléctricos…), sus reglas propias hay que investigarlas con su fuente antes de venderlo, y anotarlas aquí con el mismo formato.
{{/si}}

## 10. Lo que lee el abogado antes de «vendiendo»

Cuando los lea, anota quién y qué día en `expediente.revisionLegal` de `src/negocio.ts`.

| Texto | Qué revisa |
|---|---|
| Términos (`/politicas/terminos/`) | Que las condiciones sirvan para lo que se vende |
| Datos personales (`/politicas/datos/`) | Los datos que salen del país (Cloudflare y WhatsApp) y los plazos de la sección 6 |
| Cambios y retracto (`/politicas/cambios/`) | Qué producto no tiene retracto, y por qué |
| Envíos (`/politicas/envios/`) | Los tiempos que se prometen |
{{#si anuncios}}
| Cookies (`/politicas/cookies/`) | El aviso de los anuncios |
{{/si}}
| El aviso y las casillas del pedido y de `/reclamos/` | El texto exacto: es el que se guarda como prueba |
| `manual-datos.md` | Quién responde por qué |
| `imagenes.md` | Las autorizaciones, antes de que alguien firme |
| Esta matriz | Lo que cambió desde el {{matriz-fecha}} y cada punto que dice «Confirmar (abogado)» |

## De dónde salen los datos de la tienda

{{tabla-fuentes}}

[l1581]: https://www.funcionpublica.gov.co/eva/gestornormativo/norma.php?i=49981
[d1377]: https://www.funcionpublica.gov.co/eva/gestornormativo/norma.php?i=53646
[d1074]: https://www.funcionpublica.gov.co/eva/gestornormativo/norma.php?i=76608
[d090]: https://www.funcionpublica.gov.co/eva/gestornormativo/norma.php?i=85039
[sic-casillas]: https://www.sic.gov.co/boletin/juridico/habeas-data/el-silencio-las-casillas-%E2%80%9Cpremarcadas%E2%80%9D-por-defecto-y-la-inacci%C3%B3n-no-constituyen-el-consentimiento-conforme-con-la-ley-1581-de-2012
[sic-cookies]: https://www.sic.gov.co/recursos_user/boletin-juridico-sep2016/articulo/datos/tratamiento-datos-personales-a-traves-de-cookies.html
[sic-guia-ce]: https://www.sic.gov.co/sites/default/files/files/pdf/Guia%20SIC%20Tratamiento%20Datos%20Personales%20ComercioElectronico(1).pdf
[l1480]: http://www.secretariasenado.gov.co/senado/basedoc/ley_1480_2011.html
[l1480b]: http://www.secretariasenado.gov.co/senado/basedoc/ley_1480_2011_pr001.html
[l2439]: http://www.secretariasenado.gov.co/senado/basedoc/ley_2439_2024.html
[c192]: http://www.secretariasenado.gov.co/senado/basedoc/c-192_2026.html
[d735]: https://www.funcionpublica.gov.co/eva/gestornormativo/norma.php?i=52670
[d587]: https://www.funcionpublica.gov.co/eva/gestornormativo/norma.php?i=69037
[l1755]: http://www.secretariasenado.gov.co/senado/basedoc/ley_1755_2015.html
[l527]: http://www.secretariasenado.gov.co/senado/basedoc/ley_0527_1999.html
[l2300]: http://www.secretariasenado.gov.co/senado/basedoc/ley_2300_2023.html
[l2300fp]: https://www.funcionpublica.gov.co/eva/gestornormativo/norma.php?i=213990
[ccom]: http://www.secretariasenado.gov.co/senado/basedoc/codigo_comercio_pr001.html
[l962]: http://www.secretariasenado.gov.co/senado/basedoc/ley_0962_2005.html
[cpaca]: http://www.secretariasenado.gov.co/senado/basedoc/ley_1437_2011_pr001.html
[r227]: https://normograma.dian.gov.co/dian/compilacion/docs/resolucion_dian_0227_2025.htm
[r165]: https://normograma.dian.gov.co/dian/compilacion/docs/resolucion_dian_0165_2023.htm
[r238]: https://normograma.dian.gov.co/dian/compilacion/docs/resolucion_dian_0238_2025.htm
[l23]: https://www.funcionpublica.gov.co/eva/gestornormativo/norma.php?i=3431
[l1915]: http://www.secretariasenado.gov.co/senado/basedoc/ley_1915_2018.html
[l1450]: http://www.secretariasenado.gov.co/senado/basedoc/ley_1450_2011.html
[c069]: https://www.corteconstitucional.gov.co/relatoria/2019/c-069-19.htm
[t090]: https://www.corteconstitucional.gov.co/relatoria/1996/t-090-96.htm
[t405]: https://www.corteconstitucional.gov.co/relatoria/2007/t-405-07.htm
[t050]: https://www.corteconstitucional.gov.co/relatoria/2016/t-050-16.htm
[cf-ts-pre]: https://developers.cloudflare.com/turnstile/get-started/pre-clearance/
[cf-rum]: https://developers.cloudflare.com/speed/observatory/rum-beacon/
[cf-d1tt]: https://developers.cloudflare.com/d1/reference/time-travel/
{{#si alimentos}}
[r2674]: https://normograma.invima.gov.co/normograma/compilacion/docs/resolucion_minsaludps_2674_2013.htm
[r719]: https://normograma.invima.gov.co/normograma/compilacion/docs/resolucion_minsaludps_0719_2015.htm
[r5109]: https://normograma.invima.gov.co/normograma/compilacion/docs/resolucion_minproteccion_5109_2005.htm
[r810]: https://normograma.invima.gov.co/normograma/compilacion/docs/resolucion_minsaludps_0810_2021.htm
[ccom0]: http://www.secretariasenado.gov.co/senado/basedoc/codigo_comercio.html
{{/si}}
{{#si alcohol}}
[l124]: http://www.secretariasenado.gov.co/senado/basedoc/ley_0124_1994.html
[d1686]: https://normograma.invima.gov.co/normograma/compilacion/docs/decreto_1686_2012.htm
[d120]: https://normograma.invima.gov.co/normograma/compilacion/docs/decreto_0120_2010.htm
[l30]: https://normograma.invima.gov.co/normograma/compilacion/docs/ley_0030_1986.htm
[l1801]: http://www.secretariasenado.gov.co/senado/basedoc/ley_1801_2016.html
[l1801b]: http://www.secretariasenado.gov.co/senado/basedoc/ley_1801_2016_pr001.html
[l223]: https://normograma.dian.gov.co/dian/compilacion/docs/ley_0223_1995.htm
[d162]: https://normograma.dian.gov.co/dian/compilacion/docs/decreto_0162_2024.htm
[l1762]: http://www.secretariasenado.gov.co/senado/basedoc/ley_1762_2015.html
[meta-alcohol]: https://www.facebook.com/policies_center/commerce/alcohol
[wa-politica]: https://whatsappbusiness.com/policy/
{{/si}}
