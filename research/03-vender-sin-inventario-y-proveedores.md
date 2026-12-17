# 03 · Vender sin inventario y conseguir proveedores en Colombia

> Última verificación: 2026-12-09 · Confianza general: **media-baja** (la mayoría de fuentes de dropshipping son blogs de las mismas plataformas o de afiliados) · SDD fase 1
> Lo que no se pudo confirmar lleva ⚠️.

## TL;DR

- **Sí se puede vender sin inventario en Colombia. El modelo que funciona es el dropshipping nacional con contraentrega**: vendes, el proveedor despacha desde Colombia y el cliente paga al recibir.
- **Recomendación de arranque:** una plataforma de dropshipping nacional (Dropi es la más conocida) para vender por Meta y WhatsApp, más **uno o dos proveedores con stock confirmado** para Mercado Libre. Mercado Libre no perdona quedarse sin stock.
- **Tu mayor costo oculto son las devoluciones:** con contraentrega, entre **15 % y 30 %** de los pedidos se devuelven si confirmas antes de despachar, y entre **30 % y 50 %** si no confirmas ⚠️ [1][2]. Confirmar cada pedido por WhatsApp es lo primero que hay que automatizar.
- **Olvida AliExpress y el dropshipping internacional.** Tarda de 20 a 45 días, Mercado Libre no lo tolera, y en 2026 la compra por courier paga IVA desde **US$50** (antes US$200) [3][4]. Además, la reforma tributaria que está en el Congreso quitaría esa exención [5].
- **El programa de afiliados de Mercado Libre** paga hasta **10 %** por venta sin tener producto, ni atender clientes, ni facturar al comprador [6]. Es la forma más barata de probar qué vende antes de montar la tienda.

## 1. Los modelos para vender sin inventario

| Modelo | ¿Mercado Libre? | ¿Meta/WhatsApp? | Riesgo principal | Complejidad |
|---|---|---|---|---|
| **Dropshipping nacional (plataforma)** | Difícil: la plataforma no suele poner tu etiqueta de Mercado Libre ⚠️ | **Muy bueno** | Devoluciones y productos saturados | Baja |
| **Dropshipping con proveedor local propio** | **Bueno** si el proveedor despacha con tu etiqueta | Bueno | Stock y cumplimiento del proveedor | Media |
| **Bajo pedido / fabricación** | Posible, con tiempo de disponibilidad declarado | Bueno con anticipo | Demora, cliente impaciente | Media |
| **Impresión bajo demanda** (camisetas, mugs) | Posible | Bueno para nichos | Margen bajo, calidad | Media |
| **Consignación con fabricante** | **Bueno** (stock real en tu casa sin pagarlo) | Bueno | Acuerdo claro de quién responde | Media |
| **Afiliados de Mercado Libre** | Es Mercado Libre | Muy bueno (contenido) | Comisión limitada, disponible solo en algunos municipios | **Muy baja** |
| **Dropshipping internacional** | **No** | Malo en 2026 | 20–45 días, IVA, aduana | Alta |

## 2. Plataformas de dropshipping nacional

| Plataforma | Qué se sabe | Qué falta confirmar |
|---|---|---|
| **Dropi** | Registro gratis, sin mensualidad. Pagas producto, flete y devoluciones por pedido. Liquidación a la billetera unos 2 a 7 días hábiles después de la entrega. Integración nativa con Shopify. Opera en 12 países [7][8]. **Tiene API para conectar tu propio sistema**: crear y consultar órdenes, productos y fletes. No muestra la billetera [11] | La comisión: las fuentes dicen 2 %, 3 %, 5 % o nada. Cuándo se retira la billetera. Si se puede usar con Mercado Libre |
| **Mastershop** | Plataforma con inventario y logística [9] | Tarifas, cobertura, API |
| **Hoko** | Bodega propia, contraentrega y app para Shopify que genera guías [9] | Tarifas |
| **Effi** | Más de 200 proveedores y bodegas en Bogotá, Medellín y Cali [9] | Tarifas, calidad |
| **Venndelo** | Enfoque en contraentrega [9] | Todo |

**Cómo elegir:** regístrate en 2 plataformas, haz **2 pedidos de prueba a tu propia dirección** en cada una (uno a Bogotá y otro a otra ciudad) y mide tiempo de entrega, estado del producto y qué recibe el cliente (¿con qué marca llega la caja?).

## 3. Contraentrega: cómo funciona y cuánto cuesta

```mermaid
flowchart LR
  A[Cliente pide] --> B{¿Confirmó por WhatsApp?}
  B -- No --> C[No se despacha]
  B -- Sí --> D[Proveedor despacha]
  D --> E{¿Cliente recibe y paga?}
  E -- Sí --> F[Transportadora recauda] --> G[Plataforma te liquida la ganancia]
  E -- No --> H[Devolución: pagas el flete de ida y a veces el de vuelta]
```

**Tasa de entrega** (fuentes con interés comercial ⚠️): 50–60 % sin confirmar, 70–78 % confirmando [2]. Salud, ropa sin talla estándar y accesorios tecnológicos se devuelven más [1].

**Ejemplo con contraentrega** (producto de $89.900 que cuesta $28.000, flete de $14.000 más $7.000 si se devuelve, anuncios a $15.000 + IVA por pedido; los supuestos están en [economia-unitaria.md](../specs/001-hub-omnicanal/economia-unitaria.md)):

| De 100 pedidos | Sin confirmar (se entrega el 55 %) | Confirmando (confirma el 80 % y se entrega el 75 %) |
|---|---|---|
| Despachados | 100 | 80 |
| Entregados | 55 | 60 |
| Ventas | $4.944.500 | $5.394.000 |
| − Producto (entregados) | −$1.540.000 | −$1.680.000 |
| − Fletes de ida y de devolución | −$1.715.000 | −$1.260.000 |
| − Anuncios (100 pedidos, con IVA) | −$1.785.000 | −$1.785.000 |
| − Comisión, impuestos y mensajes | −$247.225 | −$299.700 |
| **Resultado** | **−$342.725** | **+$369.300** |

Con los mismos anuncios, **confirmar cada pedido cambia de perder a ganar**. El flete de devolución cambia según la plataforma ⚠️.

## 4. Proveedores con stock para Mercado Libre

Busca a alguien que: tenga el producto en Colombia, despache **el mismo día o al siguiente**, acepte **pegar tu etiqueta de Mercado Libre**, te diga cuánto stock tiene (archivo, hoja de cálculo o API) y te **facture**.

| Dónde buscar | Ventaja | Desventaja |
|---|---|---|
| Mayoristas de San Victorino (Bogotá) y El Hueco (Medellín) | Precios bajos, mucha variedad | Poca tecnología: el stock suele ir por WhatsApp |
| Fabricantes de confección (Medellín, Bogotá, Cali) | Margen alto, marca propia posible | Cantidad mínima |
| Importadores con bodega | Stock real, factura | Productos parecidos a los de todos |
| Plataformas de dropshipping (sección 2) | Catálogo listo | Difícil con Mercado Libre |

**Acuerdo mínimo por escrito:** precio al proveedor y cuánto aviso da si lo cambia, stock mínimo reservado para ti, tiempo máximo de despacho, quién paga si se equivoca de producto, cómo se manejan devoluciones y garantías, y que te emita factura.

## 5. Checklist para evaluar un proveedor

- [ ] ¿Cuánto stock tiene **hoy** y cómo me entero si cambia? (API > archivo automático > hoja compartida > WhatsApp)
- [ ] ¿En cuántas horas despacha? ¿Qué pasa los viernes y festivos?
- [ ] ¿Pone mi etiqueta de Mercado Libre? ¿Mi marca en la caja, o una caja neutra?
- [ ] ¿Emite factura electrónica a mi nombre?
- [ ] ¿Quién responde por producto defectuoso y en cuánto tiempo?
- [ ] ¿Qué productos se devuelven más y por qué?
- [ ] ¿Permite foto y video de producto para publicar?
- [ ] ¿Cuántos vendedores más lo distribuyen? (si son muchos, el producto está saturado)
- [ ] **Pedido de prueba** a tu casa y a otra ciudad.

## 6. Cuando el negocio crezca: bodega externa (3PL)

Melonn tiene bodegas en Bogotá, Sabaneta (Medellín), Cali y Barranquilla, y app para Shopify [10]. No publica precios: hay que cotizar. Se justifica cuando ya tengas un producto ganador que compras en cantidad. Antes de eso, ni siquiera Full de Mercado Libre.

## 7. Programa de afiliados de Mercado Libre

Compartes enlaces de productos y ganas hasta **10 %** por venta según la categoría. Piden RUT actualizado, cuenta bancaria y Mercado Pago, y está disponible en ciertos municipios [6]. Sirve para **validar qué productos le interesan a la gente** con contenido (Reels, TikTok) antes de invertir.

## Qué automatizar y qué no (en proveedores)

| Proceso | Nivel MVP | Por qué |
|---|---|---|
| Traer catálogo, precio y stock del proveedor | **Automático** (o archivo diario) | Es la base de no cancelar |
| Enviar el pedido al proveedor | **Automático** | Evita errores de copia |
| Seguimiento y liquidación de la billetera | **Automático** | Saber cuánto ganaste de verdad |
| Confirmar el pedido con el cliente | **Automático** (WhatsApp) | La mayor palanca de ganancia |
| Elegir y negociar proveedor | **Manual** | Es relación y juicio |
| Control de calidad | **Manual** | Muestra física |
| Cambiar de proveedor | **Semiautomático** | El sistema avisa, tú decides |

## Implicaciones para el sistema

- **R-SI-01** El sistema DEBE guardar por producto uno o más proveedores, con costo, stock, tiempo de despacho y canales en los que se puede vender.
- **R-SI-02** El sistema DEBE importar stock y precio del proveedor (API, archivo o captura manual) y registrar la hora del último dato.
- **R-SI-03** El sistema DEBE impedir publicar en Mercado Libre un producto cuyo proveedor no despache con etiqueta propia.
- **R-SI-04** El sistema DEBE registrar la tasa de entrega, devolución y margen por proveedor y por producto.
- **R-SI-05** El sistema DEBE avisar cuando un proveedor baje de una tasa mínima de cumplimiento.

## Preguntas para ti

| # | Pregunta | Por qué importa | Recomendación si no respondes |
|---|---|---|---|
| SI-1 | ¿Ya tienes un proveedor o producto en mente? | Puede saltarse la búsqueda | Empezar con una plataforma nacional |
| SI-2 | ¿Estás dispuesto a comprar un lote pequeño del producto ganador? | Permite Full de Mercado Libre y envío rápido | Sí, después de 50 ventas |
| SI-3 | ¿Contraentrega o solo pago anticipado? | Contraentrega vende más pero se devuelve más | Contraentrega con confirmación obligatoria |
| SI-4 | ¿Cuánto estás dispuesto a perder en pruebas? | Define cuándo parar | $1.500.000 en total; de ahí salen los $900.000 de anuncios de prueba |

## Riesgos

| Riesgo | Mitigación |
|---|---|
| Devoluciones altas | Confirmación obligatoria, no despachar sin ella |
| Producto saturado | Nicho, contenido propio, proveedor exclusivo |
| Proveedor desaparece | Dos proveedores por producto importante |
| Réplicas | No vender marcas sin factura del distribuidor |
| ¿Quién factura al cliente? | Ver [06-legal-tributario-colombia.md](06-legal-tributario-colombia.md) y confirmar con contador |

## Fuentes

1. Talkyria, *Dropshipping en Colombia: guía completa 2026* (proveedor): https://talkyria.com/blog/dropshipping-colombia-guia-completa
2. Andrey Business, *Dropshipping contraentrega Colombia 2026* (afiliado): https://www.andreybusiness.com/blog/dropshipping-contraentrega-colombia-2026
3. DIAN, *Concepto 407 de 2026*: https://normograma.dian.gov.co/dian/compilacion/docs/oficio_dian_0407_2026.htm
4. Nexia M&A, *Exclusión de IVA para envíos postales hasta US$50*: https://nexiamya.com.co/dian-precisa-la-vigencia-en-2026-de-la-exclusion-de-iva-para-envios-postales-y-urgentes-hasta-us50/
5. 90 Minutos, *Reforma tributaria aprobada en primer debate* (4 dic 2026): https://90minutos.co/colombia/reforma-tributaria-aprobada-4-12-2026/
6. Mercado Libre Colombia, *Afiliados y Creadores*: https://mercadolibre.com.co/l/afiliados
7. Digital Trendy 360, *Qué es Dropi* (2026): https://digitaltrendy360.com.co/en/que-es-dropi/
8. Andrey Business, *Comisiones reales de Dropi* (afiliado): https://www.andreybusiness.com/colombia/blog/comisiones-dropi-cuanto-cobra-por-cada-pedido
9. Mastershop, *Top 5 plataformas de dropshipping*: https://mastershop.com/blog/plataformas-dropshipping-colombia · Tiendanube: https://www.tiendanube.com/blog/proveedores-dropshipping-colombia/
10. Shopify App Store, *Melonn*: https://apps.shopify.com/melonn?locale=es · Fulfill.com: https://www.fulfill.com/3pl/profile/melonn
11. Lumy, *API de Dropi: qué es, cómo sacar el token y usos* (proveedor, 27 de noviembre de 2026): https://www.lumy.casa/blog/api-de-dropi
