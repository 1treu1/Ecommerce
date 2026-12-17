# Matriz de automatización: qué automatizar y qué no

> SDD fase 4 · 2026-12-09 · Cubre todo el ciclo, desde elegir el producto hasta declarar impuestos
> El porqué de las reglas está en [09-automatizacion-e-ia.md](../../research/09-automatizacion-e-ia.md). Si otro documento dice algo distinto sobre un proceso, vale esta matriz.

## TL;DR

De los 50 procesos del negocio:

| | 🟢 Automático | 🟡 Semiautomático | 🔴 Manual |
|---|---|---|---|
| **MVP** (primeros 3 meses) | **20** | 6 | 24 |
| **Después** | **29** | 13 | 8 |

- **Automatiza primero estas cinco:** reunir los pedidos, pausar lo que se queda sin stock, confirmar la contraentrega, reunir los mensajes y recibir alertas.
- **Estas ocho nunca se automatizan:** decidir qué vender, negociar con proveedores, revisar calidad, prender un anuncio, la posventa de Mercado Libre, las devoluciones, los reclamos y los impuestos.
- **Regla general:** lo que se repite y se puede deshacer, automático. Lo que cuesta plata, reputación o un lío legal, lo decides tú.

## Cómo leerla

- **🟢 Auto:** ocurre solo. Tú solo ves el resultado o una alerta.
- **🟡 Semi:** el sistema o la IA lo prepara y **tú apruebas** con un toque.
- **🔴 Manual:** lo haces tú. El sistema, si acaso, te avisa.
- **Puntaje** (5 a 25): suma de frecuencia, qué tan barato es equivocarse, qué tan fácil es deshacerlo, qué tan poco juicio pide y qué tan claro está el proceso. **20 o más, automático; 13 a 19, semiautomático; menos de 13, manual.**
- **💰 o ⚖️:** sale plata, o hay ley o reputación de por medio. Nunca pasa a automático, aunque el puntaje alcance.
- **🔴 con 20 puntos o más:** se puede automatizar, pero se construye después del MVP.
- **En negrita:** no se automatiza nunca.

## La matriz

### 1. Elegir qué vender

| ID | Proceso | MVP | Después | Puntaje | Se activa cuando… | Freno | Requisito |
|---|---|---|---|---|---|---|---|
| A-01 | Calcular el margen y el puntaje de un producto | 🟢 Auto | 🟢 Auto | 22 | Creas o cambias un producto | Si no pasa, no deja publicar | FR-008, FR-009 |
| A-02 | **Decidir qué producto vender** | 🔴 Manual | 🔴 Manual | 10 | Tú | Pedido de muestra primero | — |
| A-03 | Medir una prueba y recomendar eliminar o escalar | 🔴 Manual | 🟢 Auto | 21 | Cada noche, si hay anuncios | Solo recomienda | FR-043, FR-044 |

### 2. Proveedores

| ID | Proceso | MVP | Después | Puntaje | Se activa cuando… | Freno | Requisito |
|---|---|---|---|---|---|---|---|
| A-04 | **Buscar y negociar un proveedor** | 🔴 Manual | 🔴 Manual | 8 | Tú | Dos proveedores por producto ganador | — |
| A-05 | **Revisar la calidad con una muestra** | 🔴 Manual | 🔴 Manual | 9 | Producto nuevo | Sin muestra no se publica | — |
| A-06 | Traer precio y stock del proveedor | 🟢 Auto | 🟢 Auto | 23 | Cada hora, o al subir su archivo | Con más de 24 h, se pausa la publicación | FR-006, FR-007 |
| A-07 | Pasarle el pedido y la etiqueta | 🟢 Auto | 🟢 Auto | 21 | Pedido pagado o confirmado | Nunca sin pago ni confirmación | FR-004, FR-005 |
| A-08 | Detectar que un proveedor falla y proponer otro | 🟡 Semi | 🟡 Semi | 13 | Cumple menos del mínimo | Tú decides el cambio | FR-032 |

### 3. Publicar

| ID | Proceso | MVP | Después | Puntaje | Se activa cuando… | Freno | Requisito |
|---|---|---|---|---|---|---|---|
| A-09 | Escribir la ficha y preparar las fotos | 🟡 Semi | 🟡 Semi | 17 | Producto aprobado | Tú la lees antes de publicar | FR-053 |
| A-10 | Publicar y actualizar precio y stock en Mercado Libre | 🟢 Auto | 🟢 Auto | 22 | Cambia el precio o el stock | Nunca bajo el margen mínimo | FR-010, FR-012 |
| A-11 | Pausar lo que se queda sin stock | 🟢 Auto | 🟢 Auto | 24 | Quedan menos de 3 | Te avisa | FR-011 |
| A-12 | Cambiar precios según la competencia | 🔴 Manual | 🟡 Semi | 15 | Cada semana | Nunca bajo el margen mínimo | FR-008 |
| A-13 | Mantener el catálogo de Meta | 🟢 Auto | 🟢 Auto | 23 | Publicas la tienda; después, cambia el precio o el stock | Oculta lo agotado | FR-046, FR-062 |

### 4. Anuncios y contenido

| ID | Proceso | MVP | Después | Puntaje | Se activa cuando… | Freno | Requisito |
|---|---|---|---|---|---|---|---|
| A-14 | Escribir guiones, textos y videos | 🟡 Semi | 🟡 Semi | 16 | Producto nuevo | La IA propone; tú grabas y apruebas | FR-053 |
| A-15 | **Crear y prender un anuncio** | 🔴 Manual | 🔴 Manual | 12 💰 | Tú | Tope diario | FR-047 |
| A-16 | Frenar el gasto al llegar al tope | 🟢 Auto | 🟢 Auto | 25 | Gasto del día | En el MVP, el tope se pone en Meta | FR-047 |
| A-17 | Subir el presupuesto de un anuncio que gana | 🔴 Manual | 🟡 Semi | 14 💰 | 3 días seguidos bajo el CPA máximo | Máximo 20 % cada 2 días | FR-044 |
| A-18 | Informarle a Meta las ventas entregadas | 🔴 Manual | 🟢 Auto | 20 | Pedido entregado | Solo las entregadas | FR-045 |

### 5. Atender y vender

| ID | Proceso | MVP | Después | Puntaje | Se activa cuando… | Freno | Requisito |
|---|---|---|---|---|---|---|---|
| A-19 | Reunir preguntas y chats en una bandeja | 🟢 Auto | 🟢 Auto | 24 | Llega un mensaje | — | FR-023 |
| A-20 | Responder preguntas | 🟡 Semi | 🟢 Auto, las frecuentes | 17 | Llega una pregunta | Solo con la ficha; liberar con 95 de 100 | FR-024 a FR-028 |
| A-21 | Cerrar una venta por chat | 🟡 Semi | 🟡 Semi | 17 | El cliente quiere comprar | Tú confirmas el pedido | FR-002, FR-024 |
| A-22 | Escribirle a quien no terminó la compra | 🔴 Manual | 🟡 Semi | 13 ⚖️ | 2 horas sin terminar | Autorización y horario de ley | FR-048 |
| A-23 | Enviar promociones | 🔴 Manual | 🟡 Semi | 12 ⚖️ | Tú la lanzas | Autorización, horario y números excluidos | FR-048 |
| A-24 | **Mensajes posventa de Mercado Libre** | 🔴 Manual | 🔴 Manual | 11 ⚖️ | Llega un mensaje | Lo está asumiendo la IA de Mercado Libre | — |

### 6. Pedidos y pagos

| ID | Proceso | MVP | Después | Puntaje | Se activa cuando… | Freno | Requisito |
|---|---|---|---|---|---|---|---|
| A-25 | Reunir los pedidos de todos los canales | 🟢 Auto | 🟢 Auto | 24 | Entra un pedido | Los repetidos se ignoran | FR-001, FR-003 |
| A-26 | Confirmar la contraentrega | 🟢 Auto | 🟢 Auto | 23 | Pedido contraentrega | Sin confirmar no se despacha | FR-014 a FR-016 |
| A-27 | Marcar pedidos sospechosos | 🟢 Auto | 🟢 Auto | 21 | Entra un pedido | Solo marca; tú decides | FR-017 |
| A-28 | Cancelar lo que no se confirma o no se paga | 🟢 Auto | 🟢 Auto | 22 | Pasan 24 horas | Se puede reactivar | FR-015, FR-040 |
| A-29 | Crear y enviar un link de pago | 🔴 Manual | 🟢 Auto | 21 | El cliente elige pagar antes | El valor sale del pedido | FR-038 |
| A-30 | Dar un pedido por pagado | 🔴 Manual | 🟢 Auto | 20 | La pasarela avisa | Se verifica con la pasarela | FR-039 |

### 7. Envíos

| ID | Proceso | MVP | Después | Puntaje | Se activa cuando… | Freno | Requisito |
|---|---|---|---|---|---|---|---|
| A-31 | Seguir todos los envíos | 🟢 Auto | 🟢 Auto | 24 | Cambia el estado | Si no avisan, consulta cada hora | FR-018, FR-019 |
| A-32 | Avisarle al cliente dónde va su paquete | 🟢 Auto | 🟢 Auto | 21 | Guía, reparto o entrega | Un mensaje por cambio | FR-020 |
| A-33 | Detectar una novedad y escribirle al cliente | 🟢 Auto | 🟢 Auto | 20 | La transportadora no pudo entregar | Te avisa al tiempo | FR-021 |
| A-34 | Elegir transportadora y generar la guía | 🔴 Manual | 🟢 Auto | 20 | Pedido con inventario propio | Hoy lo hace la plataforma | FR-056 |
| A-35 | Reclamar un paquete perdido | 🔴 Manual | 🟡 Semi | 13 | El envío se pierde | El sistema junta las pruebas | FR-049 |

### 8. Devoluciones y reclamos

| ID | Proceso | MVP | Después | Puntaje | Se activa cuando… | Freno | Requisito |
|---|---|---|---|---|---|---|---|
| A-36 | Contar los plazos de ley | 🔴 Manual | 🟢 Auto | 24 | Llega un caso | Avisa 2 días antes | FR-050 |
| A-37 | **Decidir una devolución, cambio o garantía** | 🔴 Manual | 🔴 Manual | 8 ⚖️ | Llega un caso | El sistema arma el caso | FR-049, FR-051 |
| A-38 | **Responder un reclamo** | 🔴 Manual | 🔴 Manual | 8 ⚖️ | Llega un reclamo | Alerta inmediata | FR-051 |
| A-39 | Devolver la plata | 🔴 Manual | 🟡 Semi | 11 💰 | Apruebas la devolución | Tú das el último clic | FR-042 |

### 9. Cuentas e impuestos

| ID | Proceso | MVP | Después | Puntaje | Se activa cuando… | Freno | Requisito |
|---|---|---|---|---|---|---|---|
| A-40 | Calcular la ganancia de cada pedido | 🟢 Auto | 🟢 Auto | 24 | Cambia un costo o un estado | — | FR-022, FR-029 |
| A-41 | Cuadrar pedidos, pagos y liquidaciones | 🔴 Manual | 🟢 Auto | 20 | Cada noche | Avisa las diferencias | FR-041 |
| A-42 | Emitir la factura electrónica | 🔴 Manual | 🟢 Auto | 20 | Pedido entregado | Tú la haces gratis en la DIAN al inicio | FR-052 |
| A-43 | Nota crédito por devolución | 🔴 Manual | 🟡 Semi | 14 | Apruebas la devolución | Tú la apruebas | FR-052 |
| A-44 | **Declarar impuestos** | 🔴 Manual | 🔴 Manual | 5 ⚖️ | Calendario de la DIAN | Contador | — |

### 10. Cuidar el negocio

| ID | Proceso | MVP | Después | Puntaje | Se activa cuando… | Freno | Requisito |
|---|---|---|---|---|---|---|---|
| A-45 | Resumen diario y alertas | 🟢 Auto | 🟢 Auto | 25 | 8 p. m., o cuando algo falla | — | FR-030, FR-033 |
| A-46 | Vigilar la reputación en Mercado Libre | 🟢 Auto | 🟢 Auto | 25 | A la mitad del límite | — | FR-031 |
| A-47 | Guardar la autorización de datos | 🟢 Auto | 🟢 Auto | 23 | El cliente la acepta | Sin ella no hay promociones | FR-037 |
| A-48 | Borrar los datos de quien lo pida | 🟡 Semi | 🟡 Semi | 12 ⚖️ | El cliente lo pide | Tú lo confirmas | FR-037 |
| A-49 | Copias de seguridad | 🟢 Auto | 🟢 Auto | 24 | Cada noche | Avisa si falla | FR-033 |
| A-50 | Que Claude consulte la tienda y prepare borradores | 🔴 Manual | 🟡 Semi | 19 | Tú le preguntas | No cobra, no borra, no publica | FR-053, FR-054 |


## Cómo sube o baja de nivel un proceso

```mermaid
flowchart LR
  M[🔴 Manual] -->|Lo hiciste 10 veces<br/>y escribiste los pasos| S[🟡 Semi]
  S -->|Aprobaste sin cambios<br/>95 de 100| A[🟢 Auto]
  A -->|2 errores en una semana| S
```

- **Los marcados con 💰 o ⚖️ no pasan de 🟡.**
- Cuando algo sube a 🟢, se revisa a mano una muestra de 10 casos cada semana durante un mes.
- Si algo sale mal, el interruptor (FR-034) lo devuelve a 🔴 en un clic.

## Preguntas abiertas

- ¿Qué puede hacer la IA sin preguntarte? → **Q-13** en [01-preguntas-clave.md](../../01-preguntas-clave.md)
- ¿Quién responde y en qué horario? → **Q-12**
