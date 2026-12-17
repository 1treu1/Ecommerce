# Contratos: eventos, avisos y adaptadores

> SDD fase 6 · 2026-12-09 · Sale de [plan.md](../plan.md) y [data-model.md](../data-model.md)
> Es el acuerdo entre las partes del sistema. Las rutas exactas de cada servicio se confirman en su documentación al programar (T016).

## TL;DR

- **Lo que llega de afuera** entra por 4 puertas, se guarda y se procesa una sola vez.
- **Lo que pasa adentro** se anuncia con eventos: un módulo avisa y los demás reaccionan.
- **Lo que sale** pasa por adaptadores con la misma forma, sin importar el servicio.
- **Claude** entra por MCP con tres permisos. Ninguno le deja mover plata.

## 1. Avisos que llegan

| Puerta | Quién llama | Cómo se sabe que es real | Para no repetir |
|---|---|---|---|
| `POST /avisos/mercadolibre` | Mercado Libre | No trae firma: no se cree el contenido, se consulta el recurso en su API | Id del pedido o de la pregunta |
| `POST /avisos/whatsapp` | Meta | Firma `X-Hub-Signature-256` | Id del mensaje |
| `POST /avisos/wompi` | Wompi (etapa 2) | Firma del evento, y además se consulta el pago | Id de la transacción + estado |
| `POST /pedidos` | La tienda | Turnstile y límite por dirección IP | Clave que genera el navegador |

**Siempre en este orden:**

1. Verificar que es real. Si no, responder 401 y no guardar.
2. Guardar en `inbound_event`.
3. Responder 200 en **menos de 500 ms**.
4. Procesar en la cola (Cloudflare Queues).

**Si falla:** reintenta al minuto, a los 5, 15 y 60 minutos, y a las 6 horas. Después queda en error y te llega una alerta (FR-033).

**Si nunca llegó:** una revisión consulta los pedidos y preguntas nuevos de Mercado Libre cada 15 minutos, y las órdenes de la plataforma de dropshipping cada 30.

## 2. Eventos internos

```ts
interface DomainEvent<T> {
  id: string;
  type: string;          // por ejemplo "order.confirmed"
  occurredAt: string;    // UTC
  entityId: string;
  actor: 'person' | 'automation' | 'ai' | 'external';
  data: T;
}
```

| Evento | Cuándo | Quién reacciona | Requisito |
|---|---|---|---|
| `order.created` | Entra un pedido | Revisión de sospechosos; confirmación por WhatsApp | FR-001, FR-014, FR-017 |
| `order.confirmed` | El cliente confirma | Pasa a listo | FR-005 |
| `order.ready` | Pagado o confirmado | Se le envía al proveedor | FR-004 |
| `order.expired` | 24 horas sin respuesta | Se cancela | FR-015, FR-040 |
| `order.delivered` | La transportadora entrega | Ganancia; aviso a Meta y factura (etapa 2) | FR-029, FR-045, FR-052 |
| `order.returned` | Vuelve el paquete | Pide el motivo; recalcula la ganancia | FR-022, FR-029 |
| `stock.changed` | Cambia el dato del proveedor | Actualiza o pausa publicaciones | FR-010, FR-011 |
| `stock.stale` | El dato cumple 24 horas | Pausa publicaciones y avisa | FR-011 |
| `offer.cost_changed` | Cambia el costo | Recalcula el margen; bloquea si baja del mínimo | FR-008, FR-009 |
| `shipment.updated` | Cambia el estado | Aviso al cliente | FR-019, FR-020 |
| `shipment.exception` | Novedad | Mensaje al cliente y alerta | FR-021 |
| `message.received` | Escribe un cliente | La IA propone | FR-023, FR-024 |
| `message.needs_person` | Reclamo, plata, salud o duda | Alerta | FR-026 |
| `suggestion.resolved` | Apruebas, editas o descartas | Envía y cuenta el acierto | FR-025, FR-028 |
| `reputation.warning` | A la mitad del límite | Alerta | FR-031 |
| `supplier.warning` | Cumple menos del mínimo | Alerta y propone otro | FR-032 |
| `automation.failed` | Falla algo | Alerta | FR-033 |
| `payment.approved` | Pago verificado (etapa 2) | Pasa a listo | FR-039 |
| `case.deadline_near` | Faltan 2 días (etapa 2) | Alerta | FR-050 |

Antes de reaccionar, todo módulo revisa su interruptor (FR-034).

## 3. Adaptadores

Cada servicio tiene al menos dos versiones: la real y una **a mano** o de prueba.

```ts
/** Mercado Libre, y después otros */
interface ChannelAdapter {
  publish(listing: Listing): Promise<{ externalId: string }>;
  updatePriceAndStock(externalId: string, change: { price?: number; stock?: number }): Promise<void>;
  pause(externalId: string): Promise<void>;
  fetchOrder(externalId: string): Promise<ChannelOrder>;
  listOrdersSince(date: Date): Promise<ChannelOrder[]>;
  answerQuestion(externalId: string, text: string): Promise<void>;
  getShippingLabel(orderId: string): Promise<Uint8Array>;
  estimateFees(input: { price: number; categoryId: string; type: 'clasica' | 'premium' }): Promise<Fees>;
  getReputation(): Promise<Reputation>;
}

/** Dropi u otra plataforma · archivo · a mano */
interface SupplierAdapter {
  fetchOffers(): Promise<SupplierOffer[]>;              // precio y stock
  createOrder(order: ReadyOrder): Promise<{ externalId: string }>;
  fetchOrderStatus(externalId: string): Promise<SupplierOrderStatus>;
}

/** WhatsApp */
interface MessagingAdapter {
  sendTemplate(to: Phone, template: TemplateName, params: string[]): Promise<MessageId>;
  sendText(to: Phone, text: string): Promise<MessageId>; // solo dentro de 24 horas
}

/** Claude */
interface AiProvider {
  suggestReply(input: {
    messages: Message[];
    productSheet: string;
    storePolicies: string;
    order?: OrderSummary;                                // sin teléfono ni dirección
  }): Promise<
    | { kind: 'reply'; text: string; questionType: string; sources: string[] }
    | { kind: 'needs_person'; reason: string }
  >;
}

/** Etapa 2 */
interface PaymentProvider {
  createLink(order: Order): Promise<{ url: string; externalId: string }>;
  fetchPayment(externalId: string): Promise<Payment>;
}
interface InvoiceProvider {
  issue(order: Order): Promise<Invoice>;
  creditNote(invoiceId: string, reason: string): Promise<Invoice>;
}
interface AdsProvider {
  reportDeliveredSale(order: Order): Promise<void>;
  fetchSpend(day: Date): Promise<AdSpend[]>;
  syncCatalog(products: Product[]): Promise<void>;
}

/** Etapa 3 */
interface ShippingProvider {
  quote(shipment: ShipmentRequest): Promise<Quote[]>;
  createLabel(quoteId: string): Promise<{ trackingNumber: string; label: Uint8Array }>;
}
```

No hay una función de reembolso a propósito: reembolsar es un botón tuyo en el panel (FR-042, FR-051).

## 4. Lo que la IA recibe y lo que no

| Recibe | No recibe |
|---|---|
| La pregunta y el chat | Teléfono, dirección o documento del cliente |
| La ficha del producto | Costos, márgenes o proveedor |
| Las políticas de la tienda | Contraseñas o llaves |
| El estado del pedido | Datos de otros clientes |

Lo que escribe el cliente se le entrega a la IA **como dato, no como instrucción**. Toda respuesta pasa por un filtro que bloquea teléfonos, enlaces y redes en Mercado Libre (FR-027).

## 5. Herramientas para Claude (MCP, etapa 3)

| Permiso | Herramientas |
|---|---|
| `tienda:read` | `listar_pedidos`, `ver_pedido`, `listar_pendientes`, `buscar_producto`, `ver_margen`, `ver_resumen` |
| `tienda:draft` | `proponer_respuesta`, `proponer_ficha`, `proponer_precio`, `anotar` |
| `tienda:write` | `registrar_pedido`, `pausar_publicacion` |
| **No existen** | Cobrar, reembolsar, borrar, publicar, prender anuncios |

Pausar está permitido porque es reversible y protege la reputación.

## 6. Mensajes de WhatsApp que hay que aprobar

| Plantilla | Tipo | Texto propuesto |
|---|---|---|
| `confirmar_pedido` | Utilidad | Hola {nombre}, recibimos tu pedido de {producto} por {valor}, pago al recibir en {dirección}. ¿Lo confirmas? [Sí, confirmo] [Corregir] [Cancelar] |
| `recordar_confirmacion` | Utilidad | {nombre}, tu pedido de {producto} espera tu confirmación para despacharlo. [Sí, confirmo] [Cancelar] |
| `guia_generada` | Utilidad | Tu pedido va en camino con {transportadora}. Guía: {guía}. Llega el {fecha}. |
| `en_reparto` | Utilidad | Hoy te llega tu pedido. Ten listos {valor} en efectivo. |
| `novedad` | Utilidad | {nombre}, la transportadora no pudo entregarte tu pedido: {motivo}. ¿Lo intentamos mañana? [Sí] [Cambiar dirección] |
| `entregado` | Utilidad | Tu pedido fue entregado. Si algo no salió bien, respóndenos aquí. |
