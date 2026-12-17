# Plan técnico: cómo se construyen la tienda y el hub

> SDD fase 6 · 2026-12-09 · Responde a [spec.md](spec.md) y respeta la [constitución](../../02-constitucion.md)
> Detalle: [modelo de datos](data-model.md) · [contratos](contracts/eventos-e-integraciones.md) · [tareas](tasks.md)

## TL;DR

- **Son dos aplicaciones, las dos en Cloudflare.** La **tienda** es pública y [ya está construida](../../apps/tienda/README.md). El **hub** es privado, para ti, y espera tu primera venta.
- **Se construye** la tienda, el hub y el panel para tu celular. **Se contrata** todo lo demás.
- **Cuesta unos $100.000 al mes** en el MVP. La tienda sola, nada.
- **El MVP del hub toma unas 113 horas: 11 semanas a 10 horas semanales** ⚠️. Si empiezas el 4 de enero, queda listo en abril, antes del Día de la Madre (9 de mayo).
- **El mayor riesgo técnico es la plataforma de dropshipping.** Se prueba su conexión antes de construir el hub (T016).

## 1. Tecnologías

La tienda sigue la arquitectura de [ibccali.org](../../research/11-plataforma-referencia-ibccali.md). El panel sigue la de [Logística IBP](../../research/10-plataforma-referencia-logistica-ibp.md). Versiones consultadas en npm el 2026-12-09.

| Para qué | Tecnología | Versión | Nota |
|---|---|---|---|
| **La tienda** ✅ | | | |
| Páginas | Astro | 7.4 | Se arman una vez y quedan como archivos: rápidas y gratis |
| Carrito y pedido | React + Base UI | 19.3 · 1.9 | Solo donde hacen falta |
| Movimiento | GSAP | 3.15 | Solo en pantallas grandes |
| **El hub** | | | |
| API | Hono, en Cloudflare Workers | 4.13 | La 5.0 salió el 8 de diciembre: espera unos meses |
| Base de datos | Cloudflare D1 (SQLite) + Drizzle | 0.45 | Drizzle aún no llega a 1.0: fija la versión exacta |
| Cola y tareas programadas | Cloudflare Queues y Cron | — | Sin servidores que cuidar |
| Renovar el permiso de Mercado Libre | Durable Object | — | Garantiza que lo haga un solo proceso |
| Archivos (etiquetas, copias) | Cloudflare R2 | — | |
| Validar datos | Zod | 4.6 | Los mismos esquemas en la tienda, el panel y la API |
| Inicio de sesión | Better Auth, con su plugin OAuth | 1.7 | El mismo patrón de Logística IBP |
| Panel (PWA) | React + Vite + TanStack Router y Query | 19.3 · 8 · 1 y 5 | Se instala en el celular |
| IA | SDK de Anthropic | 1.19 | Modelo en configuración, no en el código |
| Conectar a Claude | SDK de MCP | 1.32 | Tercera etapa |
| **Las dos** | | | |
| Lenguaje | TypeScript | 6.0 | La 7.0 todavía no funciona con el revisor de Astro |
| Estilos | Tailwind CSS | 4.3 | |
| Pruebas | Vitest + Playwright | 5 · 1.65 | |

## 2. Construir o comprar

| Pieza | Decisión | Por qué |
|---|---|---|
| **Tienda** con carrito | **Construida** ✅ | Sin comisión del 2 % de Shopify, y sin mensualidad |
| **Hub** (productos, pedidos, margen, reglas) y **panel** | **Construir** | No encontré un sistema que una proveedor, contraentrega, Mercado Libre y margen real en Colombia |
| Pagos (Wompi), WhatsApp, IA, anuncios | **Comprar** | Nunca manejes tarjetas ni entrenes modelos |
| Envíos y contraentrega | **Comprar** (plataforma; después, agregador) | Necesitan transportadoras |
| Factura electrónica | **Comprar** (DIAN gratis; después, por API) | Requisito legal |
| Pasarela de pagos dentro de la tienda | **No hacer** todavía | Cobras contraentrega, o con un link por WhatsApp |

## 3. Revisión contra la constitución

| Principio | ¿Cumple? | Cómo |
|---|---|---|
| I. Ley y plataformas primero | ✅ | Bloqueo de productos sin permiso; autorizaciones guardadas; sin datos de contacto en Mercado Libre |
| II. Una persona aprueba | ✅ | No existe código que reembolse o cierre un reclamo sin un clic tuyo |
| III. Vender antes de programar | ✅ | La tienda fue primero porque sin ella no vendes por redes. El hub espera una venta: es la puerta de salida de la fase 0 en [tasks.md](tasks.md) |
| IV. Sin margen no se vende | ✅ | Se calcula antes de publicar |
| V. Un solo lugar manda | ✅ | Los canales se actualizan desde el hub |
| VI. Comprar lo común | ✅ | Sección 2 |
| VII. Costo bajo | ⚠️ | Cumple en el MVP. Con 10 pedidos diarios y el modelo de IA más caro se pasa: hay que escoger modelo (Q-20) |
| VIII. Nada se pierde | ✅ | Buzón, cola y revisión cada 15 minutos |
| IX. Tope, alarma e interruptor | ✅ | FR-033 y FR-034, desde los cimientos |
| X. Datos cuidados | ✅ | Sección 8 |
| XI. Datos con fuente | ✅ | Las tarifas son configuración con fecha |
| XII. La spec manda | ✅ | Cada tarea cita su requisito |

## 4. Arquitectura

```mermaid
flowchart LR
  CLI[Cliente] --> TIE
  subgraph CF["Cloudflare"]
    TIE["La tienda<br/>páginas estáticas"]
    subgraph Hub["El hub (un solo programa)"]
      API[API] --> BUZ[Buzón de avisos]
      BUZ --> COLA[Cola de trabajos]
      COLA --> NUC[Reglas del negocio]
      MCP[Servidor MCP] --> NUC
      NUC --> ADA[Adaptadores]
    end
    NUC <--> DB[(Base de datos D1)]
  end
  TIE -- "hoy" --> WA[WhatsApp]
  TIE -. "cuando exista el hub" .-> API
  TIE -- "catálogo" --> META[Meta y Google]
  ML[Mercado Libre] --> API
  WA --> API
  WO[Wompi] --> API
  PAN[Panel en tu celular] <--> API
  CLA[Claude] <--> MCP
  ADA --> SAL[Mercado Libre · WhatsApp · Dropshipping<br/>Wompi · Factura · Meta · IA]
```

1. **Tienda:** archivos que Cloudflare entrega desde cerca del cliente. Si el hub se cae, la tienda sigue vendiendo por WhatsApp.
2. **Buzón:** cada aviso se guarda y se responde en milisegundos. Luego la cola lo procesa, una sola vez.
3. **Reglas del negocio:** margen, estados, plazos y bloqueos. No saben nada de internet, así que se prueban fácil.
4. **Adaptadores:** uno por servicio. Cambiar de transportadora es cambiar un archivo.
5. **Revisión periódica:** cada 15 minutos busca lo que no llegó.

### Así viaja un pedido contraentrega

```mermaid
sequenceDiagram
  actor C as Cliente
  participant T as Tienda
  participant H as Hub
  participant W as WhatsApp
  participant P as Proveedor
  C->>T: Hace el pedido
  T->>H: Le pasa el pedido
  H->>H: ¿Es sospechoso?
  H->>W: "¿Confirmas tu pedido de $89.900?"
  W->>C: Mensaje con botones
  C->>W: Confirmo
  W->>H: Aviso de respuesta
  H->>P: Crea la orden
  H->>P: ¿Ya hay guía? (cada 30 minutos)
  P-->>H: Guía 12345
  H->>W: "Tu pedido va en camino"
  P-->>H: Entregado
  H->>H: Calcula la ganancia
```

Mientras no exista el hub, la tienda abre WhatsApp con el pedido escrito y tú haces el resto a mano.

## 5. Decisiones importantes

| # | Decisión | En vez de | Por qué | Qué se sacrifica |
|---|---|---|---|---|
| **ADR-01** | Hub propio | Shopify | 2 % menos por venta, y Shopify no calcula margen con contraentrega ni Mercado Libre | Tú lo mantienes |
| **ADR-02** | Dos aplicaciones: tienda y hub. El hub es un solo programa, con módulos | Microservicios, o todo en uno | Si una falla, la otra sigue | Comparten datos por la API, no directamente |
| **ADR-03** | Base de datos, cola y tareas de Cloudflare (D1, Queues, Cron) | PostgreSQL y un servidor | Una sola cuenta y USD 5 al mes | D1 es SQLite: lo que cambia junto se guarda con `batch` |
| **ADR-04** | Buzón, más revisión cada 15 minutos | Confiar en los avisos | Mercado Libre solo reintenta durante 1 hora | Algunas consultas de más |
| **ADR-05** | Todo adaptador empieza con una versión a mano (archivo o captura) | Esperar a tener la API | El hub sirve aunque un proveedor no tenga API | Algo de trabajo manual al inicio |
| **ADR-06** | Tienda como ibccali.org; panel como Logística IBP | Next.js para todo | La tienda debe abrir rápido desde un anuncio. El panel debe sentirse como una app | Dos formas de hacer pantallas, con React en ambas |
| **ADR-07** | La IA propone y tú apruebas | Bot autónomo | Un error cuesta reputación o plata | Más lento al principio |
| **ADR-08** | WhatsApp directo con Meta | Intermediario (Twilio, respond.io) | Sin mensualidad ni recargo | Configuración más larga, con un número nuevo |
| **ADR-09** | Cloudflare | Railway, Render o servidor propio | La tienda sale gratis, y ya es lo que usan las dos referencias | Mudarse después cuesta trabajo |
| **ADR-10** | Dropshipping por su API de integraciones, consultando cada 30 minutos | Copiar a mano | Ver sección 6 | No es en tiempo real |
| **ADR-11** | La tienda va ya; el hub, después de la primera venta | Construir todo antes de vender | Sin tienda no vendes por redes. Sin ventas no sabes qué automatizar | Al principio pasas los pedidos a mano |
| **ADR-12** | El carrito cierra por WhatsApp | Pasarela de pagos desde el primer día | De paso confirmas la contraentrega, y no pagas comisión | El cliente debe darle "enviar". Algunos no lo harán |

## 6. Integraciones

| Servicio | Qué llega | Qué se envía | Cuidado con |
|---|---|---|---|
| **Mercado Libre** | Avisos de pedidos y preguntas | Publicaciones, stock, respuestas, etiquetas | Responder en menos de 500 ms. El token dura 6 horas y el de renovación **sirve una sola vez**: un solo proceso lo renueva. [Detalle](../../research/01-mercado-libre-colombia.md#6-la-api-para-tu-hub) |
| **WhatsApp** | Mensajes y estados de entrega | Plantillas y respuestas | Fuera de 24 horas solo se puede con plantilla aprobada. 1.000 mensajes de servicio gratis al mes |
| **Dropi** (u otra) | Nada: hay que consultarlo | Órdenes y cotizaciones | Ver abajo |
| **Wompi** | Pagos | Links de pago | Verificar la firma y volver a consultar el pago |
| **Meta** | Gasto de anuncios | Ventas entregadas y catálogo | Verificación del negocio |
| **Factura** | Confirmación | Factura y nota crédito | Habilitarse en la DIAN |
| **Claude** | Propuestas | Pregunta, ficha y pedido | Tope mensual de gasto |

**Dropi sí tiene API para sistemas propios**, según una revisión de su documentación de noviembre de 2026 [1]. Confianza media: hay que confirmarlo con una cuenta real.

| Permite | No permite |
|---|---|
| Crear, listar y buscar órdenes | Ver los movimientos de la billetera: se descargan en Excel |
| Consultar productos, ciudades y transportadoras | Generar la guía: la crea Dropi al procesar la orden |
| Cotizar el flete | Resolver novedades: se hace en su panel |
| Ambiente de pruebas | Avisar los cambios (no encontré que lo documenten) |

## 7. Estructura del código

```
Ecommerce/
  apps/
    tienda/     la página donde compran tus clientes (ya existe)
    hub/        API, cola y panel de tu celular
  packages/
    core/       reglas del negocio: margen, estados, plazos
    db/         tablas y migraciones
    adapters/   mercadolibre, whatsapp, dropi, wompi, meta, factura, claude
    contracts/  esquemas compartidos
  specs/        estos documentos
```

Las cuentas de la tienda (carrito, días hábiles y festivos) ya están en `apps/tienda/src/lib`. Al empezar el hub, lo que sirva para los dos pasa a `packages/core`.

## 8. Seguridad y privacidad

- **Tienda:** no guarda datos de clientes. El pedido va del celular del cliente a tu WhatsApp. Una política de seguridad (CSP) impide que corra código ajeno.
- **Entrada al hub:** doble verificación para el dueño, Cloudflare delante y Turnstile cuando la tienda le envíe pedidos.
- **Llaves:** en los secretos de Cloudflare. Los tokens se guardan cifrados. Un revisor automático frena cualquier secreto en el código.
- **Permisos:** el ayudante no ve ganancias. Claude entra con `tienda:read`, `tienda:draft` o `tienda:write`.
- **Avisos falsos:** se verifica la firma. Los de Mercado Libre no se creen: se consulta el dato en su API.
- **Datos personales:** nombre, teléfono y dirección se ocultan en los registros. La IA recibe solo lo necesario para responder.
- **Mensajes de clientes:** lo que escribe un cliente es dato, nunca una instrucción. La IA no tiene herramientas para cobrar, borrar o publicar, así que no hay a qué engañarla.
- **Copias:** diarias y cifradas.

## 9. Costo mensual

| Concepto | MVP: 100 pedidos al mes | 10 pedidos al día |
|---|---|---|
| Tienda (Cloudflare) | $0 | $0 |
| Hub: programa, base de datos y cola (Cloudflare) [2] | USD 5 | USD 5 |
| Dominio | USD 1 | USD 1 |
| WhatsApp | USD 1 | USD 2 |
| IA con Opus 5.5 | USD 21 | USD 70 |
| *o con Haiku 5.5* | *USD 1* | *USD 3* |
| Factura electrónica | $0 (DIAN) | USD 21 (Alegra, $74.900) [3] |
| Errores y copias | $0 | USD 0–5 |
| **Total con Opus** | **USD 28** (~$100.000) | **USD 99–104** (~$348.000–$366.000) |
| **Total con Haiku** | **USD 8** (~$28.000) | **USD 32–37** (~$113.000–$130.000) |

Dólar a $3.520. Son estimados ⚠️. No incluyen anuncios ni comisiones, que están en [economia-unitaria.md](economia-unitaria.md).

## 10. Pruebas y operación

| Qué | Cómo |
|---|---|
| Tienda | 36 pruebas automáticas, y una compra completa en un navegador real |
| Margen, estados y plazos | Pruebas automáticas contra los números de [economia-unitaria.md](economia-unitaria.md) |
| Conexiones | Avisos reales grabados, y el usuario de prueba de Mercado Libre |
| Flujos diarios | Prueba en un celular: confirmar pedido, aprobar respuesta, ver resumen |
| IA | 50 preguntas reales con su respuesta correcta |

**Si algo sale mal:** 1) "apagar todo" en el panel; 2) ver el registro de acciones; 3) corregir; 4) volver a procesar los avisos del buzón; 5) prender de a una automatización.

## 11. Calendario

Con 10 horas a la semana, empezando el lunes 4 de enero de 2027 ⚠️:

| Cuándo | Qué | Horas |
|---|---|---|
| Diciembre | **La tienda**: construida | — |
| 4–17 de enero | **Fase 0: vender a mano** y publicar la tienda | 22 |
| 18 de enero – fin de febrero | Cimientos y **US1** pedidos | 47 |
| 1–14 de marzo | **US2** catálogo, margen y stock | 20 |
| 15 de marzo – inicio de abril (con Semana Santa) | **US3** contraentrega y **US4** envíos | 20 |
| Abril | **US5** IA y **US6** control: **MVP listo** | 26 |
| **9 de mayo** | **Día de la Madre** | — |
| Mayo | Segunda etapa: pagos, anuncios, reclamos y factura | 38,5 |
| Junio en adelante | Tercera etapa: Claude e inventario propio | 22 |

Cada historia sirve por sí sola: puedes parar en cualquiera y seguir vendiendo.

## 12. Riesgos técnicos

| Riesgo | Probabilidad | Qué hacer |
|---|---|---|
| Dropi no da el token, o limita las consultas | Media | Cargar las órdenes con archivo (ADR-05), o usar otra plataforma |
| El cliente llena el pedido y no le da "enviar" en WhatsApp | Media | Comparar los pedidos que cuenta Tag Manager con los que te llegan. Si se pierden muchos, adelantar T038 |
| Meta demora la verificación o las plantillas | Alta | Pedirlas el primer día de código (T017) |
| Mercado Libre cambia su API o sus comisiones | Media | Adaptador aislado y tarifas en configuración |
| El hub toma más de 113 horas | Alta | Entregar por historias. Cortar primero US5 |
| Programar sin vender | Alta | La fase 0 es obligatoria |

## Preguntas abiertas

Q-05, Q-06, Q-14, Q-18 y Q-20 de [01-preguntas-clave.md](../../01-preguntas-clave.md) pueden cambiar este plan.

## Fuentes

1. Lumy, *API de Dropi: qué es, cómo sacar el token y usos* (proveedor, 27 de noviembre de 2026): https://www.lumy.casa/blog/api-de-dropi
2. Cloudflare, *Workers: precios*: https://developers.cloudflare.com/workers/platform/pricing/
3. Alegra, *Cuánto cuesta un programa de factura electrónica* (2026): https://blog.alegra.com/es/cuanto-cuesta-programa-factura-electronica/
