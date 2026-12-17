# 07 · Qué vender: mercado colombiano y método para elegir producto

> Última verificación: 2026-12-09 · Confianza general: **media** · SDD fase 1
> Las cifras de mercado citan a la CCCE a través de medios. Los umbrales de validación son **reglas prácticas**: ajústalos con tus datos.

## TL;DR

- **Nadie puede decirte qué producto va a ganar; lo dice el mercado, barato.** El método es: filtrar con un puntaje → probar 5 productos con anuncios → dejar vivo el que vende → buscar a su proveedor en serio.
- **Filtro que descarta el 90 %:** entre **$60.000 y $200.000** (con anuncios, desde $120.000 o en packs), menos de 2 kg, sin permiso del INVIMA, sin tallas, no es frágil, se entiende en un video de 15 segundos, el proveedor tiene stock **en Colombia** y te factura.
- **Precio de venta ≥ 3 veces el costo del producto** si vendes con anuncios y contraentrega. Es el mínimo y no asegura ganancia: [lo que decide es el CPA máximo](../specs/001-hub-omnicanal/economia-unitaria.md#5-el-cpa-máximo-cuánto-puedes-pagar-por-un-pedido). En Mercado Libre basta con que el producto cueste menos del 45–50 % del precio.
- **Presupuesto de prueba:** 5 productos × $150.000 en anuncios = **$750.000** (unos $892.500 con IVA).
- **Calendario:** hoy estamos en diciembre, la mejor época del año y la peor para empezar a pautar (la publicidad es más cara). Si empiezas en enero, tu primera gran fecha es el **Día de la Madre (9 de mayo de 2027)**.

## 1. El mercado

- El comercio electrónico en Colombia cerró 2025 con **$145,4 billones** en ventas y 684,6 millones de transacciones; en el primer trimestre de 2026, $39,7 billones [1]. Incluye viajes y servicios, no solo productos.
- Las ventas minoristas en línea crecieron **19,8 %** entre enero y agosto de 2026 (DANE) [2].
- **La contraentrega no aparece en esas cifras** porque no pasa por las pasarelas [3]. Es decir, el mercado real es mayor del que muestran los informes.
- No encontré un ranking oficial y reciente de las categorías más vendidas en línea ⚠️. La investigación de categorías se hace con datos (sección 4), no con listas de blogs.

## 2. Calendario comercial

| Fecha | Evento | Para qué |
|---|---|---|
| Dic 2026 | Navidad y prima de fin de año | Vender lo que ya funcione; no lanzar pruebas |
| Ene–feb 2027 | Regreso a clases (calendario A) | Útiles, organización, morrales |
| Feb 14 | San Valentín (crece, pero en Colombia pesa más Amor y Amistad) | Detalles |
| Marzo ⚠️ | HotSale (CCCE) [4] | Descuentos |
| **9 may 2027** | **Día de la Madre** (segundo domingo de mayo) | **La fecha más fuerte del primer semestre** |
| 20 jun 2027 | Día del Padre | Regalos para hombre |
| 30 jun 2027 | Prima de mitad de año | Compras más grandes |
| Ago 2027 | Regreso a clases (calendario B) | |
| **18 sep 2027** | **Amor y Amistad** | Regalos |
| Oct 2027 ⚠️ | HotSale (CCCE) y Halloween | Descuentos, disfraces |
| **26–29 nov 2027** | **Black Friday y Cyber Monday** | La semana de más ventas |
| Dic 2027 | Navidad y prima | |

Cada quincena (15 y 30) también sube la venta. No encontré días sin IVA programados para 2026–2027 ⚠️. La reforma tributaria en trámite podría cambiar reglas; vigílala.

## 3. Puntaje para elegir producto

Puntúa cada producto de 0 a 100. **Se prueba si pasa 70 y no falla ningún filtro obligatorio (⛔).**

| # | Criterio | Puntos | Cómo medirlo |
|---|---|---|---|
| 1 | Precio ≥ 3× costo del producto (Meta) o costo ≤ 50 % del precio (Mercado Libre) | 20 | Costo del proveedor + flete |
| 2 | Se entiende en un video de 15 segundos y provoca "¿dónde lo compro?" | 15 | Tu propio juicio y anuncios de la competencia |
| 3 | Precio entre $60.000 y $200.000 | 10 | Mercado Libre, anuncios |
| 4 | Menos de 2 kg y no voluminoso | 10 | Ficha del proveedor |
| 5 | Hay demanda: anuncios activos hace más de 30 días o en "más vendidos" | 10 | Biblioteca de anuncios, Mercado Libre |
| 6 | ⛔ Proveedor con stock en Colombia y que facture | 10 | Preguntarle (ver [03](03-vender-sin-inventario-y-proveedores.md)) |
| 7 | ⛔ No necesita permiso especial (INVIMA, etc.) | 10 | Ver [06](06-legal-tributario-colombia.md) |
| 8 | No es frágil | 5 | Pedido de prueba |
| 9 | Sin tallas ni variantes complicadas | 5 | Ficha |
| 10 | Competencia no saturada | 5 | Cuántos vendedores iguales hay en Mercado Libre |
| | **Total** | **100** | |

**Plantilla (copia una fila por producto):**

| Producto | Costo | Precio | 1 | 2 | 3 | 4 | 5 | 6⛔ | 7⛔ | 8 | 9 | 10 | Total |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Ejemplo: organizador de cocina | $28.000 | $89.900 | 20 | 10 | 10 | 10 | 10 | 10 | 10 | 3 | 5 | 3 | **91** → probar |

## 4. Dónde buscar ideas (gratis)

| Fuente | Qué te dice | ¿Se puede automatizar? |
|---|---|---|
| **Biblioteca de anuncios de Meta** (Colombia) | Qué anuncios llevan más de 30 días: casi seguro ganan dinero | A mano. No hagas scraping |
| **Mercado Libre: más vendidos y tendencias** | Qué compra la gente y a qué precio | Parcial, con su API ⚠️ |
| **TikTok Creative Center** | Videos de producto que están funcionando | A mano |
| **Google Trends Colombia** | Si el interés sube o baja y en qué mes | A mano |
| **Catálogo de la plataforma de dropshipping** | Qué tiene stock y qué vende más | Sí, si exporta el catálogo |
| **Programa de afiliados de Mercado Libre** | Qué productos hacen clic en tu contenido, sin inversión | Sí |

## 5. Prueba barata (2 semanas, $750.000)

1. Elige **5 productos con puntaje ≥ 70**.
2. Por cada uno: una página o conversación de WhatsApp, **3 videos cortos** (la IA ayuda con los guiones) y **$30.000 diarios durante 5 días** en Meta.
3. Cuenta solo los pedidos **confirmados** por WhatsApp.

| Resultado después de $150.000 | Decisión |
|---|---|
| Ninguna venta confirmada | Eliminar el producto |
| Costo por pedido confirmado ≤ tu CPA máximo ([economía unitaria](../specs/001-hub-omnicanal/economia-unitaria.md)) | Subir el presupuesto 20 % cada 2 días |
| Pedidos, pero muy caros | Cambiar el video una vez, y volver a decidir |
| Muchos mensajes, pocos pedidos | El precio o la respuesta fallan: revisar el chat |

## 6. Qué evitar al inicio y qué probar

| Evitar | Por qué |
|---|---|
| Cosméticos, suplementos, "adelgazantes" | INVIMA y bloqueo de anuncios |
| Ropa y zapatos con talla | Devoluciones altas |
| Electrónicos baratos con batería | Se dañan, reclamos, restricciones de envío |
| Vidrio, cerámica | Se rompe |
| Réplicas y marcas | Ilegal y te cierran la cuenta |
| Menos de $60.000 | El flete y los cargos se comen el margen |

**Hipótesis para probar primero** (sin evidencia, son puntos de partida): organización del hogar, cocina, mascotas, accesorios de carro o moto, herramientas, ejercicio en casa.

## 7. Estrategia por etapa

1. **Tienda de pruebas** (mes 1–2): 5–10 productos, sin marca. Objetivo: encontrar uno que venda.
2. **Nicho** (mes 3–6): 3–5 productos parecidos al ganador para el mismo cliente.
3. **Marca propia** (mes 6+): el mismo producto con tu marca, empaque y proveedor exclusivo. Ahí nadie te copia el precio.

## Qué automatizar y qué no (en producto)

| Proceso | Nivel MVP | Por qué |
|---|---|---|
| Puntaje de productos | **Automático** con datos | El sistema calcula costo, margen y competencia |
| Elegir qué probar | **Manual** | Criterio tuyo |
| Guiones de video y textos | **Semiautomático** | La IA propone, tú apruebas |
| Medir la prueba y recomendar matar o escalar | **Automático (recomendación)** | Compara contra el CPA máximo |
| Matar o escalar | **Manual** al principio | Es dinero |

## Implicaciones para el sistema

- **R-PROD-01** El sistema DEBE calcular el puntaje de un producto con sus costos, precio, peso y competencia.
- **R-PROD-02** El sistema DEBE marcar como no publicable un producto que falle un filtro obligatorio.
- **R-PROD-03** El sistema DEBE llevar el registro de cada prueba: gasto, pedidos confirmados, entregados y CPA real.
- **R-PROD-04** El sistema DEBE recomendar eliminar, cambiar o escalar según el CPA máximo.

## Preguntas para ti

| # | Pregunta | Por qué importa | Recomendación si no respondes |
|---|---|---|---|
| PR-1 | ¿Hay una categoría que conozcas o te guste? | Haces mejor contenido y detectas calidad | Hogar y organización |
| PR-2 | ¿Cuánto puedes perder en anuncios de prueba? | Define cuántos productos pruebas | $900.000, dentro del tope total de $1.500.000 |
| PR-3 | ¿Estás dispuesto a salir en cámara? | Los videos propios venden más que los copiados | Sí, o un familiar |
| PR-4 | ¿Cuándo quieres empezar? | Diciembre es caro | Enero de 2027 |

## Riesgos

| Riesgo | Mitigación |
|---|---|
| Copiar un producto saturado | Contenido propio y nicho |
| Enamorarse de un producto | La regla decide: después de $150.000 sin ventas, se elimina |
| El ganador se agota | Dos proveedores antes de escalar |

## Fuentes

1. Branch, *Estadísticas de ecommerce en Colombia 2026* (cita a la CCCE): https://branch.com.co/marketing-digital/estadisticas-de-ecommerce-colombia-2026/
2. Zero Azul, *Comercio electrónico en Colombia 2026*: https://zeroazul.com/estudios/ecommerce-colombia-2026
3. Parner, *Contraentrega en Colombia*: https://www.parner.com.co/blog/contraentrega-colombia/
4. Tiendanube, *Cyberlunes y HotSale*: https://www.tiendanube.com/blog/cyberlunes/
