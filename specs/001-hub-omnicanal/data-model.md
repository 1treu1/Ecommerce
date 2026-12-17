# Modelo de datos

> SDD fase 6 · 2026-12-09 · Sale de [spec.md](spec.md)
> Nombres en inglés porque son los del código. 🔒 = dato personal o secreto.

## TL;DR

- **21 tablas para el MVP**, 7 más para las etapas siguientes.
- La tabla central es `order`. Todo lo que cuesta un pedido queda en `order_cost`: de ahí sale **cuánto ganaste de verdad**.
- Cada pedido **congela** el precio y el costo con los que se vendió.

## Reglas para todas las tablas

| Tema | Regla |
|---|---|
| Nombres | Aquí en singular; en la base, en plural (`orders`, `users`), porque `order` y `user` son palabras reservadas de SQL |
| Base de datos | D1 de Cloudflare (SQLite) con Drizzle. Los cambios que van juntos se hacen con `batch` |
| Identificador | UUID v7, como texto |
| Plata | Entero en pesos, sin decimales |
| Fechas | Texto ISO en UTC. Se muestran en hora de Colombia |
| Datos externos | Único por (`source`, `external_id`): así no se duplica un pedido |
| Borrado | No se borra, se marca. Excepción: datos personales que el cliente pide borrar |

## Cómo se relacionan

```mermaid
erDiagram
  supplier ||--o{ supplier_offer : ofrece
  product ||--|{ product_variant : tiene
  product_variant ||--o{ supplier_offer : "se consigue en"
  product_variant ||--o{ listing : "se publica en"
  customer ||--o{ order : hace
  customer ||--o{ consent : autoriza
  order ||--|{ order_item : contiene
  product_variant ||--o{ order_item : "se vende en"
  supplier_offer ||--o{ order_item : "se despacha desde"
  order ||--o{ order_cost : cuesta
  order ||--o{ shipment : "se envía en"
  shipment ||--o{ shipment_event : registra
  customer ||--o{ conversation : escribe
  conversation ||--|{ message : contiene
  message ||--o| ai_suggestion : recibe
  question_type ||--o{ ai_suggestion : clasifica
```

## Tablas del MVP

### Productos y proveedores (US2)

| Tabla | Para qué | Campos importantes |
|---|---|---|
| `supplier` | Quién te surte | `name`, `type` (plataforma, local, propio), `connection` (api, archivo, manual), `ships_with_ml_label`, `dispatch_hours`, `return_address`, `active` |
| `product` | Lo que vendes | `name`, `category`, `sheet` (ficha que lee la IA), `weight_g`, `photos`, `permit_required`, `permit_url`, `score`, `status` (idea, en prueba, activo, descartado) |
| `product_variant` | Color o presentación | `product_id`, `sku`, `attributes` |
| `supplier_offer` | Qué proveedor tiene qué, y a cuánto | `variant_id`, `supplier_id`, `cost`, `stock`, `stock_checked_at`, `priority`, `allowed_channels` |
| `listing` | Publicación en un canal | `variant_id`, `channel`, `external_id`, `type` (clásica, premium), `price`, `published_stock`, `estimated_margin`, `status` (borrador, activa, pausada, bloqueada), `block_reason` |

**Regla de stock:** `published_stock = stock − 2`. Si `stock < 3`, o `stock_checked_at` tiene más de 24 horas, la publicación se pausa. El 2 y el 3 son configuración.

### Clientes (US3)

| Tabla | Para qué | Campos importantes |
|---|---|---|
| `customer` | Quién te compra | 🔒 `name`, 🔒 `phone`, `city`, `returns_count`, `risk_flag`, `erased_at` |
| `consent` | Prueba de su autorización | `customer_id`, `kind` (datos, promociones), `text`, `channel`, `granted_at`, `revoked_at` |

### Pedidos y plata (US1, US6)

| Tabla | Para qué | Campos importantes |
|---|---|---|
| `order` | El pedido | `channel`, `external_id`, `customer_id`, `status`, `payment_method` (contraentrega, anticipado, mercado libre), `total`, 🔒 `address`, `city`, `suspicious_reason`, `expires_at`, `confirmed_at` |
| `order_item` | Qué lleva | `order_id`, `variant_id`, `offer_id`, `quantity`, `price`, `cost` (congelados) |
| `order_cost` | Todo lo que costó | `order_id`, `kind` (comisión, cargo fijo, envío, flete de devolución, pasarela, anuncio, impuesto, mensajes), `amount`, `is_estimate`, `source` |

**Ganancia de un pedido:** si se entregó, `total − costo de los productos − todos sus order_cost`. Si se devolvió, solo los costos, en negativo. Un costo empieza como estimado (`is_estimate`) y se reemplaza por el real cuando llega la liquidación.

### Envíos (US4)

| Tabla | Para qué | Campos importantes |
|---|---|---|
| `shipment` | El paquete | `order_id`, `carrier`, `tracking_number`, `status`, `label_url`, `return_reason` |
| `shipment_event` | Cada movimiento | `shipment_id`, `status`, `raw_status` (como lo llama la transportadora), `occurred_at` |

### Conversaciones e IA (US5)

| Tabla | Para qué | Campos importantes |
|---|---|---|
| `conversation` | Un chat o una pregunta | `channel`, `external_id`, `customer_id`, `order_id`, `listing_id`, `status` (abierta, espera tu respuesta, cerrada) |
| `message` | Cada mensaje | `conversation_id`, `direction`, `author` (cliente, dueño, ayudante, IA, sistema), 🔒 `text`, `sent_at` |
| `ai_suggestion` | Lo que propone la IA | `message_id`, `question_type_id`, `text`, `status` (pendiente, aprobada, editada, descartada, pasada a persona), `model`, `cost_usd`, `sources` (qué datos usó) |
| `question_type` | Tipos de pregunta y sus aciertos | `name`, `released` (si responde sola), `approved_of_last_100` |

### El sistema (cimientos)

| Tabla | Para qué | Campos importantes |
|---|---|---|
| `user` | Quién entra. La maneja Better Auth, con sus tablas de sesión | `email`, `role` (dueño, ayudante) |
| `account_connection` | Conexión con cada servicio | `service`, 🔒 `credentials` (cifradas), `expires_at`, `status` |
| `inbound_event` | El buzón | `source`, `external_id`, `type`, `payload`, `received_at`, `processed_at`, `attempts`, `error` |
| `automation` | Los interruptores | `name`, `enabled`, `limits`, `last_run_at` |
| `audit_log` | Quién hizo qué | `actor_type` (persona, automatización, IA), `actor_id`, `action`, `entity`, `entity_id`, `before`, `after`, `rule`, `occurred_at` |

## Estados de un pedido

```mermaid
stateDiagram-v2
  [*] --> Nuevo
  Nuevo --> EnRevision: sospechoso
  Nuevo --> PorConfirmar: contraentrega
  Nuevo --> PorPagar: pago anticipado
  Nuevo --> Listo: Mercado Libre, ya pagado
  EnRevision --> PorConfirmar: lo apruebas
  EnRevision --> Cancelado: lo rechazas
  PorConfirmar --> Listo: el cliente confirma
  PorConfirmar --> Cancelado: 24 h sin respuesta
  PorPagar --> Listo: pago aprobado
  PorPagar --> Cancelado: 24 h sin pago
  Listo --> EnProveedor: se le envía la orden
  EnProveedor --> SinStock
  SinStock --> EnProveedor: segundo proveedor
  SinStock --> Cancelado: tú decides
  EnProveedor --> Despachado
  Despachado --> Entregado
  Despachado --> Devuelto
  Entregado --> EnReclamo
  EnReclamo --> Entregado: resuelto
  EnReclamo --> Devuelto: lo apruebas
  Cancelado --> Listo: confirma tarde y hay stock
  Devuelto --> [*]
```

| Lo que ves | En el código | Quién lo cambia |
|---|---|---|
| Nuevo | `new` | El sistema |
| En revisión | `under_review` | **Tú** |
| Por confirmar | `awaiting_confirmation` | El cliente |
| Por pagar | `awaiting_payment` | La pasarela |
| Listo | `ready` | El sistema |
| En el proveedor | `sent_to_supplier` | El sistema |
| Sin stock | `out_of_stock` | El proveedor; **tú** decides |
| Despachado | `shipped` | La transportadora |
| Entregado | `delivered` | La transportadora |
| En reclamo | `in_claim` | **Tú** |
| Devuelto | `returned` | La transportadora |
| Cancelado | `cancelled` | El sistema o **tú** |

Los estados de un envío están en [05-logistica-envios-colombia.md](../../research/05-logistica-envios-colombia.md#3-estados-de-un-envío-modelo-normalizado).

## Tablas de las siguientes etapas

| Tabla | Etapa | Para qué |
|---|---|---|
| `payment` | 2 · US7 | Pagos por pasarela |
| `settlement` | 2 · US7 | Lo que te liquidó Mercado Pago, Wompi o la plataforma |
| `product_test` | 2 · US8 | Prueba de un producto: gasto, pedidos, decisión |
| `ad_spend` | 2 · US8 | Gasto diario en anuncios |
| `support_case` | 2 · US9 | Devolución, garantía o reclamo, con su fecha límite |
| `invoice` | 2 · US10 | Factura y nota crédito |
| `stock_movement` | 3 · US12 | Entradas y salidas del inventario propio |

## Cuánto tiempo se guardan los datos

| Dato | Cuánto | Por qué |
|---|---|---|
| Pedidos y facturas | 10 años ⚠️ (confirmar con el contador) | Soportes contables |
| Chats | 2 años | Reclamos y garantía |
| Avisos del buzón | 90 días | Volver a procesar |
| Datos personales de quien pide borrarlos | Máximo 15 días hábiles ⚠️ | Ley 1581 |
