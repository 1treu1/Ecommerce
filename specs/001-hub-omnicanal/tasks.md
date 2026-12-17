# Tareas

> SDD fase 7 · 2026-12-09 · Sale de [spec.md](spec.md) y [plan.md](plan.md)
> **[P]** = se puede hacer en paralelo con otras · **(h)** = horas estimadas ⚠️, programando con ayuda de Claude Code

## TL;DR

| Etapa | Tareas | Horas | Qué tienes al terminar |
|---|---|---|---|
| **0. Vender a mano** | T001–T012 | 20 | Tus primeras ventas, sin programar |
| **0B. La tienda** | T078–T085 | 15, **14 ya hechas** | La página donde compran tus clientes |
| **1. MVP** | T013–T058 | 113 | El hub con las 6 historias P1 |
| **2. Segunda etapa** | T059–T072 | 38,5 | Pagos, anuncios, reclamos y factura |
| **3. Tercera etapa** | T073–T077 | 22 | Claude conectado e inventario propio |

**Puedes parar después de cualquier fase y seguir vendiendo.**

---

## Fase 0 · Vender a mano (20 h, sin programar)

- [ ] **T001** (0,5 h) Responder las 7 preguntas rojas de [01-preguntas-clave.md](../../01-preguntas-clave.md). *Listo:* tienen respuesta.
- [ ] **T002** [P] (2 h) RUT con actividad 4791 y una hora con contador. Decidir el Régimen Simple **antes del 26 de febrero de 2027**. *Listo:* RUT actualizado y las 6 preguntas contestadas.
- [ ] **T003** [P] (2 h) Abrir cuentas: Mercado Libre, WhatsApp Business, página de Facebook, Instagram y **dos** plataformas de dropshipping. *Listo:* todas verificadas.
- [ ] **T004** [P] (2 h) Leer y ajustar las políticas que ya trae la tienda, y decidir si compras un dominio con el nombre de tu marca. *Listo:* dicen lo que de verdad vas a cumplir.
- [ ] **T005** (2 h) Escoger 5 productos con [70 puntos o más](../../research/07-producto-y-mercado-colombia.md#3-puntaje-para-elegir-producto). *Listo:* tabla llena. Depende de T001.
- [ ] **T006** (3 h) Conseguir un proveedor con stock que ponga tu etiqueta de Mercado Libre, y hacerle las [10 preguntas](../../01-preguntas-clave.md#preguntas-para-tu-proveedor). *Listo:* acuerdo por escrito.
- [ ] **T007** (1 h) Pedir muestra de 2 productos: una a tu casa y otra a otra ciudad. *Listo:* sabes cuánto tarda y cómo llega.
- [ ] **T008** (2 h) Publicar 2 productos en Mercado Libre, en Marketplace y en tu tienda. *Listo:* activos. Depende de T006 y T007.
- [ ] **T009** [P] (2 h) Grabar 3 videos cortos por producto y subirlos a Instagram y TikTok. *Listo:* publicados.
- [ ] **T010** (1 h) Probar con anuncios: $30.000 al día, 5 días por producto, con tope de gasto en la cuenta. *Listo:* sabes cuántos pedidos confirmados trajo cada uno. Depende de T084.
- [ ] **T011** (2 h) Atender y despachar a mano las primeras 10 ventas, y **escribir los pasos**. *Listo:* un procedimiento de una página.
- [ ] **T012** (0,5 h) Cambiar los supuestos de la [hoja de cálculo](economia-unitaria.md#6-plantilla-para-tu-hoja-de-cálculo) por tus datos. *Listo:* sabes tu margen real.

> ### 🚦 Puerta de salida
> **Al menos una venta cobrada y un producto que deja margen.** Si en 4 semanas no pasa, cambia de producto: no programes el hub.

## Fase 0B · La tienda (15 h)

Cómo se usa y se publica: [guía de la tienda](../../apps/tienda/README.md).

- [x] **T078** (2 h) Crear la tienda con Astro, React y Tailwind, lista para Cloudflare (NFR-011). *Listo:* arma 15 páginas sin errores, y lo principal se ve en menos de 2 segundos con 4G simulada.
- [x] **T079** (3 h) Página de cada producto, con packs, ahorro, entrega y derechos (FR-013). *Listo:* el precio y el botón se ven sin bajar, desde el celular.
- [x] **T080** (3 h) Carrito que suma packs y se conserva (FR-057). *Listo:* si un precio cambió o algo se agotó, avisa antes de pedir.
- [x] **T081** (2 h) Pedido por WhatsApp, sin cuenta y con autorización (FR-058, FR-059, FR-060). *Listo:* sin autorizar los datos, no deja pedir.
- [x] **T082** (2 h) Quién vende, políticas y reclamos con radicado (FR-061). *Listo:* todo se lee desde el celular.
- [x] **T083** (1 h) Catálogo para Meta y Google (FR-062). *Listo:* cada pack sale con precio y foto.
- [ ] **T084** (1 h) **Tú:** poner nombre, WhatsApp, datos del vendedor, productos y fotos reales, y publicar con `npm run publicar`. *Listo:* desaparece la franja de "tienda de prueba", haces un pedido desde otro celular y te llega. Depende de T001, T004 y T007.
- [x] **T085** (1 h) Publicarla en Cloudflare. *Listo:* abre en https://ecommer.1treu1.com, en modo de prueba.

---

## Fase 1 · Preparar el proyecto (11 h)

- [ ] **T013** (2 h) Crear el repositorio con la [estructura del plan](plan.md#7-estructura-del-código), al lado de la tienda. *Listo:* arranca en tu equipo.
- [ ] **T014** [P] (1,5 h) Revisiones automáticas en cada cambio: tipos, pruebas y secretos (NFR-005). *Listo:* un error a propósito no pasa.
- [ ] **T015** [P] (2,5 h) En Cloudflare: base de datos, cola y despliegue automático (NFR-002, NFR-004). *Listo:* un cambio llega solo a internet.
- [ ] **T016** [P] (4 h) **Prueba de conexiones, antes de construir:** un pedido con usuario de prueba en Mercado Libre, un mensaje desde el número de prueba de WhatsApp y una orden con el token de la plataforma de dropshipping. *Listo:* las tres funcionan, o se sabe cuál irá a mano.
- [ ] **T017** [P] (1 h) Verificar el negocio en Meta y pedir la aprobación de las [plantillas](contracts/eventos-e-integraciones.md#6-mensajes-de-whatsapp-que-hay-que-aprobar). Se demora días: hazlo primero. *Listo:* aprobadas.

## Fase 2 · Cimientos (20 h)

- [ ] **T018** (3 h) Tablas y migraciones del MVP (NFR-007). *Listo:* se crean desde cero con un comando.
- [ ] **T019** (3 h) Inicio de sesión con roles y doble verificación (FR-035, NFR-005). *Listo:* el ayudante no ve ganancias.
- [ ] **T020** (4 h) Buzón de avisos: guardar, responder, procesar una vez y reintentar (FR-003, NFR-001). *Listo:* el mismo aviso 2 veces deja 1 resultado, y responde en menos de 500 ms.
- [ ] **T021** (2 h) Registro de acciones (FR-036, NFR-010). *Listo:* todo cambio dice quién, qué y por qué regla.
- [ ] **T022** [P] (1,5 h) Interruptores: uno por automatización y uno general (FR-034). *Listo:* "apagar todo" frena un envío de prueba.
- [ ] **T023** [P] (2 h) Alertas de fallas (FR-033). *Listo:* un error a propósito te llega al celular.
- [ ] **T024** [P] (3 h) Panel base, instalable en el celular (NFR-003). *Listo:* abre en menos de 3 segundos con 4G.
- [ ] **T025** [P] (1,5 h) Copia diaria y ensayo de restauración (FR-033, NFR-009). *Listo:* restauraste una.

## Fase 3 · US1: todos los pedidos en un solo lugar (16 h)

- [ ] **T026** (2 h) Estados del pedido y sus reglas (FR-001, FR-005). *Listo:* pruebas de cada cambio de estado.
- [ ] **T027** (3 h) Conectar Mercado Libre, con un solo proceso que renueve el token (FR-003). *Listo:* sigue conectado después de 24 horas.
- [ ] **T028** (3 h) Recibir pedidos de Mercado Libre, con revisión cada 15 minutos (FR-001, FR-003). *Listo:* los 3 primeros criterios de US1.
- [ ] **T029** [P] (2 h) Registrar un pedido a mano, con autorización de datos (FR-002, FR-037). *Listo:* en menos de un minuto, desde el celular.
- [ ] **T030** (3 h) Lista y detalle de pedidos, y borrado de datos de un cliente (FR-001, FR-037, NFR-006). *Listo:* se filtra por canal y estado.
- [ ] **T031** (3 h) Pasarle al proveedor el pedido y la etiqueta (FR-004, FR-005, NFR-008). *Listo:* le llega sin que copies nada, y uno sin confirmar no pasa.

✅ **Ya sirve:** ves todos tus pedidos en un lugar.

## Fase 4 · US2: catálogo, margen y stock (20 h)

- [ ] **T032** (3 h) Productos, variantes, proveedores y ofertas (FR-006). *Listo:* un producto con 2 proveedores.
- [ ] **T033** (3 h) Traer precio y stock: archivo, a mano y por conexión (FR-007). *Listo:* muestra de cuándo es el dato.
- [ ] **T034** (2,5 h) Calculadora de margen y puntaje (FR-008). *Listo:* da los mismos números de [economia-unitaria.md](economia-unitaria.md).
- [ ] **T035** (1,5 h) Bloqueos de publicación: margen, filtros, permiso y etiqueta (FR-009, FR-012). *Listo:* criterio 1 de US2.
- [ ] **T036** (4 h) Publicar y actualizar en Mercado Libre (FR-010). *Listo:* un cambio de precio se ve en minutos.
- [ ] **T037** (2 h) Stock de seguridad y pausa automática (FR-011). *Listo:* criterios 2, 3 y 4 de US2.
- [ ] **T038** [P] (4 h) Conectar la tienda con el hub: los pedidos entran solos, y precio y stock salen del hub (FR-013, FR-037, FR-060). *Listo:* un pedido de prueba entra al hub, y lo agotado no se puede pedir.

✅ **Ya sirve:** no vendes a pérdida ni lo que no tienes.

## Fase 5 · US3: confirmar la contraentrega (10,5 h)

- [ ] **T039** (4 h) Conectar WhatsApp: recibir y enviar (FR-014). *Listo:* ida y vuelta con tu celular. Depende de T017.
- [ ] **T040** (3 h) Pedir confirmación, insistir y cancelar (FR-014, FR-015). *Listo:* criterios 1, 2 y 3 de US3.
- [ ] **T041** (1,5 h) Corregir dirección o cancelar (FR-016). *Listo:* el cambio llega al pedido.
- [ ] **T042** [P] (2 h) Marcar pedidos sospechosos (FR-017). *Listo:* criterio 4 de US3.

✅ **Ya sirve:** dejas de despachar paquetes que se devuelven.

## Fase 6 · US4: envíos (9,5 h)

- [ ] **T043** (2 h) Estados únicos de envío (FR-018). *Listo:* cada estado de la transportadora tiene su traducción.
- [ ] **T044** (2,5 h) Actualizar estados por aviso o consulta (FR-019). *Listo:* máximo una hora de atraso.
- [ ] **T045** (1,5 h) Avisos al cliente (FR-020). *Listo:* un mensaje por cambio, ninguno repetido.
- [ ] **T046** (2 h) Novedades: mensaje y alerta (FR-021). *Listo:* criterio 2 de US4.
- [ ] **T047** [P] (1,5 h) Motivo y tasa de devolución (FR-022). *Listo:* se ve por producto, proveedor y ciudad.

## Fase 7 · US5: respuestas con IA (15,5 h)

- [ ] **T048** (4 h) Bandeja única (FR-023). *Listo:* muestra preguntas y chats juntos.
- [ ] **T049** (4 h) Propuestas de la IA, sin datos de contacto en Mercado Libre (FR-024, FR-027). *Listo:* criterios 1 y 2 de US5.
- [ ] **T050** (2 h) Qué pasa a una persona (FR-026). *Listo:* criterio 3 de US5.
- [ ] **T051** (2 h) Aprobar, editar o descartar con un toque (FR-025). *Listo:* nada sale sin aprobación.
- [ ] **T052** [P] (2 h) 50 preguntas reales para comparar modelos (FR-024). *Listo:* decides el modelo con datos (Q-20).
- [ ] **T053** (1,5 h) Contar aciertos y liberar tipos (FR-028). *Listo:* criterio 4 de US5.

## Fase 8 · US6: control del negocio (10,5 h)

- [ ] **T054** (3 h) Ganancia por pedido, producto, canal y proveedor (FR-029). *Listo:* coincide con tus cuentas en 10 pedidos.
- [ ] **T055** (1,5 h) Resumen diario (FR-030). *Listo:* llega a las 8 p. m.
- [ ] **T056** [P] (2 h) Alertas de reputación y de proveedor (FR-031, FR-032). *Listo:* criterio 3 de US6.
- [ ] **T057** (2 h) Tablero de inicio (FR-029). *Listo:* pendientes, ventas y ganancia de hoy en una pantalla.
- [ ] **T058** (2 h) Ensayo general: una semana con pedidos reales. *Listo:* se miden SC-001 a SC-010.

> ### 🎯 MVP listo

---

## Fase 9 · US7: pagos y cuadre (10,5 h)

- [ ] **T059** (4 h) Link de pago y verificación del pago (FR-038, FR-039). *Listo:* un aviso falso no pasa.
- [ ] **T060** (1 h) Cancelar pendientes a las 24 horas (FR-040). *Listo:* libera el stock.
- [ ] **T061** (4 h) Cuadre diario: Mercado Pago, Wompi y el Excel de la billetera (FR-041). *Listo:* encuentra una diferencia a propósito.
- [ ] **T062** (1,5 h) Reembolso con tu aprobación (FR-042). *Listo:* sin tu clic no ocurre.

## Fase 10 · US8: anuncios (14 h)

- [ ] **T063** (3 h) Registro de pruebas y recomendación (FR-043, FR-044). *Listo:* coincide con el CPA máximo.
- [ ] **T064** (3 h) Gasto de Meta y tope diario (FR-043, FR-047). *Listo:* avisa al 80 %.
- [ ] **T065** (3 h) Informar a Meta las ventas entregadas (FR-045). *Listo:* Meta las recibe; las devueltas no.
- [ ] **T066** [P] (2,5 h) Catálogo de Meta (FR-046). *Listo:* lo agotado se oculta.
- [ ] **T067** [P] (2,5 h) Permiso y horario de promociones (FR-048). *Listo:* un domingo no sale nada.

## Fase 11 · US9: devoluciones y reclamos (7 h)

- [ ] **T068** (3 h) Casos con motivo y evidencia (FR-049, FR-051). *Listo:* solo tú los cierras.
- [ ] **T069** (2,5 h) Plazos con días hábiles y festivos (FR-050). *Listo:* avisa 2 días antes.
- [ ] **T070** (1,5 h) Pantalla de casos (FR-049). *Listo:* ordenados por vencimiento.

## Fase 12 · US10: factura (7 h)

- [ ] **T071** (5 h) Emitir factura y nota crédito (FR-052). *Listo:* la DIAN las acepta en pruebas.
- [ ] **T072** (2 h) Revisar 10 facturas con el contador (FR-052). *Listo:* su visto bueno.

## Fase 13 · US11: Claude en tu tienda (9 h)

- [ ] **T073** (5 h) Servidor MCP con tres permisos (FR-053). *Listo:* Claude responde "¿qué pedidos tienen problemas?".
- [ ] **T074** (4 h) Prueba de que no puede cobrar, reembolsar, borrar ni publicar (FR-054). *Listo:* todos los intentos fallan.

## Fase 14 · US12: inventario propio (13 h)

- [ ] **T075** (5 h) Entradas, salidas y mínimo (FR-055). *Listo:* baja solo al vender.
- [ ] **T076** (6 h) Cotizar y generar guía (FR-056). *Listo:* una guía real.
- [ ] **T077** (2 h) Comparar bodega de Mercado Libre, bodega externa o tu casa (FR-055). *Listo:* decisión escrita.

---

## Orden

```mermaid
flowchart LR
  T0[0B · La tienda] --> F0
  F0[0 · Vender a mano] --> F1[1 · Preparar] --> F2[2 · Cimientos] --> U1[US1 Pedidos]
  U1 --> U2[US2 Catálogo]
  U1 --> U3[US3 Contraentrega]
  U3 --> U4[US4 Envíos]
  U2 --> U5[US5 IA]
  U3 --> U5
  U4 --> U6[US6 Control]
  U5 --> U6
  U6 --> E2[Segunda etapa] --> E3[Tercera etapa]
```

**Si en Q-06 escoges empezar por anuncios y contraentrega**, la fase 5 va antes que la 4. Lo demás no cambia.
