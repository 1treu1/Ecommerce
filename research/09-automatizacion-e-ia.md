# 09 · Cómo decidir qué automatizar

> Última verificación: 2026-12-09 · Confianza general: **alta** (marco propio) y **media** (políticas) · SDD fase 1
> La decisión para cada proceso está en [matriz-automatizacion.md](../specs/001-hub-omnicanal/matriz-automatizacion.md). Aquí está el porqué.

## TL;DR

- **Automatiza lo que se repite y es fácil de deshacer. Deja en manos humanas lo que cuesta dinero, reputación o un problema legal.**
- Antes de automatizar algo, **hazlo a mano 10 veces y escribe cómo lo hiciste**. Si no puedes escribirlo en pasos, todavía no está listo.
- La IA no decide: **propone**. Tú apruebas hasta que acierte 95 de cada 100 veces.
- **Todo lo automático tiene tope, alarma e interruptor.**

## 1. La regla para decidir

Puntúa de 1 a 5:

| Pregunta | 1 | 5 |
|---|---|---|
| **Frecuencia** | Una vez al mes | Varias veces al día |
| **Costo del error** (inverso) | Pierdo dinero o la cuenta | No pasa nada |
| **Se puede deshacer** | No | En un clic |
| **Juicio humano** (inverso) | Mucho | Ninguno |
| **Entiendo el proceso** | Nunca lo he hecho | Lo hago con los ojos cerrados |

| Suma | Nivel |
|---|---|
| **20–25** | **Automático** |
| **13–19** | **Semiautomático**: el sistema propone y tú apruebas |
| **5–12** | **Manual**: el sistema solo avisa o registra |

**Anula el puntaje:** si la ley o una política exige una persona (reclamos, datos personales, dinero que sale), es semiautomático o manual sin importar la suma.

```mermaid
flowchart TD
  A{¿Lo exige una ley o política?} -- Sí --> M[Semiautomático o manual]
  A -- No --> B{¿Ya lo hiciste a mano 10 veces?}
  B -- No --> M2[Manual, y escribe los pasos]
  B -- Sí --> C{¿Sale plata o no se puede deshacer?}
  C -- Sí --> S[Semiautomático]
  C -- No --> D[Automático con alarma]
```

## 2. Lo que dicen las plataformas y la ley

| Regla | Qué significa para ti |
|---|---|
| **WhatsApp: no a la IA de propósito general** (enero de 2026) [1] | Tu bot solo habla de tu tienda |
| **WhatsApp: ventana de 24 h y plantillas** | Para escribir primero necesitas una plantilla aprobada. Promoción solo con autorización |
| **WhatsApp: 1.000 mensajes de servicio gratis al mes por número** (octubre de 2026) [2] | Los mensajes automáticos tienen costo |
| **Mercado Libre: prohibido compartir datos de contacto** [3] | El bot no puede mandar tu WhatsApp |
| **Mercado Libre: la posventa la está tomando su propia IA** (febrero de 2026) [4] | No construyas ese bot |
| **Ley 2300: horarios para promociones** [5] | Filtro automático: lunes a viernes 7–19, sábados 8–15, nunca domingos ni festivos |
| **Ley 1581: datos personales** | Autorización guardada y posibilidad de borrarlos |
| **Ley 1480: derechos del consumidor** | Los plazos los cuenta el sistema; la decisión es humana |

## 3. La IA en tu negocio

| Sirve para | No la uses para |
|---|---|
| Redactar respuestas con la ficha del producto | Dar descuentos, plazos o aceptar devoluciones |
| Clasificar mensajes (pregunta, pedido, reclamo) | Responder reclamos |
| Escribir fichas, guiones y anuncios | Publicar sin que lo veas |
| Señalar pedidos contraentrega sospechosos | Rechazar un pedido sola |
| Avisar de algo raro (cae la conversión, sube la devolución) | Cambiar precios o presupuestos sola |
| Resumir el día | Hablar de salud, dinero o temas legales |

**Protecciones mínimas:** solo usa datos del sistema, dice "no sé" y pasa a una persona, se guarda cada respuesta, y tiene un interruptor de apagado.

**Cómo subir de nivel:** la IA empieza proponiendo. Cuando apruebes sin cambios **95 de 100** respuestas de un tipo (por ejemplo, "¿tienen disponible?"), esas se envían solas. Las demás, siguen con aprobación.

## 4. Herramientas

| Herramienta | Úsala para | No la uses para |
|---|---|---|
| **Código propio (hub)** | Pedidos, stock, dinero, márgenes | — |
| **n8n** (gratis en tu servidor) | Pegamentos rápidos, notificaciones, pruebas | El corazón del negocio |
| **Zapier, Make** | Nada: cobran por cada tarea | — |
| **Servidor MCP** | Que Claude consulte y redacte | Mover dinero |

## 5. Cómo saber si una automatización sirve

| Métrica | Meta inicial |
|---|---|
| Respuesta a preguntas en Mercado Libre | < 15 minutos |
| Respuestas de IA aprobadas sin cambio | > 80 % |
| Pedidos contraentrega confirmados antes de despachar | 100 % |
| Cancelaciones por falta de stock | 0 |
| Errores de automatización por semana | < 5 |
| Horas tuyas a la semana en operación | Bajando cada mes |

## 6. Errores típicos

1. **Anuncios sin tope.** Un error el fin de semana cuesta un mes de ganancia.
2. **Publicar todo el stock del proveedor.** Siempre deja un margen.
3. **Un bot que promete.** "Sí, te lo cambiamos": ahora tienes que hacerlo.
4. **Automatizar antes de vender.** Construyes durante meses algo que nadie compra.
5. **Sin alarma.** Falla un viernes y te enteras el lunes.
6. **Automatizar los reclamos.** Es donde más se gana o se pierde un cliente.

## 7. Las tres listas

| **Desde el primer día** | **Cuando vendas más de 5 al día** | **Nunca al 100 %** |
|---|---|---|
| Confirmar contraentrega por WhatsApp | Responder preguntas frecuentes con IA | Reembolsos |
| Avisos de envío al cliente | Crear fichas y anuncios con IA (tú apruebas) | Reclamos y garantías |
| Alertas de stock y reputación | Subir el presupuesto de un anuncio que funciona | Cambiar de proveedor |
| Reunir los pedidos en un lugar | Factura electrónica automática | Precios por debajo del margen mínimo |
| Calcular el margen real | Conciliación automática | Declaraciones de impuestos |
| | Conversiones a Meta al entregar | Decidir qué producto vender |

## Fuentes

1. respond.io, *WhatsApp's 2026 AI policy*: https://respond.io/blog/whatsapp-general-purpose-chatbots-ban
2. Meta for Developers, *WhatsApp pricing*: https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing
3. Desarrolladores Mercado Libre, *Mensajes bloqueados*: https://developers.mercadolibre.com.ar/mensajes-bloqueados
4. Desarrolladores Mercado Libre, *Motivos para comunicarse*: https://developers.mercadolibre.com.ar/motivos-para-comunicarse
5. El País, *Ley "Dejen de fregar"*: https://www.elpais.com.co/colombia/ley-dejen-de-fregar-asi-puede-dejar-de-recibir-llamadas-o-mensajes-comerciales-0953.html
