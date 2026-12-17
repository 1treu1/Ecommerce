# Especificación 001: hub omnicanal

> SDD fase 3 · **Borrador**, a la espera de tus respuestas en [01-preguntas-clave.md](../../01-preguntas-clave.md) · 2026-12-09
> Dice **qué** debe hacer el sistema y **por qué**. El **cómo** está en [plan.md](plan.md).

## TL;DR

- El hub reúne en un solo lugar los productos, proveedores, pedidos, conversaciones, envíos y cuentas de una tienda que vende por Mercado Libre, Facebook, Instagram y WhatsApp **sin inventario propio**.
- **Primero va la tienda pública (US0)**, porque sin ella no puedes vender por redes. Después, el **MVP del hub: 6 historias**: pedidos, catálogo con margen, confirmación de contraentrega, envíos, respuestas con IA y control del negocio.
- Son **62 requisitos**: 43 de la tienda y el MVP (P1), 15 de la segunda etapa (P2) y 4 de la tercera (P3).
- **Nada que mueva plata hacia afuera o decida un reclamo ocurre sin tu aprobación.**

## Quién lo usa

| Persona | Qué necesita |
|---|---|
| **Dueño** (tú) | Ver todo desde el celular, aprobar y decidir |
| **Ayudante** (más adelante) | Responder chats y confirmar pedidos, sin ver ganancias ni tocar dinero |
| **Cliente** | Comprar fácil, saber cuándo llega y poder reclamar |
| **Proveedor** | Recibir pedidos claros con su etiqueta |
| **Asistente de IA** | Consultar y proponer, nunca decidir |

---

## La tienda (P1, fase 0)

### US0 · Comprar en un minuto desde el celular

Como cliente, quiero ver el producto, saber cuánto me cuesta todo y pedirlo sin crear una cuenta.

**Cómo se prueba sola:** entra desde el celular, agrega un producto al carrito y haz el pedido.

1. **Dado** que llego desde un anuncio, **cuando** abre la página del producto, **entonces** veo foto, precio total, envío, tiempo de entrega y mis derechos antes de pedir.
2. **Dado** que escojo el pack de 2, **cuando** lo agrego, **entonces** veo cuánto ahorro y el total.
3. **Dado** que lleno mis datos y acepto la política, **cuando** toco "Pedir", **entonces** se abre WhatsApp con el pedido escrito.
4. **Dado** que no acepto la política de datos, **entonces** no puedo enviar el pedido.
5. **Dado** que cierro la página, **cuando** vuelvo, **entonces** mi carrito sigue ahí.
6. **Dado** que un producto está agotado, **entonces** no se puede pedir.

| ID | El sistema… |
|---|---|
| **FR-013** | DEBE tener una página por producto con precio total, envío, tiempo de entrega y derechos del comprador. *[NECESITA CLARIFICACIÓN: Q-04 y Q-14, qué productos y qué marca]* |
| **FR-057** | DEBE tener un carrito que sume productos y packs, y que se conserve si el cliente vuelve. |
| **FR-058** | DEBE permitir pedir sin crear cuenta, escogiendo contraentrega o pago anticipado. |
| **FR-059** | DEBE pedir la autorización de datos antes de recibir el pedido. |
| **FR-060** | DEBE enviar el pedido a tu WhatsApp mientras no exista el hub, y al hub cuando exista. |
| **FR-061** | DEBE publicar quién vende y las políticas de datos, envíos, retracto, garantía y términos. |
| **FR-062** | DEBE entregar el catálogo en el formato que leen Meta y Google. |

---

## Historias del MVP del hub (P1)

### US1 · Todos los pedidos en un solo lugar

Como dueño, quiero ver en una sola lista los pedidos de todos los canales, para no revisar cuatro aplicaciones ni olvidar un despacho.

**Cómo se prueba sola:** compra un producto en Mercado Libre y registra un pedido de WhatsApp; los dos aparecen en la misma lista.

1. **Dado** que hay una publicación activa, **cuando** alguien compra en Mercado Libre, **entonces** el pedido aparece en menos de 2 minutos con producto, valor, proveedor y estado.
2. **Dado** que Mercado Libre avisa dos veces de la misma venta, **cuando** llega el segundo aviso, **entonces** sigue habiendo un solo pedido.
3. **Dado** que el hub estuvo caído 10 minutos, **cuando** vuelve, **entonces** recupera solo los pedidos que entraron.
4. **Dado** un pedido pagado, **cuando** está listo, **entonces** el proveedor lo recibe con su etiqueta.

| ID | El sistema… |
|---|---|
| **FR-001** | DEBE reunir en una lista los pedidos de Mercado Libre, de la tienda y de WhatsApp, con los mismos estados. *[NECESITA CLARIFICACIÓN: Q-06, qué canal se conecta primero]* |
| **FR-002** | DEBE permitir registrar un pedido a mano en menos de un minuto. |
| **FR-003** | DEBE procesar cada aviso de una plataforma una sola vez, y recuperar en máximo 15 minutos los que se pierdan. |
| **FR-004** | DEBE pasarle al proveedor cada pedido listo, con la etiqueta de envío si es de Mercado Libre. *[NECESITA CLARIFICACIÓN: Q-05 y Q-11, qué proveedor y desde dónde despacha]* |
| **FR-005** | DEBE despachar solo pedidos pagados o con contraentrega confirmada. |

### US2 · Catálogo con margen real y stock seguro

Como dueño, quiero que el sistema me diga cuánto gano con cada producto y no me deje vender lo que no tengo, para no perder plata ni reputación.

**Cómo se prueba sola:** carga un producto, mira su margen en cada canal y publícalo.

1. **Dado** un producto que cuesta $60.000, **cuando** intento publicarlo a $89.900 en Mercado Libre, **entonces** el hub muestra un margen del 4,9 % y no lo publica.
2. **Dado** que el proveedor tiene 5 unidades, **cuando** se publica, **entonces** Mercado Libre muestra 3.
3. **Dado** que el proveedor baja a 2 unidades, **cuando** el hub se entera, **entonces** pausa la publicación y me avisa.
4. **Dado** que el último dato de stock tiene más de 24 horas, **entonces** la publicación se pausa.

| ID | El sistema… |
|---|---|
| **FR-006** | DEBE guardar por producto uno o más proveedores, con costo, stock, tiempo de despacho y canales permitidos. |
| **FR-007** | DEBE recibir precio y stock del proveedor por conexión, archivo o a mano, y mostrar de cuándo es el dato. |
| **FR-008** | DEBE calcular el margen y el puntaje de cada producto en cada canal antes de publicarlo. |
| **FR-009** | DEBE impedir que se publique un producto con margen menor al mínimo, que falle un filtro obligatorio o que necesite un permiso que no está cargado. *[NECESITA CLARIFICACIÓN: Q-09, margen mínimo]* |
| **FR-010** | DEBE publicar en Mercado Libre y mantener al día precio y stock. |
| **FR-011** | DEBE publicar menos stock del que tiene el proveedor, y pausar la publicación si se agota o si el dato tiene más de 24 horas. |
| **FR-012** | DEBE impedir que se publique en Mercado Libre un producto cuyo proveedor no despache con tu etiqueta. |

### US3 · Confirmar la contraentrega antes de despachar

Como dueño, quiero que cada cliente confirme antes de despachar, porque de eso depende [ganar o perder plata](economia-unitaria.md#4-contraentrega-con-anuncios-línea-por-línea).

**Cómo se prueba sola:** haz un pedido contraentrega con tu propio celular.

1. **Dado** un pedido contraentrega nuevo, **cuando** entra, **entonces** el cliente recibe en menos de 5 minutos un WhatsApp con producto, valor y dirección, y la opción de confirmar o corregir.
2. **Dado** que confirma, **entonces** el pedido queda listo para despachar.
3. **Dado** que no responde a 3 mensajes en 24 horas, **entonces** el pedido se cancela y no se despacha.
4. **Dado** un teléfono con 2 devoluciones anteriores, **cuando** pide otra vez, **entonces** queda marcado y espera mi decisión.

| ID | El sistema… |
|---|---|
| **FR-014** | DEBE pedir confirmación por WhatsApp de cada pedido contraentrega en menos de 5 minutos, con producto, valor y dirección. *[NECESITA CLARIFICACIÓN: Q-08]* |
| **FR-015** | DEBE insistir hasta 2 veces y cancelar a las 24 horas sin respuesta. |
| **FR-016** | DEBE dejar que el cliente corrija la dirección o cancele antes del despacho. |
| **FR-017** | DEBE marcar los pedidos sospechosos y dejar que tú decidas. *[NECESITA CLARIFICACIÓN: Q-23, ciudades excluidas]* |

### US4 · Saber dónde va cada paquete

Como dueño, quiero enterarme de un problema de entrega el mismo día, para salvar la venta.

**Cómo se prueba sola:** simula una novedad en un envío y revisa los avisos.

1. **Dado** un envío con guía, **cuando** cambia de estado, **entonces** el cliente recibe un aviso, si no es de Mercado Libre.
2. **Dado** que la transportadora no encontró al cliente, **cuando** el hub lo sabe, **entonces** el cliente recibe un mensaje y yo una alerta en menos de 30 minutos.
3. **Dado** que un pedido se devuelve, **cuando** cierro el caso, **entonces** debo escoger el motivo.

| ID | El sistema… |
|---|---|
| **FR-018** | DEBE mostrar todos los envíos con los mismos estados, sin importar el canal o la transportadora. |
| **FR-019** | DEBE actualizar los estados en cuanto cambien, o consultarlos al menos cada hora. |
| **FR-020** | DEBE avisarle al cliente por WhatsApp cuando hay guía, sale a reparto y se entrega. No aplica a Mercado Libre, que ya avisa. |
| **FR-021** | DEBE avisarles al cliente y a ti de una novedad en menos de 30 minutos desde que la conoce. |
| **FR-022** | DEBE guardar el motivo de cada devolución y calcular la tasa por producto, proveedor y ciudad. |

### US5 · Responder rápido con ayuda de la IA

Como dueño, quiero que la IA me deje lista la respuesta, para contestar en segundos sin que prometa algo falso.

**Cómo se prueba sola:** haz 10 preguntas reales y aprueba o corrige cada respuesta.

1. **Dado** que preguntan "¿de qué color hay?", **cuando** la ficha lo dice, **entonces** la IA propone la respuesta y yo la envío con un toque.
2. **Dado** que preguntan algo que la ficha no dice, **entonces** la IA no inventa: me lo pasa.
3. **Dado** un mensaje que dice "quiero mi plata", **entonces** la IA no responde y me llega una alerta.
4. **Dado** que aprobé sin cambios 95 de las últimas 100 respuestas sobre disponibilidad, **entonces** puedo dejar que esas las responda sola.

| ID | El sistema… |
|---|---|
| **FR-023** | DEBE reunir en una bandeja las preguntas de Mercado Libre y los chats de WhatsApp. |
| **FR-024** | DEBE proponer una respuesta usando solo la ficha del producto, las políticas de la tienda y el estado del pedido. |
| **FR-025** | NO DEBE enviar una respuesta de la IA sin aprobación, salvo en los tipos de pregunta que hayas liberado. *[NECESITA CLARIFICACIÓN: Q-13]* |
| **FR-026** | DEBE pasarte lo que la IA no sepa, lo que hable de reclamos, plata o salud, y a quien pida una persona. *[NECESITA CLARIFICACIÓN: Q-12, horario]* |
| **FR-027** | NO DEBE incluir datos de contacto ni enlaces en mensajes de Mercado Libre. |
| **FR-028** | DEBE contar los aciertos de la IA por tipo de pregunta y dejarte liberar un tipo desde 95 de 100. |

### US6 · Saber cuánto gané y qué se dañó

Como dueño, quiero ver mi ganancia real y enterarme de los problemas sin buscarlos.

**Cómo se prueba sola:** compara la ganancia de 10 pedidos con tus cuentas a mano.

1. **Dado** un pedido entregado, **cuando** abro su detalle, **entonces** veo cada costo y lo que me quedó.
2. **Dado** que son las 8 p. m., **entonces** me llega un resumen: ventas, ganancia, pendientes y problemas.
3. **Dado** que los reclamos llegan al 1,75 % (la mitad del límite), **entonces** me llega una alerta.
4. **Dado** que algo se comporta raro, **cuando** toco "apagar todo", **entonces** no sale ningún mensaje ni publicación automática.

| ID | El sistema… |
|---|---|
| **FR-029** | DEBE calcular la ganancia real de cada pedido, y por producto, canal y proveedor. |
| **FR-030** | DEBE enviarte un resumen diario. |
| **FR-031** | DEBE avisarte cuando reclamos, cancelaciones o demoras de Mercado Libre lleguen a la mitad del límite. |
| **FR-032** | DEBE avisarte cuando un proveedor cumpla menos del mínimo. |
| **FR-033** | DEBE avisarte de una falla: aviso sin procesar, conexión caída o copia de seguridad fallida. |
| **FR-034** | DEBE tener un interruptor por cada automatización y uno general. |

### Requisitos comunes del MVP

| ID | El sistema… |
|---|---|
| **FR-035** | DEBE pedir inicio de sesión, con los roles dueño y ayudante. |
| **FR-036** | DEBE guardar quién hizo qué y cuándo: persona, automatización o IA. |
| **FR-037** | DEBE guardar la autorización de datos de cada cliente con fecha, texto y canal, y permitir consultarla y borrar sus datos. |

---

## Historias de la segunda etapa (P2)

### US7 · Cobrar por adelantado y cuadrar la caja
**Dado** que un cliente prefiere pagar antes, **cuando** lo pide, **entonces** recibe un link y, al aprobarse el pago, su pedido queda listo.

| ID | El sistema… |
|---|---|
| **FR-038** | DEBE crear un link de pago y enviárselo al cliente. |
| **FR-039** | DEBE comprobar que cada aviso de pago es auténtico antes de dar el pedido por pagado. |
| **FR-040** | DEBE cancelar los pagos pendientes a las 24 horas y liberar el stock. |
| **FR-041** | DEBE comparar cada día pedidos, pagos y liquidaciones, y avisar de las diferencias. |
| **FR-042** | DEBE exigir tu aprobación para reembolsar. |

### US8 · Saber qué anuncio apagar y cuál subir
**Dado** un producto que gastó $150.000 sin pedidos confirmados, **cuando** reviso el tablero, **entonces** me recomienda eliminarlo.

| ID | El sistema… |
|---|---|
| **FR-043** | DEBE llevar el registro de cada prueba de producto: gasto, pedidos confirmados y entregados, y costo por pedido. |
| **FR-044** | DEBE recomendar eliminar, cambiar o escalar según el [CPA máximo](economia-unitaria.md#5-el-cpa-máximo-cuánto-puedes-pagar-por-un-pedido). |
| **FR-045** | DEBE informar la venta a Meta solo cuando se entrega. |
| **FR-046** | DEBE mantener al día el catálogo de Meta. |
| **FR-047** | DEBE aplicar un tope diario al gasto de anuncios y avisar antes de alcanzarlo. *[NECESITA CLARIFICACIÓN: Q-10]* |
| **FR-048** | DEBE bloquear promociones sin autorización, fuera de horario, en festivos o a números excluidos. |

### US9 · Devoluciones y reclamos sin perder un plazo
**Dado** que un cliente ejerce su retracto, **cuando** registro el caso, **entonces** veo cuántos días me quedan y me avisa antes de que se venzan.

| ID | El sistema… |
|---|---|
| **FR-049** | DEBE registrar devoluciones, garantías y reclamos, con motivo, evidencia y estado. |
| **FR-050** | DEBE contar los plazos legales y avisarte antes de que venzan. |
| **FR-051** | NO DEBE decidir un reclamo, una garantía ni una devolución sin ti. |

### US10 · Facturar sin digitar
**Dado** un pedido entregado, **entonces** se emite la factura y le llega al cliente.

| ID | El sistema… |
|---|---|
| **FR-052** | DEBE emitir la factura electrónica y la nota crédito por un proveedor autorizado. *[NECESITA CLARIFICACIÓN: Q-07 y Q-16]* |

---

## Historias de la tercera etapa (P3)

### US11 · Manejar la tienda conversando con Claude
**Dado** que le pregunto a Claude "¿qué pedidos tienen problemas hoy?", **entonces** me responde con datos reales y me deja borradores para aprobar.

| ID | El sistema… |
|---|---|
| **FR-053** | DEBE dejar que un asistente de IA consulte la tienda y cree borradores, con permisos separados de lectura, borrador y escritura. |
| **FR-054** | NO DEBE dejar que el asistente cobre, reembolse, borre ni publique sin tu aprobación. |

### US12 · Tener inventario propio del producto ganador
**Dado** que compré 50 unidades, **cuando** se venden, **entonces** el stock baja solo y me avisa cuándo reponer.

| ID | El sistema… |
|---|---|
| **FR-055** | DEBE manejar inventario propio: entradas, salidas y mínimo. *[NECESITA CLARIFICACIÓN: Q-22]* |
| **FR-056** | DEBE cotizar y generar guías con una transportadora. |

---

## Casos difíciles

| Qué pasa | Qué hace el sistema |
|---|---|
| El proveedor se queda sin stock después de la venta | Avisa de inmediato y propone el segundo proveedor. Nunca cancela solo en Mercado Libre |
| El cliente confirma después de las 24 horas | Reactiva el pedido si todavía hay stock y te avisa |
| El mismo cliente hace dos pedidos iguales en una hora | Los marca como posible duplicado y pregunta al cliente |
| Los avisos llegan desordenados (entregado antes que en camino) | Se queda con el estado más avanzado |
| El proveedor sube el costo con pedidos abiertos | Los pedidos abiertos guardan el costo con el que se vendieron. Revisa el margen de los nuevos |
| El cliente manda un audio o una foto | Pasa a una persona |
| La IA o WhatsApp no funcionan | Los mensajes esperan en la bandeja, y te avisa |
| Un pago se aprueba después de cancelar el pedido | Reactiva si hay stock; si no, prepara el reembolso para tu aprobación |
| Piden borrar sus datos con un pedido abierto | Espera a que cierre el pedido. Conserva lo que la ley obliga, como la factura |
| Es festivo y el proveedor no despacha | Ajusta la fecha de entrega que le muestra al cliente |

## Requisitos de calidad

| ID | Requisito |
|---|---|
| **NFR-001** | Responde a los avisos de las plataformas en menos de medio segundo. |
| **NFR-002** | Está disponible el 99 % del mes. Si se cae, no pierde pedidos. |
| **NFR-003** | Todo el trabajo diario se hace desde el celular. Cada pantalla abre en menos de 3 segundos con 4G. |
| **NFR-004** | El software cuesta máximo USD 70 al mes en el MVP. |
| **NFR-005** | Las llaves y contraseñas van cifradas y fuera del código. El dueño entra con doble verificación. |
| **NFR-006** | Los datos de un cliente se borran en máximo 15 días hábiles desde que lo pide ⚠️ (plazo de reclamos de la Ley 1581). |
| **NFR-007** | El dinero se guarda en pesos enteros, y las fechas se muestran en hora de Colombia. |
| **NFR-008** | Cambiar de transportadora, pasarela o proveedor no obliga a tocar el resto. |
| **NFR-009** | Hay copia diaria, y se puede restaurar en menos de 4 horas. Se ensaya cada mes. |
| **NFR-010** | Toda acción automática se puede explicar: qué regla la disparó y con qué dato. |
| **NFR-011** | En la tienda, lo principal se ve en menos de 2,5 segundos en un celular con 4G. |

## Cómo sabremos que funciona

| ID | Meta | Cuándo se mide |
|---|---|---|
| **SC-001** | El 100 % de los pedidos está en el hub en menos de 15 minutos | Primer mes |
| **SC-002** | 0 pedidos contraentrega despachados sin confirmar | Siempre |
| **SC-003** | 0 cancelaciones en Mercado Libre por falta de stock | Cada 30 días |
| **SC-004** | Se entrega al menos el 75 % de los pedidos contraentrega despachados | Cada mes |
| **SC-005** | La mitad de las preguntas se responde en menos de 15 minutos en horario | Cada semana |
| **SC-006** | Apruebas sin cambios el 80 % de lo que propone la IA | Cada mes |
| **SC-007** | Atender 10 pedidos diarios te toma menos de una hora | Tercer mes |
| **SC-008** | La ganancia que muestra el hub difiere menos del 2 % de lo que llega al banco | Cada mes |
| **SC-009** | El 90 % de las novedades se atiende el mismo día | Cada mes |
| **SC-010** | El software cuesta menos de USD 70 al mes | Cada mes |

## Qué datos maneja

Productos y variantes · proveedores y sus ofertas · publicaciones por canal · clientes y autorizaciones · pedidos · pagos · envíos · devoluciones y reclamos · conversaciones y propuestas de la IA · automatizaciones · registro de acciones. El detalle está en [data-model.md](data-model.md).

## Fuera de alcance por ahora

- Cobrar con tarjeta dentro de la tienda (llega con US7).
- Bot de posventa de Mercado Libre: [lo está asumiendo su propia IA](../../research/01-mercado-libre-colombia.md).
- Publicar automáticamente en Facebook Marketplace: no hay forma oficial.
- Que la IA cambie precios o presupuestos sola.
- Contabilidad y declaración de impuestos.
- Vender el hub a otros (cambia si respondes D en Q-01).
- TikTok Shop, importaciones y bodega externa.

## Supuestos

Hasta que respondas, la spec usa las opciones ✅ de [01-preguntas-clave.md](../../01-preguntas-clave.md): persona natural con RUT, 10 horas a la semana, hogar y organización, plataforma nacional más 1 o 2 proveedores, Mercado Libre primero, contraentrega confirmada, margen mínimo del 20 % y arranque en enero de 2027.
