# 08 · Stack: qué construir, qué comprar y cómo tener todo en un solo lugar

> Última verificación: 2026-12-09 · Confianza general: **media** · SDD fase 1
> Referencias de stack: [ibccali.org](11-plataforma-referencia-ibccali.md) para la tienda y [logistica.ibpereira.com](10-plataforma-referencia-logistica-ibp.md) para el panel.

## TL;DR

- **Construye el hub y compra todo lo demás.** El hub es el sistema donde viven catálogo, stock, pedidos, clientes y dinero. Los pagos, los envíos, la factura y la IA se contratan como servicios.
- **No montes Shopify.** En Colombia no tiene su propia pasarela, así que te cobra **2 % extra por cada venta** [1], más el plan, más apps. La [tienda propia](../apps/tienda/README.md) ya está hecha, y no cobra nada por venta.
- **El stack es el de las dos plataformas de referencia**: TypeScript en todo. Astro y React para la tienda; React, Vite, TanStack y Tailwind para el panel (una PWA que usas desde el celular); y Cloudflare para alojarlo todo, con su base de datos y su cola.
- **Copia su mejor idea: un servidor MCP.** Con él, Claude puede consultar tus pedidos y redactar respuestas, pero **no puede cobrar, reembolsar ni borrar**. Es la automatización con aprobación humana, incluida desde el diseño.
- **Costo mensual estimado: USD 8–28 en el MVP (unos $28.000–$100.000)** ⚠️, casi todo por el modelo de IA que elijas. El detalle está en [plan.md](../specs/001-hub-omnicanal/plan.md#9-costo-mensual).

## 1. Construir o comprar

| Pieza | Decisión | Por qué |
|---|---|---|
| **Hub** (catálogo, stock, pedidos, clientes, dinero, alertas) | **Construir** | Es tu ventaja: no encontré un sistema que una proveedor + contraentrega + Mercado Libre + margen en Colombia |
| **Panel** para ti | **Construir** (stack de la referencia) | |
| **Tienda** con carrito | **Construida** ✅ | Rápida, sin comisión, con pedido por WhatsApp |
| Pasarela de pagos | **Comprar**: Wompi ([04](04-pagos-colombia.md)) | Nunca manejes tarjetas |
| Envíos | **Comprar**: plataforma de dropshipping, después un agregador ([05](05-logistica-envios-colombia.md)) | |
| Factura electrónica | **Comprar**: facturador gratuito DIAN, después Alegra u otro ([06](06-legal-tributario-colombia.md)) | Requisitos legales |
| WhatsApp | **Comprar**: API directa de Meta (sin intermediario) | |
| IA | **Comprar**: API de Claude | Sección 4 |
| Publicidad | **Comprar**: Meta Ads | |
| Tienda tipo Shopify | **No por ahora** | Sección 2 |

## 2. ¿Y por qué no Shopify?

| | Shopify + apps | Hub y tienda propios |
|---|---|---|
| Costo fijo mensual | Plan desde USD 25–39 ⚠️ más apps (formulario de contraentrega, conexión con Mercado Libre desde ~USD 52) [1][2] | USD 0 la tienda; USD 5 el hub [3] |
| Comisión extra por venta | **2 %** en el plan Basic, por no tener su pasarela en Colombia [1] | **0 %** |
| Contraentrega, proveedor, margen real por canal | Varias apps que no se hablan | Todo conectado |
| Mercado Libre | Con un conector | Nativo |
| Tiempo para empezar | 1–2 semanas | La tienda ya está; unas 11 semanas para el hub, con 10 horas semanales ⚠️ |
| ¿Cuándo sí? | Si más del 50 % de tus ventas fueran por tienda con pago anticipado | |

Si algún día vendes mucho por la tienda, se le agrega una pasarela de pagos. Lo demás no cambia.

## 3. Arquitectura

```mermaid
flowchart LR
  subgraph Canales
    ML[Mercado Libre]
    WA[WhatsApp]
    LP[Tu tienda]
    ADS[Anuncios de Meta] --> LP
  end
  subgraph Hub["Hub (TypeScript)"]
    IN[Buzón de entrada<br/>webhooks] --> COLA[Cola de trabajos]
    COLA --> CORE[Catálogo · Stock · Pedidos<br/>Clientes · Dinero]
    CORE --- DB[(Base de datos<br/>D1)]
    CORE --> REG[Reglas y alertas]
    MCP[Servidor MCP] --> CORE
  end
  subgraph Servicios
    PROV[Proveedor / Dropi]
    WOMPI[Wompi]
    FE[Factura electrónica]
    IA[API de Claude]
  end
  ML <--> IN
  WA <--> IN
  LP --> IN
  CORE <--> PROV
  CORE <--> WOMPI
  CORE --> FE
  CORE <--> IA
  REG --> OP[Panel PWA<br/>en tu celular]
  OP <--> CORE
  CLAUDE[Claude] <--> MCP
```

Cuatro reglas de diseño:

1. **Todo entra por el buzón.** Cada aviso (webhook) se guarda, se responde en milisegundos y se procesa después. Si llega dos veces, se procesa una.
2. **Un adaptador por servicio.** Cambiar de proveedor de envíos o de plataforma de dropshipping es cambiar un adaptador, no el sistema.
3. **Cloudflare para todo.** Tienda, hub, base de datos, cola y tareas programadas en una sola cuenta. Menos piezas, menos costo.
4. **El margen se calcula solo.** Cada pedido guarda todos sus costos. El panel muestra cuánto ganaste **de verdad**.

### Stack propuesto

| Capa | Tecnología | Por qué |
|---|---|---|
| Lenguaje | TypeScript (Node 24, ya instalado en tu equipo) | Un solo lenguaje |
| Tienda | Astro + React + Tailwind | Rápida y barata, buena para anuncios: el stack de [ibccali.org](11-plataforma-referencia-ibccali.md) |
| Panel | React + Vite + TanStack Router y Query + Tailwind, PWA | El stack de [Logística IBP](10-plataforma-referencia-logistica-ibp.md) |
| API | Hono + Zod | Ligero, con tipos compartidos con el panel |
| Base de datos | Cloudflare D1 + Drizzle | Incluida en los USD 5 |
| Cola y tareas | Cloudflare Queues y Cron | Sin servidores que cuidar |
| Acceso | Better Auth, con roles | Probablemente el mismo de Logística IBP |
| IA para Claude | Servidor MCP con permisos `tienda:read` / `tienda:draft` / `tienda:write` | La idea de la referencia |
| Hosting | Cloudflare | USD 0 la tienda, USD 5 el hub [3] |
| Errores | Sentry | |

> ⚠️ El backend de la plataforma de referencia no se ve desde fuera. Si me compartes el repositorio, puedo decirte qué partes copiar tal cual.

## 4. La IA: qué hace y cuánto cuesta

| Tarea | Frecuencia | Modelo |
|---|---|---|
| Clasificar mensajes (pregunta, reclamo, pedido, spam) | Cada mensaje | Cualquiera |
| Redactar respuestas con la ficha del producto | Cada pregunta | El que elijas |
| Crear ficha y guiones de video | Al agregar producto | El mejor |
| Marcar pedidos contraentrega riesgosos | Cada pedido | Cualquiera |

**Costo estimado por 1.000 conversaciones** (6 mensajes cada una, con la ficha del producto en caché):

| Modelo | Precio (entrada/salida por millón de tokens) | ~1.000 conversaciones |
|---|---|---|
| `claude-haiku-5-5` | USD 0,10 / 0,50 | **~USD 3** |
| `claude-sonnet-5-5` | USD 2 / 10 | **~USD 35** |
| `claude-opus-5-5` | USD 4 / 20 | **~USD 70** |

**Tú decides el modelo.** Mi sugerencia: empieza con Opus 5.5, guarda 50 preguntas reales con la respuesta correcta, y compara con Haiku 5.5. Si Haiku acierta igual, cuesta 20 veces menos. La decisión se toma con tus datos, no por precio. (Precios de la documentación de Anthropic, consultada en noviembre de 2026.)

**Protecciones:** responder solo con la ficha del producto; si no sabe, pasar a una persona; nunca prometer descuentos, plazos o devoluciones; guardar cada respuesta; botón para apagar la IA.

## 5. Por etapas

| Etapa | Tiempo | Qué tienes | Costo |
|---|---|---|---|
| **0. Probar a mano** | Semana 1–2 | WhatsApp Business (app), publicaciones en Mercado Libre, la tienda, la plataforma de dropshipping, hoja de cálculo | ~$0 en software + anuncios |
| **1. MVP del hub** | Semanas 3–14 ⚠️ | Catálogo y margen, pedidos de Mercado Libre y de la tienda en un solo lugar, confirmación de contraentrega por WhatsApp, respuestas de IA con aprobación, alertas de stock y reputación | USD 8–28/mes |
| **2. Automatizar más** | Mes 5 | Pagos por Wompi, factura automática, catálogo de Meta, conversiones al entregar, servidor MCP | + factura electrónica |
| **3. Crecer** | Mes 6+ | Inventario propio del ganador, Full o bodega externa, pagos en la tienda | Según volumen |

> **No programes el hub antes de tener una venta.** La etapa 0 te dice qué automatizar primero. Es la regla número uno.

## Implicaciones para el sistema

- **R-TEC-01** El sistema DEBE guardar cada webhook antes de procesarlo, y procesarlo una sola vez.
- **R-TEC-02** El sistema DEBE aislar cada servicio externo detrás de un adaptador.
- **R-TEC-03** El sistema DEBE exponer un servidor MCP con permisos de lectura, borrador y escritura separados.
- **R-TEC-04** El sistema DEBE poder usarse completo desde un celular.
- **R-TEC-05** El sistema DEBE tener un interruptor global para apagar cada automatización y la IA.
- **R-TEC-06** El costo fijo mensual de software NO DEBERÍA pasar de USD 70 en el MVP.

## Preguntas para ti

| # | Pregunta | Por qué importa | Recomendación si no respondes |
|---|---|---|---|
| TE-1 | ¿La plataforma de referencia es tuya? ¿Me das el repositorio? | Puedo copiar lo que sirva | Usar su stack de frontend |
| TE-2 | ¿Qué lenguaje dominas? | El hub lo mantienes tú | TypeScript |
| TE-3 | ¿Cuántas horas a la semana? | Define el plazo | 10 |
| TE-4 | ¿Dónde lo alojas? | Costo y mantenimiento | Ya respondida: Cloudflare |

## Riesgos

| Riesgo | Mitigación |
|---|---|
| Programar sin ventas | Etapa 0 obligatoria |
| Cambian las API (Mercado Libre, Meta) | Adaptadores y pruebas |
| Se pierde un aviso | Buzón + revisión cada 15 minutos |
| Robo de datos de clientes | Contraseñas fuera del código, roles, cifrado, copias diarias |

## Fuentes

1. Orbit Lab, *Precios de Shopify en Colombia 2026*: https://orbitlabco.com/recursos/cuanto-cuesta-shopify-colombia/ · Sky Tienda, *Shopify en Colombia (2026)*: https://www.skytienda.co/blog/shopify-colombia
2. Astroselling (conector con Mercado Libre, USD 51,99/mes): https://apps.shopify.com/astroselling?locale=es
3. Cloudflare, *Workers: precios*: https://developers.cloudflare.com/workers/platform/pricing/
