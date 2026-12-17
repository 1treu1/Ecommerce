# 05 · Logística y envíos en Colombia

> Última verificación: 2026-12-09 · Confianza general: **media-baja** (pocas tarifas públicas; hay que cotizar) · SDD fase 1
> Lo que no se pudo confirmar lleva ⚠️.

## TL;DR

- **Al principio no montes logística propia.** Mercado Libre despacha lo de Mercado Libre, y la plataforma de dropshipping despacha lo de Meta y WhatsApp con sus transportadoras y su contraentrega. Tu sistema solo **sigue los envíos**.
- **Cuando tengas stock propio, usa un agregador con API** que cotice entre transportadoras, genere guías, recaude contraentrega y avise por webhook. Opciones en Colombia: Mipaquete, Envia.com y EnvíoClick [1][2][3].
- **La contraentrega cuesta:** la plataforma o la transportadora cobra una comisión de recaudo. Mipaquete avisó un mínimo de $4.300 por envío de mensajería ⚠️ [4].
- **Lo que más daña la ganancia es el paquete que no se entrega** (nadie en casa, dirección mal escrita, cliente arrepentido). El sistema debe detectarlo el mismo día y escribirle al cliente.

## 1. Quién despacha cada cosa

| Canal | Etapa 0–1 (sin inventario) | Etapa 2 (con inventario) |
|---|---|---|
| **Mercado Libre** | El proveedor, con etiqueta de Mercado Libre | Tú, o la bodega de Full |
| **Facebook, Instagram, WhatsApp** | La plataforma de dropshipping | Agregador de envíos con contraentrega |
| **Tienda propia** | La plataforma de dropshipping | Agregador |

Así no duplicas operación: en cada etapa cada pedido tiene **un solo responsable** de despacharlo.

## 2. Agregadores con API en Colombia

| Agregador | Lo que se sabe | Verificar |
|---|---|---|
| **Mipaquete** | API v2: cotiza, elige transportadora por precio o tiempo, y maneja contraentrega (hay que enviar el valor a recaudar y la cuenta bancaria) [1]. Cobertura de más de 1.000 municipios ⚠️ | Tarifa de recaudo vigente, webhooks |
| **Envia.com** | Contraentrega con pago en 72 h ⚠️, muchas transportadoras [2] | Tarifas para Colombia |
| **EnvíoClick** | API y webhooks, sin volumen mínimo, más de 30 transportadoras [3] | Tarifas y contraentrega |

**Cómo elegir:** cotiza el mismo envío (Bogotá → Medellín, Bogotá → un municipio pequeño, 1 kg, contraentrega de $89.900) en los tres, y revisa si su API avisa los cambios de estado por webhook.

## 3. Estados de un envío (modelo normalizado)

Cada transportadora usa nombres distintos. El hub los traduce a estos:

```mermaid
stateDiagram-v2
  [*] --> Creado
  Creado --> GuiaGenerada
  GuiaGenerada --> Recogido
  Recogido --> EnTransito
  EnTransito --> EnReparto
  EnReparto --> Entregado
  EnReparto --> Novedad: nadie en casa, dirección mala
  Novedad --> EnReparto: se resolvió
  Novedad --> EnDevolucion
  EnDevolucion --> Devuelto
  EnTransito --> Perdido
  Entregado --> [*]
  Devuelto --> [*]
  Perdido --> [*]
```

`Novedad` es el estado más importante: en cuanto aparece, el sistema le escribe al cliente por WhatsApp ("La transportadora no te encontró. ¿Te lo enviamos mañana?"). Si el cliente responde, la plataforma intenta otra vez; si no, se devuelve.

## 4. Cuánto cuesta un envío

Depende de: peso real o peso volumétrico (el mayor), origen y destino (urbano, regional, nacional o zona especial), valor declarado, contraentrega y devolución. **No encontré tarifas públicas de 2026** ⚠️. Para planear, usa **$9.000–$14.000 por envío nacional** de un paquete de 1 kg, y cotiza con datos reales en la primera semana.

Los productos pequeños y livianos son los mejores para empezar: cuestan menos y casi no se dañan.

## 5. Devoluciones

- **Retracto y garantía:** el cliente devuelve dentro de 5 días hábiles. Necesitas una dirección a donde devuelva: la tuya, la del proveedor o la de la plataforma.
- **Contraentrega no recibida:** el paquete vuelve. Pagas el envío de ida, y a veces el de vuelta.
- Registra el **motivo** de cada devolución: es la mejor señal de qué producto dejar de vender.

## Qué automatizar y qué no (en logística)

| Proceso | Nivel MVP | Por qué |
|---|---|---|
| Seguimiento de envíos (todos los canales) | **Automático** | Un solo lugar para ver todo |
| Aviso al cliente por WhatsApp (guía, en camino, entregado) | **Automático** | Baja las preguntas y las devoluciones |
| Detectar novedad y escribir al cliente | **Automático** | Cada hora cuenta |
| Cotizar y elegir transportadora (etapa 2) | **Automático** con reglas | Precio, cobertura, tiempo |
| Generar guía (etapa 2) | **Automático** | Por API |
| Paquete perdido o dañado | **Semiautomático** | El sistema arma el caso, tú reclamas |
| Cambio de producto | **Semiautomático** | Hay que revisar el motivo |

## Implicaciones para el sistema

- **R-LOG-01** El sistema DEBE mostrar el estado de todos los envíos con los mismos nombres, sin importar el canal o la transportadora.
- **R-LOG-02** El sistema DEBE actualizar estados por webhook, y si no hay, consultarlos cada hora.
- **R-LOG-03** El sistema DEBE avisar al cliente y al operador en cuanto haya una novedad.
- **R-LOG-04** El sistema DEBE registrar el motivo de cada devolución y calcular la tasa por producto, proveedor y ciudad.

## Preguntas para ti

| # | Pregunta | Por qué importa | Recomendación si no respondes |
|---|---|---|---|
| LO-1 | ¿A dónde devuelven los clientes? | Hay que decirlo antes de vender | La dirección del proveedor |
| LO-2 | ¿A qué ciudades no quieres vender? | Zonas con muchas devoluciones | Empezar con las 10 ciudades más grandes |
| LO-3 | ¿Cuántos pedidos al día esperas en 3 meses? | Define cuándo pasar a un agregador | 10 al día |

## Riesgos

| Riesgo | Mitigación |
|---|---|
| Devoluciones altas | Confirmación previa, atender novedades el mismo día, suspender ciudades malas |
| La transportadora no actualiza el estado | Consultar cada hora, además del webhook |
| Paquete perdido sin reembolso | Declarar el valor, guardar la guía y la foto |

## Fuentes

1. Mipaquete, *API v2*: https://api.documentacion.mipaquete.com/
2. Katuq, *Shipping companies in Colombia*: https://katuq.com/en/empresas-de-envios-colombia
3. EnvíoClick, *API para envíos*: https://www.envioclick.com/co/api-para-envios
4. Mipaquete, aviso de tarifas de recaudo (2024): https://app.mipaquete.com/cotizacion
