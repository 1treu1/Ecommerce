# Análisis: ¿está todo listo y cuadra?

> SDD fase 8 · 2026-12-09 · Revisión cruzada de todos los documentos

## TL;DR

| ¿Se puede… | Respuesta |
|---|---|
| …empezar a vender (fase 0)? | ✅ **Ya** |
| …vender por la tienda? | ⏳ Ya está [en internet](https://ecommer.1treu1.com), en modo de prueba. Le faltan tus datos, productos y fotos (T084) |
| …empezar a programar el hub? | ⏳ Después de la primera venta, y con Q-01 a Q-07 respondidas |
| …confiar en los números? | ⚠️ Las fórmulas sí. Los valores son supuestos hasta tus primeras 20 ventas |

**El punto más débil del plan:** vender en Mercado Libre sin inventario depende de encontrar **un proveedor que pegue tu etiqueta**. Si no aparece, el plan B es comprar 5 a 10 unidades y despachar desde tu casa.

## 1. Lo que pedía el prompt

| Criterio de aceptación | Resultado |
|---|---|
| Cada pregunta tiene respuesta, enlazada desde el [README](../../README.md) | ✅ |
| Cuestionario por prioridad, con recomendación | ✅ 28 preguntas, 7 urgentes |
| La matriz cubre todo el ciclo | ✅ 50 procesos |
| Un ejemplo numérico por canal | ✅ 9 casos |
| Cada cifra con fuente, o con ⚠️ | ✅ Los supuestos del ejemplo están en una sola tabla |
| Cada requisito aparece en las tareas | ✅ 62 de 62 |
| Construir o comprar, con costo mensual | ✅ |

## 2. Cobertura

| Qué | Resultado |
|---|---|
| Requisitos funcionales con tarea | 62 de 62 |
| Requisitos de calidad con tarea | 11 de 11 |
| Requisitos de la tienda ya construidos | 7 de 7 (FR-013 y FR-057 a FR-062) |
| Requisitos de la investigación recogidos en la spec o en las tareas | 45 de 45 |
| Preguntas de la investigación recogidas en el cuestionario | 30 de 30 |
| Horas de las tareas contra las del resumen | Coinciden |

<details>
<summary>De dónde viene cada requisito</summary>

| Investigación | Requisito |
|---|---|
| R-ML-01 · 02 · 03 · 04 | FR-008 y FR-009 · FR-011 · FR-003 y NFR-001 · T027 |
| R-ML-05 · 06 · 07 · 08 | FR-024 y FR-025 · FR-031 · FR-027 · FR-004 |
| R-META-01 · 02 · 03 | FR-046 · FR-014 · FR-045 |
| R-META-04 · 05 · 06 | FR-024 y FR-026 · FR-037 y FR-048 · FR-047 |
| R-SI-01 · 02 · 03 · 04 · 05 | FR-006 · FR-007 · FR-012 · FR-022 y FR-029 · FR-032 |
| R-PAG-01 · 02 · 03 · 04 · 05 · 06 | FR-039 · FR-005 · FR-040 · FR-041 · FR-042 · FR-050 |
| R-LOG-01 · 02 · 03 · 04 | FR-018 · FR-019 · FR-021 · FR-022 |
| R-LEG-01 · 02 · 03 · 04 · 05 · 06 | FR-037 · FR-048 · FR-013 · FR-052 · FR-009 · FR-050 |
| R-PROD-01 · 02 · 03 · 04 | FR-008 · FR-009 · FR-043 · FR-044 |
| R-TEC-01 · 02 · 03 · 04 · 05 · 06 | FR-003 · NFR-008 · FR-053 · NFR-003 · FR-034 · NFR-004 |

</details>

## 3. Contradicciones que se corrigieron

| Qué chocaba | Cómo quedó |
|---|---|
| Dos ejemplos de contraentrega con números distintos, y uno despachaba pedidos sin confirmar | Un solo ejemplo, en [economia-unitaria.md](economia-unitaria.md) |
| $900.000 o $1.500.000 para pruebas | $900.000 son los anuncios; $1.500.000 es lo máximo que pierdes en total |
| "El hub en 6 semanas" | 113 horas: 11 semanas a 10 horas |
| "Vende a 3 veces el costo" parecía garantía | Es el mínimo. Con anuncios decide el CPA máximo |
| No se sabía si Dropi tenía API | Sí, con límites |
| El plan decía Railway y PostgreSQL; la arquitectura que escogiste usa Cloudflare | Todo en Cloudflare: cuesta menos |
| "Nada de código antes de vender", pero sin tienda no vendes por redes | La tienda va primero; el hub espera la venta |
| 30 días para devolver la plata del retracto | **15 días calendario**: lo cambió la Ley 2439 de 2024 |

## 4. Lo que falta verificar

| Qué | Si resulta distinto… | Cuándo lo sabes |
|---|---|---|
| **Que un proveedor pegue tu etiqueta de Mercado Libre** | Despachas tú | T006 |
| **Que confirme el 80 % y se entregue el 75 %** | Los anuncios pueden dar pérdida | T012 |
| Comisión y envío reales de Mercado Libre | Cambia el margen | T008, en el simulador de tu cuenta |
| Qué cobra la plataforma por devolución | Cambia el CPA máximo | T007 |
| Quién factura en dropshipping | Cambian precio e impuestos | T002, con el contador |
| Que Dropi te dé el token | Las órdenes se cargan con archivo | T016 |
| Reglas de Mercado Libre sobre dropshipping (no encontré una oficial) | Puede limitar el modelo | Antes de T008, en su ayuda |
| Reforma tributaria y UVT de 2027 | Cambian topes e impuestos | Enero |
| Que las políticas de la tienda cumplan la ley (son un borrador) | Se corrigen | T004, ojalá con un abogado |
| Que los clientes le den "enviar" al pedido en WhatsApp | Se adelanta la conexión con el hub (T038) | Primeras dos semanas de anuncios |

## 5. Riesgos que ningún sistema resuelve

1. **Que el producto no guste.** Por eso se prueban cinco, con tope.
2. **Depender de un solo canal.** Si Mercado Libre o Meta te suspenden, te quedas sin ventas. Ten dos desde el tercer mes.
3. **Programar en vez de vender.** Es la tentación natural de un desarrollador. La puerta de salida de la fase 0 existe para eso.
