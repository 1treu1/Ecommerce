# 04 · Pagos en Colombia

> Última verificación: 2026-12-09 · Confianza general: **media** (tarifas de comparadores, no de las páginas oficiales de las pasarelas) · SDD fase 1
> Lo que no se pudo confirmar lleva ⚠️.

## TL;DR

- **En la tienda propia usa Wompi** (2,65 % + $700 + IVA; el dinero llega al siguiente día hábil) ⚠️ [1]. Para links de pago por WhatsApp, también.
- **Mercado Pago ya viene con Mercado Libre.** En la tienda propia cuesta más: 3,29 % + $800 + IVA si quieres el dinero de inmediato, o 2,79 % + $800 + IVA si esperas 14 días ⚠️ [2].
- **PSE es el medio más usado en línea**: 57 % del valor pagado en 2025 [3]. Pero **la contraentrega no aparece en esas cifras**, porque la recauda la transportadora y no pasa por pasarela [4].
- **Bre-B creció muchísimo**: de 65 a 230 millones de transacciones al mes en un año [5]. Los comercios ya cobran con QR. Pregunta a tu pasarela si lo ofrece, porque los recaudos para empresas llegan en 2027 [6].
- **No construyas formularios de tarjeta.** Usa el checkout de la pasarela: así no manejas datos de tarjetas y el riesgo es mínimo.
- **No despaches un pago PSE hasta que esté aprobado.** PSE puede quedar pendiente varios minutos.

## 1. Cuánto cobra cada pasarela

Por una venta de **$89.900**:

| Pasarela | Tarifa publicada ⚠️ | Te cuesta | Recibes | ¿Cuándo te llega? |
|---|---|---|---|---|
| **Wompi** (plan Avanzado) | 2,65 % + $700 + IVA | $3.668 | $86.232 | Día hábil siguiente [1] |
| **Mercado Pago** (14 días) | 2,79 % + $800 + IVA | $3.937 | $85.963 | 14 días [2] |
| **Mercado Pago** (inmediato) | 3,29 % + $800 + IVA | $4.472 | $85.428 | Inmediato [2] |
| **Contraentrega** | Comisión de recaudo de la transportadora o plataforma | Varía ⚠️ | Varía | Cuando liquida la plataforma |

Por debajo de $30.000 de venta, el cargo fijo pesa mucho: Wompi cobra unos **$1.621 por una venta de $25.000 (6,5 %)**. Otra razón para no vender productos muy baratos.

> ePayco, PayU, Bold y Openpay también operan. Antes de decidir, pide la tarifa vigente por escrito. Con más de 2.000 ventas al mes se negocia ⚠️ [1].

## 2. Medios de pago que debes ofrecer

| Medio | ¿Dónde? | Prioridad |
|---|---|---|
| **Contraentrega** (efectivo al recibir) | Meta y WhatsApp | **1** |
| **PSE** | Tienda propia y links | **1** |
| **Tarjeta** (crédito y débito) | Tienda propia, links, Mercado Libre | **1** |
| **Nequi y Daviplata** | Links y tienda | **2** |
| **Bre-B (QR o llave)** | WhatsApp y tienda | **2**, cuando la pasarela lo ofrezca |
| **Cuotas (Addi, Sistecrédito)** | Tienda, para productos de más de $150.000 | **3** |

## 3. Cómo se conecta (para el desarrollador)

1. El cliente paga en la página de la pasarela (**checkout alojado**) o en un link de pago.
2. La pasarela avisa a tu servidor con un **webhook**. Verifica la **firma** antes de creerle, y procesa cada aviso **una sola vez** (guarda el ID de la transacción).
3. Consulta la transacción en la API antes de despachar: el webhook dice que algo cambió, la API dice cómo quedó.
4. Estados: `pendiente` → `aprobado` | `rechazado` | `anulado`. **Solo `aprobado` libera el despacho.**
5. Cada noche, una **conciliación**: compara los pedidos con los reportes de la pasarela y avisa de las diferencias.

Con **PSE**, el banco confirma después. El pedido queda `pendiente` hasta 24 h; si no se aprueba, se cancela y se libera el stock.

## 4. Devoluciones de dinero: qué exige la ley

| Derecho | Cuándo | Plazo |
|---|---|---|
| **Retracto** (art. 47, Ley 1480) | El cliente se arrepiente de una compra en línea | 5 días hábiles desde que recibe. Devuelves el dinero en máximo **15 días calendario** (eran 30; lo cambió la Ley 2439 de 2024) ⚠️ [10]. El envío de vuelta lo paga el cliente [7] |
| **Reversión del pago** (art. 51, Ley 1480) | Fraude, no llegó, llegó otro producto o llegó dañado, pagado con medio electrónico | El cliente avisa dentro de 5 días hábiles. El banco reversa en 15 días hábiles [8] |

Hay que **informarlos antes de la compra** [9]. Para la contraentrega, devuelves por transferencia o Nequi.

## Qué automatizar y qué no (en pagos)

| Proceso | Nivel MVP | Por qué |
|---|---|---|
| Crear link de pago y enviarlo por WhatsApp | **Automático** | Cierra ventas en segundos |
| Pago aprobado → pedido confirmado | **Automático** | Con firma verificada |
| Cancelar pago pendiente de más de 24 h | **Automático** | Libera el stock |
| Conciliación diaria | **Automático** (avisa diferencias) | Saber cuánto tienes de verdad |
| Reembolso | **Semiautomático** | El sistema lo prepara, tú apruebas: es dinero |
| Contracargos y reversiones | **Semiautomático** | Hay plazos legales; el sistema te avisa y junta pruebas (guía, chat, foto) |

## Implicaciones para el sistema

- **R-PAG-01** El sistema DEBE verificar la firma de cada aviso de pago y procesarlo una sola vez.
- **R-PAG-02** El sistema DEBE despachar solo pedidos con pago aprobado, o contraentrega confirmada.
- **R-PAG-03** El sistema DEBE cancelar pagos pendientes a las 24 h y liberar el stock.
- **R-PAG-04** El sistema DEBE conciliar cada día pedidos, pagos y liquidaciones, y avisar de las diferencias.
- **R-PAG-05** El sistema DEBE exigir aprobación humana para reembolsar.
- **R-PAG-06** El sistema DEBE contar los plazos de retracto y reversión y avisar antes de que venzan.

## Preguntas para ti

| # | Pregunta | Por qué importa | Recomendación si no respondes |
|---|---|---|---|
| PA-1 | ¿Tienes cuenta bancaria a tu nombre y RUT? | La pasarela la pide | Abrirla antes de empezar |
| PA-2 | ¿Puedes esperar 14 días por tu dinero? | Mercado Pago cuesta menos si esperas | Sí |
| PA-3 | ¿Ofreces cuotas (Addi)? | Vende más en productos caros | No al inicio |

## Riesgos

| Riesgo | Mitigación |
|---|---|
| Fraude con tarjeta | Antifraude de la pasarela. Revisar a mano los pedidos raros |
| Webhook perdido | Conciliación diaria |
| Pago PSE que nunca se aprueba | Cancelación automática a 24 h |
| La pasarela cambia tarifas | El hub calcula el costo con la tarifa vigente, guardada en configuración |

## Fuentes

1. Dardo Studio, *Pasarelas de pago Colombia* (2026): https://dardo.studio/es/blog/pasarelas-de-pago-colombia/ · Orbit Lab: https://orbitlabco.com/recursos/pasarelas-de-pago-colombia/
2. Mentora Colombia, *Comisiones 2026: Wompi, Bold, Mercado Pago*: https://mentoracolombia.com/pasarelas-de-pago-colombia-2026-comisiones-wompi-bold-mercadopago/
3. Zero Azul, *Comercio electrónico en Colombia 2026* (cita a la CCCE): https://zeroazul.com/estudios/ecommerce-colombia-2026
4. Parner, *Contraentrega en Colombia*: https://www.parner.com.co/blog/contraentrega-colombia/
5. PymeNoticias, *Bre-B cumple un año*: https://www.pymenoticias.com/post/bre-b-primer-ano-pagos-inmediatos-comercios
6. Portafolio, *Bre-B permitirá pagar sueldos y proveedores desde 2027*: https://www.portafolio.co/tecnologia/bre-b-permitira-pagar-sueldos-y-proveedores-desde-2027-tras-nueva-regulacion-del-banco-de-la-republica-502785
7. Ley 1480 de 2011 (Función Pública): https://www.funcionpublica.gov.co/eva/gestornormativo/norma_pdf.php?i=44306
8. SIC, concepto sobre el artículo 51: https://www.sic.gov.co/sites/default/files/concepto-boletin-juridico/20257928.pdf
9. Decreto 1499 de 2014 (Función Pública): https://www.funcionpublica.gov.co/eva/gestornormativo/norma.php?i=58936
10. Holland & Knight, *Ley 2439 de 2024*: https://www.hklaw.com/es/insights/publications/2025/01/ley-2439-de-2024-modificaciones-al-estatuto-del-consumidor-en-colombia
