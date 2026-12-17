# 02 · Vender por Facebook, Instagram y WhatsApp en Colombia

> Última verificación: 2026-12-09 · Confianza general: **media** · SDD fase 1 (investigación)
> Lo que no se pudo confirmar lleva ⚠️.

## TL;DR

- **El embudo que más se usa en Colombia es: anuncio → WhatsApp o página de producto → pago contraentrega o link de pago.** Facebook e Instagram traen la gente, WhatsApp cierra la venta.
- **WhatsApp ya no es gratis para atender clientes.** Desde el **1 de octubre de 2026**, Meta cobra los mensajes de servicio después de los primeros **1.000 al mes por número**, y también los mensajes de utilidad dentro de la ventana de 24 h [1][2]. Aun así es barato: cada mensaje de servicio o utilidad cuesta unos $3 COP ⚠️.
- **Puedes usar IA en WhatsApp para atender a tus clientes.** Desde el 15 de enero de 2026 Meta prohíbe los asistentes de IA de propósito general (tipo ChatGPT dentro de WhatsApp), pero sí permite un bot de tu negocio que responda sobre tus productos, pedidos y envíos [3][4].
- **No dependas de las etiquetas de compra de Instagram.** Funcionan con catálogo y con checkout en tu propio sitio web, y no confirmé que Colombia siga en la lista de países habilitados ⚠️. El catálogo sí sirve para anuncios y para WhatsApp.
- **Facebook Marketplace no tiene API pública para publicar** [5]. Úsalo a mano para probar productos.
- **Envía la conversión a Meta cuando el pedido se entrega, no cuando se hace.** Con contraentrega, muchos pedidos no se entregan. Si tu servidor le avisa a Meta solo de las entregas reales (Conversions API), los anuncios aprenden a buscar compradores que sí pagan. Es una ventaja que casi ningún vendedor usa.
- **Presupuesto de anuncios:** el costo por venta en e-commerce suele estar entre $15.000 y $50.000 COP ⚠️ [6]. Súmale 19 % de IVA.

## 1. Canales de Meta y para qué sirve cada uno

| Canal | Para qué sirve | ¿Se automatiza? |
|---|---|---|
| Anuncios (Facebook e Instagram) | Traer compradores: campañas de ventas o de mensajes a WhatsApp | Presupuesto con topes automáticos. Las piezas se revisan a mano |
| WhatsApp | Responder, confirmar contraentrega, avisar el envío | Sí, con límites (sección 3) |
| Catálogo (Commerce Manager) | Una sola lista de productos para anuncios, WhatsApp e Instagram | Sí: se sincroniza desde el hub por API o con un archivo |
| Instagram Shopping / Tienda de Facebook | Etiquetar productos en publicaciones | Solo si Colombia está habilitada ⚠️ |
| Marketplace | Publicar productos gratis desde un perfil personal | No: no hay API pública [5] |
| Messenger e Instagram (mensajes) | Atender a quien escribe por ahí | Sí, con revisión de la app por Meta ⚠️ |

## 2. Instagram Shopping y Tiendas

Para etiquetar productos necesitas: productos físicos, cumplir las políticas de comercio de Meta, un catálogo en Commerce Manager, una página de Facebook conectada y **un dominio propio verificado donde se hace el checkout**. Fuera de EE. UU. no hay pago dentro de Instagram: la etiqueta lleva a tu sitio [7]. Meta tiene una página oficial con los países habilitados; **confirma que Colombia esté en la lista antes de planear algo alrededor de las etiquetas** [8].

**Recomendación:** crea el catálogo desde el principio, porque sirve para anuncios dinámicos y para WhatsApp. Trata las etiquetas de Instagram como un extra, no como el canal principal.

## 3. WhatsApp

### 3.1 Precios (cambiaron en octubre de 2026)

| Tipo de mensaje | Cuándo | Costo aprox. en Colombia |
|---|---|---|
| **Servicio** (respondes a quien te escribe) | Dentro de 24 h de su último mensaje | **1.000 gratis al mes por número**; después, igual que utilidad [1][2] |
| **Utilidad** (pedido confirmado, guía, en camino) | Plantilla aprobada. Antes era gratis dentro de la ventana; **ahora se cobra** [1][2] | ~USD 0,0008 ⚠️ (unos $3 COP) [9] |
| **Marketing** (promociones) | Plantilla aprobada y cliente que dio su autorización | ~USD 0,0125 ⚠️ (unos $50 COP) [9] |
| Ventana gratis por anuncio | Si el cliente llega desde un anuncio a WhatsApp, los mensajes son gratis por un tiempo (72 h ⚠️) [10] | $0 |

> Las tarifas en dólares vienen de varios sitios que coinciden, pero no son la tarjeta oficial de Meta. Meta puede cambiarlas cada trimestre. Hay páginas de marketing de WhatsApp que todavía dicen que el servicio es gratis; la documentación para desarrolladores es la que vale.

**¿Cuánto gasto?** 500 pedidos al mes con 4 mensajes de utilidad cada uno son 2.000 mensajes: unos **USD 1,60**. Una campaña de marketing a 3.000 clientes cuesta unos **USD 37,50**. WhatsApp no es el costo grande; los anuncios sí.

### 3.2 IA en WhatsApp: qué se puede y qué no

| Permitido | Prohibido |
|---|---|
| Un bot de tu negocio que responda sobre tus productos, pedidos, envíos y devoluciones [3][4] | Un asistente de IA de propósito general que converse de cualquier tema [3] |
| Que la IA escriba un borrador y tú lo apruebes | Un bot que sea la función principal del servicio, y no un apoyo al negocio |

El bot debe estar **limitado a los temas de la tienda**, y siempre debe haber una opción de hablar con una persona.

### 3.3 Dos formas de usar WhatsApp

| | WhatsApp Business (app) | WhatsApp Business Platform (API) |
|---|---|---|
| Costo | Gratis | Por mensaje (arriba) |
| Automatización | Respuestas rápidas básicas | Total: bot, plantillas, catálogo, conexión con el hub |
| Para qué etapa | **Etapa 0** (validar, primeras ventas) | **Etapa 1 en adelante** |

## 4. Anuncios

- **Costos de referencia en Colombia** (agencias, con mucha variación ⚠️): CPM entre $5.000 y $12.700 COP, clic entre $200 y $2.500 COP, y **costo por venta entre $15.000 y $50.000 COP**. Una fuente reporta hasta $170.000 por compra [6].
- **IVA:** la publicidad comprada a Meta paga 19 % de IVA. Si eres responsable de IVA, lo autoliquidas y lo descuentas. Para que el gasto sea deducible debes generar un documento soporte. Las fuentes no coinciden sobre la retención en la fuente [11]: **pregúntale al contador**. Para el presupuesto, suma 19 %.
- **Conversions API (CAPI):** tu servidor le avisa a Meta cuando se vende. Con contraentrega, avisa cuando el pedido **se entrega**.
- **TikTok Shop** se está activando en Colombia por fases en 2026 ⚠️ [12]. Puede ser un canal adicional más adelante.

## 5. Ley 2300 de 2023 y mensajes de marketing

Los mensajes promocionales (incluidos los de apps de mensajería) solo se pueden enviar **de lunes a viernes de 7:00 a. m. a 7:00 p. m. y sábados de 8:00 a. m. a 3:00 p. m.** Nunca domingos ni festivos. Además hay que revisar el **Registro de Números Excluidos**, tener autorización del cliente y dar una forma fácil de darse de baja. El detalle está en [06-legal-tributario-colombia.md](06-legal-tributario-colombia.md).

## Qué automatizar y qué no (en Meta)

| Proceso | Nivel MVP | Por qué | Herramienta |
|---|---|---|---|
| Sincronizar catálogo (precio, stock, fotos) | **Automático** | Un producto agotado en un anuncio es dinero perdido | Catalog API o feed programado |
| Confirmar pedido contraentrega por WhatsApp | **Automático** | Reduce devoluciones (ver 03) | Plantilla de utilidad |
| Avisos de guía, en camino y entregado | **Automático** | Menos preguntas "¿dónde está mi pedido?" | Plantillas de utilidad |
| Conversions API (venta entregada) | **Automático** | Mejora los anuncios | CAPI |
| Preguntas frecuentes por WhatsApp | **Semiautomático** → automático | La IA responde con la ficha; lo raro pasa a una persona | API + LLM |
| Cerrar la venta por WhatsApp | **Semiautomático** | La IA arma el pedido, tú confirmas | API + LLM |
| Campañas de marketing | **Semiautomático** | Autorización, horario de la Ley 2300, RNE | Plantillas + filtros |
| Presupuesto de anuncios | **Semiautomático** con tope diario | Un error aquí gasta plata real | Marketing API con topes |
| Crear anuncios (textos, imágenes, videos) | **Manual** (la IA ayuda) | Meta rechaza o bloquea cuentas por anuncios engañosos | IA + revisión |
| Reclamos y quejas | **Manual** | Dinero y reputación | Persona |

## Implicaciones para el sistema

- **R-META-01** El sistema DEBE mantener un catálogo sincronizado con Meta (precio, stock, imágenes).
- **R-META-02** El sistema DEBE confirmar por WhatsApp cada pedido contraentrega antes de despacharlo.
- **R-META-03** El sistema DEBE enviar a Meta el evento de compra solo cuando el pedido se entrega.
- **R-META-04** El bot de WhatsApp DEBE responder solo sobre la tienda y ofrecer siempre pasar a una persona.
- **R-META-05** El sistema DEBE guardar la autorización de marketing de cada cliente y respetar los horarios de la Ley 2300, los festivos y el RNE.
- **R-META-06** El sistema DEBE aplicar un tope diario al gasto de anuncios y avisar antes de alcanzarlo.

## Preguntas para ti

| # | Pregunta | Por qué importa | Recomendación si no respondes |
|---|---|---|---|
| ME-1 | ¿Cuánto puedes invertir en anuncios al mes? | Con menos de ~$20.000 COP diarios los anuncios casi no aprenden ⚠️ | $900.000 una sola vez para probar; después, $600.000 al mes solo si un producto gana |
| ME-2 | ¿Tienes redes o seguidores? | Las ventas orgánicas no pagan CPA | Empezar de cero con anuncios |
| ME-3 | ¿Quién responde WhatsApp y en qué horario? | Define cuánta IA hace falta | Tú, 8 a. m. a 8 p. m., y la IA fuera de horario |
| ME-4 | ¿Tienes sitio web con dominio propio? | Lo exigen el catálogo, las etiquetas y la CAPI | Comprarlo (unos $50.000 COP al año ⚠️) |

## Riesgos

| Riesgo | Mitigación |
|---|---|
| Meta bloquea la cuenta publicitaria | Verificar el negocio, no prometer resultados, no vender productos restringidos, tener una segunda cuenta de respaldo |
| WhatsApp bloquea el número por spam | Solo enviar plantillas a clientes que dieron autorización |
| El bot inventa precios o promete algo falso | Responder solo con datos del catálogo, y pasar a una persona cuando no sepa |
| Costos de WhatsApp suben | Vigilar el contador de 1.000 mensajes gratis por número |

## Fuentes

1. Meta for Developers, *Pricing on the WhatsApp Business Platform*: https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing
2. Meta for Developers, *Upcoming pricing updates: service and utility messages*: https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing/non-template-messages
3. respond.io, *WhatsApp's 2026 AI Policy Explained*: https://respond.io/blog/whatsapp-general-purpose-chatbots-ban
4. Galantis, *WhatsApp banned general-purpose AI chatbots*: https://whatsapp.galantis.com/blog/whatsapp-ai-chatbot-ban-2026
5. API2Cart, *Facebook Marketplace API* (proveedor, no oficial): https://api2cart.com/api-technology/facebook-marketplace-api/
6. Consolidación Digital, *Cuánto cuesta Meta Ads en Colombia 2026*: https://www.consolidaciondigital.com/blog/performance-marketing/cuanto-cuesta-meta-ads-colombia · Acuarius: https://acuarius.app/en/benchmarks/meta-ads-cost-colombia/
7. Instagram, *Agregar etiquetas de compra*: https://help.instagram.com/2022466637835789
8. Meta Business Help, *Acerca de las tiendas*: https://www.facebook.com/business/help/2343035149322466
9. Srileo, *WhatsApp Pricing: Colombia (2026)* (tercero): https://srileo.com/tools/whatsapp-api-pricing-calculator/colombia/
10. Volga AI, *WhatsApp Business API pricing 2026* (tercero): https://www.volga-ai.com/en/guides/whatsapp-business-api-pricing-2026
11. Alegra, *Impuestos por pautar en Google Ads y Meta Ads*: https://blog.alegra.com/colombia/impuestos-por-pautar-en-google-ads-y-meta-ads-colombia/
12. TikTok Shop Academy, *TikTok Shop Colombia 2026* (tercero): https://tiktokshopacademy.co/blog/tiktok-shop-colombia-guia-2026
