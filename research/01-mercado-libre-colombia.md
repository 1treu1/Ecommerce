# 01 · Vender en Mercado Libre Colombia

> Última verificación: 2026-12-09 · Confianza general: **media** · SDD fase 1 (investigación)
> La ayuda de Mercado Libre bloquea la lectura automática, así que las cifras vienen de resultados de búsqueda que la citan. **Antes de fijar precios, confírmalas en el simulador de costos de tu cuenta.** Lo que no se pudo confirmar lleva ⚠️.

## TL;DR

- **Cuesta entre 9 % y 20 % de cada venta**: 9–16 % en publicación Clásica y 13–20 % en Premium (con cuotas sin interés), según la categoría. En productos baratos se suma un **cargo fijo por unidad**: $2.500 hasta $30.000 y $4.000 entre $30.000 y $60.000 [1].
- **No vendas productos de menos de $60.000 en Mercado Libre.** Por debajo pagas cargo fijo, y desde más o menos ese precio el envío gratis es obligatorio y lo pagas tú (Mercado Libre cubre una parte según tu reputación) [2][3].
- **La reputación manda**: reclamos, cancelaciones y despachos con demora. Cancelar por falta de stock te cuesta reputación. Por eso, sin inventario propio, el riesgo número uno es **publicar stock que el proveedor no tiene**.
- **No encontré una regla oficial sobre dropshipping en Colombia.** Funciona si el proveedor está en Colombia, despacha a tiempo y le pone **tu etiqueta de Mercado Libre** al paquete. El dropshipping internacional no sirve aquí.
- **La API es la mejor de los tres canales.** Puedes automatizar publicaciones, precios, stock, pedidos, etiquetas y preguntas. Dos detalles técnicos importan: el webhook debe responder en menos de 500 ms o te desactivan las notificaciones, y el refresh token es de **un solo uso** [4][5].
- **No construyas un bot de posventa para Mercado Libre.** Desde febrero de 2026, Mercado Libre está pasando los mensajes posventa a sus propios agentes de IA, empezando por Full [6]. Automatiza la preventa (preguntas), que es donde se gana la venta.

## 1. Cómo empezar

1. Cuenta de Mercado Libre con tu cédula (persona natural) o NIT (empresa), con identidad validada. Mercado Pago queda vinculado.
2. RUT al día con la actividad CIIU 4791 (comercio al por menor por internet). Ver [06-legal-tributario-colombia.md](06-legal-tributario-colombia.md).
3. Datos de facturación y dirección de despacho (¿la tuya o la del proveedor? Es una decisión clave; ver sección 5).
4. Una aplicación en [developers.mercadolibre.com.co](https://developers.mercadolibre.com.co) para usar la API.

## 2. Cuánto cuesta vender

| Concepto | Valor | Fuente |
|---|---|---|
| Comisión publicación **Clásica** | 9–16 % según categoría | [1] |
| Comisión publicación **Premium** (cuotas sin interés) | 13–20 % según categoría | [1] |
| Cargo fijo, producto hasta $30.000 | $2.500 por unidad | [1] |
| Cargo fijo, producto de $30.000 a $60.000 | $4.000 por unidad | [1] |
| Cargo fijo, producto desde $60.000 | $0 | [1] |
| Envío gratis obligatorio en productos nuevos | Desde ~$60.000; algunas páginas oficiales antiguas dicen $70.000 o $90.000 ⚠️ | [2][3] |
| Cuándo recibes tu plata | Unos 2 días después de la entrega, si usas Mercado Envíos ⚠️ | [15] |
| Retención en la fuente en pagos con tarjeta | 1,5 % del precio sin IVA (es **anticipo de renta**, no un costo) ⚠️ | [7] |

> ⚠️ Confirma si la comisión ya incluye el IVA del 19 % sobre el servicio. En agosto Mercado Libre actualizó las comisiones de algunas categorías, pero la página oficial del anuncio no muestra el año [8].

**Ejemplo** (Clásica 14 % y Premium 18 %, dentro del rango oficial; envío a tu cargo estimado):

| Precio | Publicación | Comisión | Cargo fijo | Envío (supuesto) | **Te queda antes del costo del producto** |
|---|---|---|---|---|---|
| $25.000 | Clásica | $3.500 | $2.500 | Lo paga el comprador | **$19.000** (pierdes el 24 % en cargos) |
| $80.000 | Clásica | $11.200 | $0 | $9.000 | **$59.800** |
| $80.000 | Premium | $14.400 | $0 | $9.000 | **$56.600** |
| $180.000 | Clásica | $25.200 | $0 | $12.000 | **$142.800** |
| $180.000 | Premium | $32.400 | $0 | $12.000 | **$135.600** |

Regla práctica: en Mercado Libre, el costo del producto no debería pasar del **45–50 % del precio**. El detalle por canal está en [economia-unitaria.md](../specs/001-hub-omnicanal/economia-unitaria.md).

## 3. Envíos

| Modalidad | Cómo funciona | ¿Sirve sin inventario? |
|---|---|---|
| **Colecta** | Mercado Libre recoge en tu dirección registrada. Para mostrar "Llega mañana" hay que entregar a tiempo al menos el 97 % de las ventas [9] | Sí, si la dirección registrada es la del proveedor ⚠️ |
| **Puntos de despacho** | Llevas el paquete a una agencia | Sí, pero lo lleva el proveedor |
| **Flex** | Tú entregas en 24 h dentro de la zona. Pide reputación verde o amarilla [10] | Difícil: necesitas mensajero propio |
| **Full** | Envías inventario a la bodega de Mercado Libre. El almacenamiento diario es gratis, pero hay otros cobros [11] | **No**: exige inventario propio. Es la opción para más adelante, con productos probados |

## 4. Reputación

Umbrales para Colombia según la documentación de desarrolladores [12] (es antigua ⚠️; confirma en tu panel):

| Métrica | Verde | MercadoLíder |
|---|---|---|
| Reclamos | hasta 3,5 % | hasta 2,5 % |
| Cancelaciones del vendedor | hasta 2,5 % | hasta 1,5 % |
| Despachos con demora | hasta 12 % | hasta 10 % |

Se mide en 60 días, o en 365 si tienes pocas ventas. Las cancelaciones que pide el comprador no cuentan. Con mala reputación pierdes exposición, acceso a Full y Flex, y tu cuenta puede ser suspendida.

**Cómo afecta vender sin inventario:** stock desincronizado → cancelas; proveedor lento → demoras; mala calidad → reclamos. Por eso en Mercado Libre solo van productos de proveedores con **stock confirmado y un margen de seguridad** (por ejemplo, publicar el stock del proveedor menos 2, y pausar si baja de 3).

## 5. Vender sin inventario: qué permite y qué no

- **Dirección de despacho:** el paquete sale con la etiqueta de Mercado Libre desde tu dirección registrada. Opciones: registrar la bodega del proveedor, o consolidar en la tuya.
- **Tiempo de disponibilidad (`MANUFACTURING_TIME`):** permite declarar que el producto se despacha en varios días (bajo pedido o fabricación). Está disponible en Colombia según la categoría, pero **los productos con stock inmediato se muestran primero** [13].
- **Mensajería:** está prohibido compartir o pedir teléfonos, correos o redes sociales. Los enlaces acortados se moderan [14].
- **Réplicas y marcas ajenas:** Mercado Libre las retira por propiedad intelectual. No vendas productos de marca que no te haya comprado un distribuidor autorizado.

## 6. La API para tu hub

| Tema | Detalle | Implicación para el hub |
|---|---|---|
| Autenticación | OAuth 2.0. El access token dura **6 horas**. El refresh token es **de un solo uso** y cambia en cada renovación. Si el vendedor revoca el acceso, ambos dejan de funcionar [5] | Renovar a las 5 h con un candado único. Si dos procesos renuevan a la vez, uno se queda con un token inválido |
| Webhooks | Topics como `orders_v2`, `questions`, `messages` y `claims`. La notificación trae solo la ruta del recurso; hay que consultarlo. Responder 200 en **menos de 500 ms**, o desactivan el topic. Mercado Libre reintenta durante **1 hora** [4] | Recibir → guardar → responder 200 → procesar en una cola. Además, un trabajo de conciliación cada 15 minutos para lo que se pierda |
| Costos por publicación | Existe un endpoint de costos de venta por categoría y tipo de publicación [1] ⚠️ | El hub calcula el **margen real antes de publicar**, sin tabla fija |
| Costos por envío | `/shipments/{id}/costs` indica quién pagó el envío [2] | Conciliación por venta |
| Tiempo de fabricación | `sale_terms` con `MANUFACTURING_TIME` [13] | Publicar productos bajo pedido |
| Mensajes posventa | Hay que elegir un **motivo** para escribirle al comprador. Mercado Libre está pasando la posventa a sus agentes de IA [6] | No construir bot de posventa |

Con un usuario de prueba puedes probar todo sin afectar tu reputación. Los nombres exactos de endpoints se confirman en la documentación antes de programar.

## Qué automatizar y qué no (en Mercado Libre)

| Proceso | Nivel MVP | Por qué | Herramienta |
|---|---|---|---|
| Publicar y actualizar ficha, precio y stock | **Automático** | Repetitivo y con reglas claras. El margen se valida antes de publicar | API de publicaciones |
| Pausar publicaciones sin stock del proveedor | **Automático** | Es lo que más protege la reputación | API + sincronización con el proveedor |
| Recibir pedidos y enviarlos al proveedor | **Automático** | Nadie debe copiar pedidos a mano | Webhooks `orders_v2` |
| Etiqueta de envío al proveedor | **Automático** | PDF o ZPL por pedido | API de envíos |
| Responder preguntas de compradores | **Semiautomático** | La IA redacta con la ficha del producto y tú apruebas. Con buenos resultados, se automatizan las frecuentes | API de preguntas + LLM |
| Mensajes posventa | **Manual** (o el agente de Mercado Libre) | Mercado Libre lo está absorbiendo | Panel de Mercado Libre |
| Reclamos | **Manual** | Afectan la reputación y el dinero | Panel + alerta del hub |
| Precios según competencia | **Semiautomático** | La IA sugiere, tú decides, siempre con precio mínimo | API + reglas |
| Vigilar reputación | **Automático (alertas)** | Avisa antes de llegar al límite | API de reputación |

## Implicaciones para el sistema

- **R-ML-01** El sistema DEBE calcular el margen por publicación (comisión, cargo fijo, envío, costo del producto) antes de publicar, y bloquear la publicación si no llega al mínimo.
- **R-ML-02** El sistema DEBE sincronizar el stock del proveedor con un margen de seguridad y pausar las publicaciones que lo agoten.
- **R-ML-03** El sistema DEBE responder los webhooks en menos de 500 ms, procesarlos una sola vez aunque lleguen repetidos, y recuperar por consulta periódica los que se pierdan.
- **R-ML-04** El sistema DEBE renovar los tokens con un candado único, porque el refresh token es de un solo uso.
- **R-ML-05** El sistema DEBE proponer respuestas a preguntas con IA y enviarlas solo tras aprobación humana.
- **R-ML-06** El sistema DEBE alertar cuando reclamos, cancelaciones o demoras lleguen a la mitad del límite verde.
- **R-ML-07** El sistema NO DEBE incluir datos de contacto ni enlaces en mensajes de Mercado Libre.
- **R-ML-08** El sistema DEBE entregar la etiqueta de envío al proveedor automáticamente.

## Preguntas para ti

| # | Pregunta | Por qué importa | Recomendación si no respondes |
|---|---|---|---|
| ML-1 | ¿Vendes como persona natural o como empresa? | Define RUT, facturación y retenciones | Persona natural al inicio |
| ML-2 | ¿Los pedidos salen de tu casa o de la bodega del proveedor? | Define la dirección registrada, la colecta y los tiempos | Bodega del proveedor, si acepta pegar tu etiqueta |
| ML-3 | ¿Clásica o Premium? | Premium vende más por las cuotas, pero cuesta 4 puntos más | Clásica al inicio; Premium para productos de más de $150.000 |
| ML-4 | ¿Cuál es tu margen mínimo por venta? | El hub bloquea publicaciones por debajo | 20 % del precio después de todos los costos |

## Riesgos

| Riesgo | Mitigación |
|---|---|
| Proveedor sin stock → cancelas → baja la reputación | Margen de seguridad, pausa automática, un segundo proveedor por producto |
| Suspensión de la cuenta | Respetar las reglas de mensajería y propiedad intelectual. No depender de un solo canal |
| Cambio de comisiones | Margen calculado con la API, no con tabla fija |
| Pérdida de notificaciones | Conciliación cada 15 minutos |

## Fuentes

1. Mercado Libre Colombia, *Costos de vender un producto* (leída vía buscador): https://www.mercadolibre.com.co/ayuda/Costos-de-vender-productos_1628
2. Centro de vendedores, *Cómo funciona Mercado Envíos*: https://vendedores.mercadolibre.com.co/nota/como-funciona-mercado-envios/ · Desarrolladores, *Mercado Envíos: costos*: https://developers.mercadolibre.com.co/es_ar/mercado-envios-costos-y-cotizaciones
3. Centro de vendedores, *Tarifas de Envíos Flex*: https://vendedores.mercadolibre.com.co/nota/envios-flex-tarifas
4. Desarrolladores, *Recibir notificaciones*: https://developers.mercadolibre.com.ar/en_us/products-receive-notifications
5. Desarrolladores, *Autenticación y autorización*: https://developers.mercadolibre.com.co/en_us/authentication-and-authorization
6. Desarrolladores, *Motivos para comunicarse*: https://developers.mercadolibre.com.ar/motivos-para-comunicarse
7. Centro de vendedores, *Retención en la fuente* (sin fecha): https://vendedores.mercadolibre.com.co/nota/que-es-y-como-se-aplica-la-retencion-en-la-fuente
8. Mercado Libre Colombia, *Desde el 21 de agosto, actualizaremos el cargo por venta* (sin año): https://www.mercadolibre.com.co/ayuda/42217
9. Centro de vendedores, *Envíos con colecta*: https://vendedores.mercadolibre.com.co/nota/como-enviar-tus-ventas-usando-envios-colecta
10. Centro de vendedores, *Requisitos de Envíos Flex*: https://vendedores.mercadolibre.com.co/aprender/nota/envios-flex-requisitos
11. Mercado Envíos, *Vender con Full*: https://envios.mercadolibre.com.co/vender-con-full
12. Desarrolladores, *Reputación de vendedores*: https://developers.mercadolibre.com.co/es_ar/reputacion-de-vendedores
13. Desarrolladores, *Sincronizar y modificar publicaciones* (`MANUFACTURING_TIME`): https://developers.mercadolibre.com.ar/es_ar/metricas/producto-sincroniza-modifica-publicaciones
14. Desarrolladores, *Mensajes bloqueados*: https://developers.mercadolibre.com.ar/mensajes-bloqueados
15. Centro de vendedores, *Cómo recibo el dinero de mis ventas* (leída vía buscador, sin fecha): https://test-vendedores.mercadolibre.com.co/nota/como-recibo-el-dinero-de-mis-ventas-en-mercado-libre/
