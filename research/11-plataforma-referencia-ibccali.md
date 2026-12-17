# Plataforma de referencia 2: ibccali.org (para la tienda pública)

> Análisis **solo con lo público**: HTML, cabeceras, scripts, sitemap y el reporte de Wappalyzer que enviaste. No se llamó a su API ni se copiaron textos, imágenes o diseño; su `robots.txt` permite usarla como referencia.
> Fecha: 2026-12-09 · Confianza: alta en lo comprobado · SDD fase 1

## TL;DR

- Es el sitio de la Iglesia Bíblica Cristiana de Cali: **1.317 páginas estáticas hechas con Astro y servidas por Cloudflare**. En la portada solo hay 3 piezas con React. Por eso abre rápido y casi no cuesta.
- **Con esta arquitectura se construyó [la tienda](../apps/tienda/README.md).** El panel privado seguirá la de [Logística IBP](10-plataforma-referencia-logistica-ibp.md). Las dos comparten Cloudflare, React y Tailwind.
- **Wappalyzer se equivocó en algo:** dice que tiene carrito, pero no encontré ninguno en la portada ni en sus scripts. El nuestro lo construí.
- **El RSS nos sirve más que a ellos:** Meta y Google leen el catálogo de productos en ese mismo formato.
- **Nos baja el costo:** la tienda queda en **$0 al mes** de hosting, y el hub en USD 5 [1].

## 1. Qué usa y cómo lo usamos

| Wappalyzer dice | Lo que comprobé | En nuestra tienda |
|---|---|---|
| **Astro** | Versión 7.3.8, páginas estáticas | Cada producto es una página ya lista |
| **React** | 3 islas: eventos, mapa y chat | Solo en el carrito y el pedido |
| **Tailwind CSS** | Versión 4, con las variables de shadcn/ui | Igual, y el mismo kit en el panel |
| **Radix UI y Base UI** | Base UI en el chat | Solo Base UI: Radix hace lo mismo |
| **GSAP** | Con ScrollTrigger | La puerta que se abre al bajar. Solo en pantallas grandes, y se apaga si el cliente pidió menos movimiento |
| **Lucide** | Íconos | Igual |
| **Google Fonts** | Schibsted Grotesk, desde Google | La misma letra, pero servida desde nuestro dominio: más rápido y más privado |
| **Cloudflare, HTTP/3, Browser Insights** | Todo el sitio en su caché | Hosting y medición |
| **Google Tag Manager** | Sí | Para el píxel de Meta y Analytics |
| **WhatsApp Business Chat** | Enlace `wa.me` | Botón de ayuda y **cierre del pedido** |
| **RSS** | 44 KB de sermones | **Catálogo para Meta y Google** |
| **Open Graph** | Sí, con datos estructurados | Vista previa al compartir por WhatsApp |
| **Priority Hints** | En la foto principal | Igual |
| **Cart Functionality** | **No aparece** | Construido ✅ |

**Lo que Wappalyzer no mostró:** transiciones entre páginas, fotos AVIF y WebP, una política de seguridad estricta, un `llms.txt` y **un asistente de IA** en `/api/chat/` del mismo dominio. Ese asistente es el mismo patrón que planeamos para responder clientes.

## 2. Cómo quedó la tienda

| Qué | Resultado |
|---|---|
| Páginas | 15: inicio, 7 productos, pedido, reclamos, 4 políticas y la de error |
| Tiempo en ver lo principal, con 4G lenta simulada | **1,5 s** el inicio y **1,0 s** un producto (la meta era 2,5) |
| Peso de la primera visita | 260 KB el inicio |
| Compra completa en un navegador | Funciona, sin errores |
| Costo de tenerla en línea | $0 |

Los tiempos se midieron el 2026-12-09 en la página publicada, https://ecommer.1treu1.com. Con otra red pueden cambiar ⚠️.

## 3. Cómo queda toda la arquitectura

```mermaid
flowchart LR
  subgraph CF["Cloudflare"]
    T["La tienda<br/>Astro + React<br/>(como ibccali.org)"]
    H["El hub<br/>API y panel<br/>(como Logística IBP)"]
    D[(Base de datos D1)]
    H <--> D
  end
  C[Cliente] --> T
  T -- "hoy: pedido por WhatsApp" --> W[Tu WhatsApp]
  T -. "después: pedido directo" .-> H
  T -- catálogo --> M[Meta y Google]
  TU[Tú, desde el celular] <--> H
  ML[Mercado Libre] <--> H
```

## 4. Qué no tomamos

| Qué | Por qué |
|---|---|
| Permitir scripts en línea en su política de seguridad (`unsafe-inline`) | Una tienda recibe datos de clientes: conviene ser más estricto |
| Su forma de pasar de página (`ClientRouter`) | Astro avisa que no funciona con una política estricta. Lo hace el navegador, sin código |
| Mapa y video de YouTube | Pesan y no venden |
| Chat con IA desde el primer día | Primero se aprueba a mano ([matriz](../specs/001-hub-omnicanal/matriz-automatizacion.md), A-20) |
| Su diseño, textos y fotos | Son de ellos |

## 5. Qué cambia en el plan

| Antes | Ahora |
|---|---|
| Páginas de producto sueltas | **Tienda con carrito** |
| Hosting en Railway o Render | **Todo en Cloudflare** |
| PostgreSQL y pg-boss | **D1 y Queues**, de Cloudflare |
| Nada de código antes de la primera venta | La **tienda sí** va antes, porque la necesitas para vender. El hub sigue esperando |

El porqué de cada cambio está en [plan.md](../specs/001-hub-omnicanal/plan.md#5-decisiones-importantes).

## Fuentes

1. Cloudflare, *Workers: precios*: https://developers.cloudflare.com/workers/platform/pricing/
2. Página, cabeceras y scripts públicos: https://ibccali.org (2026-12-09)
3. Sitemap: https://ibccali.org/sitemap-0.xml (2026-12-09)
4. Reporte de Wappalyzer enviado por el usuario (2026-12-09)
5. Astro, *Astro 7.0*: https://astro.build/blog/astro-7/
