# Preguntas clave: lo que tienes que decidir

> SDD fase 2 (clarificación) · 2026-12-09
> **Responde primero las 7 rojas: son unos 10 minutos.** Las demás tienen una respuesta por defecto (marcada con ✅) y puedo seguir sin ellas.

## Cómo responder

Copia esto y contéstame con la letra, o con tus palabras:

```
Q-01:
Q-02:
Q-03:
Q-04:
Q-05:
Q-06:
Q-07:
```

Si no respondes alguna, uso la opción ✅ y la anoto como supuesto.

```mermaid
flowchart LR
  A[Q-01 Objetivo<br/>Q-02 Plata<br/>Q-03 Tiempo] --> B[Q-04 Producto]
  B --> C[Q-05 Proveedor]
  C --> D[Q-06 Canal]
  D --> E[Primera venta]
  F[Q-07 Situación legal] --> E
  E --> G[Programar el hub]
```

---

## 🔴 Antes de empezar

### Q-01 · ¿Qué quieres lograr en 6 meses?
Define cuánto construir y cuánto arriesgar.

- **A.** Un ingreso extra de $1 a $3 millones al mes ✅
- **B.** Reemplazar mi salario
- **C.** Aprender y tener portafolio
- **D.** Venderles el hub a otros vendedores, como software por suscripción

*Cambia en el sistema:* con D, el hub separa los datos de cada cliente desde el primer día. Aun así conviene empezar usándolo tú.
**Tu respuesta:** ___

### Q-02 · ¿Con cuánta plata empiezas y cuánta puedes perder?
Vas a pagar anuncios y proveedores antes de cobrar. El detalle está en [economía unitaria](specs/001-hub-omnicanal/economia-unitaria.md#7-con-cuánto-empiezo-y-cuánto-puedo-ganar).

- **A.** $1.200.000: Mercado Libre y probar 2 productos con anuncios
- **B.** $3.000.000, y paro si pierdo $1.500.000 ✅
- **C.** Más de $6.000.000: además puedo comprar un lote del producto ganador
- **D.** Nada por ahora: empiezo como afiliado de Mercado Libre

*Cambia en el sistema:* los topes de gasto y cuántos productos se prueban.
**Tu respuesta:** ___

### Q-03 · ¿Cuántas horas a la semana le puedes dedicar?
Define cuándo está listo el hub.

- **A.** 5: solo vender a mano; el hub tardaría más de 5 meses
- **B.** 10: hub listo en unas 11 semanas ✅
- **C.** 20 o más: unas 6 semanas

**Tu respuesta:** ___

### Q-04 · ¿Qué categoría quieres vender?
Vender algo que conoces te ayuda a detectar mala calidad y a hacer buen contenido.

- **A.** Hogar, cocina y organización ✅
- **B.** Mascotas
- **C.** Accesorios de carro o moto
- **D.** Una que conozcas bien: ¿cuál? (si existe, es la mejor opción)

*Regla de precio:* en Mercado Libre, desde $60.000. Con anuncios, desde $120.000 o en packs. El método para elegir está en [07](research/07-producto-y-mercado-colombia.md).
**Tu respuesta:** ___

### Q-05 · ¿De dónde sale el producto si no tienes inventario?
Es la decisión que más riesgo tiene: en Mercado Libre, quedarte sin stock te baja la reputación.

- **A.** Una plataforma de dropshipping nacional para Facebook, Instagram y WhatsApp, más 1 o 2 proveedores con stock para Mercado Libre ✅
- **B.** Solo la plataforma de dropshipping
- **C.** Ya conozco un proveedor o fabricante: ¿cuál?
- **D.** Ninguno: afiliado de Mercado Libre

*Cambia en el sistema:* qué conexión se construye primero.
**Tu respuesta:** ___

### Q-06 · ¿Por cuál canal empiezas?
En el ejemplo, una venta en Mercado Libre deja más del doble que una con anuncios y contraentrega.

- **A.** Mercado Libre primero, contenido propio en redes, y anuncios solo para probar productos ✅
- **B.** Anuncios en Facebook e Instagram + WhatsApp + contraentrega primero (vende más rápido, deja menos)
- **C.** Los dos a la vez

*Cambia en el sistema:* con A, primero se conecta Mercado Libre; con B, primero la confirmación por WhatsApp.
**Tu respuesta:** ___

### Q-07 · ¿Cuál es tu situación legal hoy?
Si ya tienes RUT y te conviene el Régimen Simple, **el plazo para 2027 es el 26 de febrero**.

- **A.** Persona natural sin RUT
- **B.** Persona natural con RUT ✅ (es como conviene empezar)
- **C.** Empresa (SAS)

*Y si tienes empleo:* revisa si tu contrato tiene cláusula de exclusividad o dice de quién es el software que escribes.
**Tu respuesta:** ___

---

## 🟡 Antes de programar

### Q-08 · ¿Contraentrega, pago anticipado o los dos?
- **A.** Los dos: contraentrega siempre confirmada, y un descuento pequeño por pagar antes ✅
- **B.** Solo contraentrega · **C.** Solo anticipado

### Q-09 · ¿Cuál es el margen mínimo que aceptas?
- **A.** 20 % en Mercado Libre y redes; 10 % con anuncios mientras pruebas ✅
- **B.** 30 % siempre (más seguro, menos productos) · **C.** Otro: ___

*Cambia en el sistema:* por debajo de ese margen, no deja publicar.

### Q-10 · ¿Cuánto inviertes en anuncios?
- **A.** $900.000 una sola vez para probar 5 productos. Después, $600.000 al mes **solo si alguno gana** ✅
- **B.** $360.000 para probar 2 · **C.** Nada

### Q-11 · ¿De dónde sale el paquete y a dónde vuelve si lo devuelven?
- **A.** Sale y vuelve a la bodega del proveedor ✅
- **B.** Mi casa · **C.** Una bodega externa

### Q-12 · ¿Quién les responde a los clientes y en qué horario?
- **A.** Yo, de 8 a. m. a 8 p. m.; fuera de horario, la IA solo con lo que ya aprobé ✅
- **B.** Otra persona: ¿quién? · **C.** La IA siempre

### Q-13 · ¿Qué puede hacer la IA sin preguntarte?
- **A.** Nada al principio: propone y yo apruebo. Cuando acierte 95 de 100 en un tipo de pregunta, esas las responde sola ✅
- **B.** Preguntas frecuentes desde el primer día · **C.** Todo menos dinero y reclamos

### Q-14 · ¿Qué nombre y dominio?
La tienda ya está en https://ecommer.1treu1.com con un nombre provisional: este es el dato que más la frena.

- **A.** Un nombre neutro que sirva para varios productos, con dominio propio ✅
- **B.** Una marca de nicho · **C.** Sin marca (solo Mercado Libre)

### Q-15 · ¿Vas a salir en los videos?
- **A.** Sí, o al menos mis manos y mi voz ✅
- **B.** Un familiar o un creador · **C.** No (entonces, solo Mercado Libre)

### Q-16 · ¿Tienes contador?
- **A.** Pago una hora de asesoría antes del 26 de febrero ✅ ([qué preguntarle](research/06-legal-tributario-colombia.md#preguntas-para-llevarle-al-contador))
- **B.** Ya tengo · **C.** No por ahora

### Q-17 · ¿Tienes cuenta bancaria y Mercado Pago a tu nombre?
- **A.** Sí ✅ · **B.** No (hay que abrirlas antes de vender)

### Q-18 · ¿Es tuya la plataforma logistica.ibpereira.com?
- **A.** Sí, y te paso el repositorio: reutilizo el inicio de sesión, el panel y el MCP
- **B.** No, o no puedo compartirla: copio solo el stack ✅

### Q-19 · ¿En qué lenguaje y dónde lo alojas?
**Ya la respondiste:** TypeScript con Astro y React, en Cloudflare, como [ibccali.org](research/11-plataforma-referencia-ibccali.md).

### Q-20 · ¿Qué modelo de IA?
- **A.** Claude Opus 5.5 al inicio, y comparo con Haiku 5.5 usando 50 preguntas reales ✅
- **B.** Haiku 5.5 desde el inicio (unas 20 veces más barato) · **C.** Sonnet 5.5

---

## 🟢 Pueden esperar

| # | Pregunta | Si no respondes | Qué cambia |
|---|---|---|---|
| Q-21 | ¿Publicación Clásica o Premium? | Clásica; Premium desde $150.000 | Comisión |
| Q-22 | ¿Comprarías un lote del producto ganador? | Sí, después de 50 ventas | Inventario propio y Full |
| Q-23 | ¿A qué ciudades no quieres vender? | Empezar con las 10 más grandes | Filtro de pedidos |
| Q-24 | ¿Cuántos pedidos al día en 3 meses? | 10 | Cuándo cambiar de transportadora |
| Q-25 | ¿Ofreces cuotas (Addi) y puedes esperar 14 días por tu plata? | Sin cuotas; sí espero | Pasarela |
| Q-26 | ¿Cosméticos o suplementos? | No | Permiso del INVIMA |
| Q-27 | ¿Cuándo empiezas? | Primera semana de enero de 2027 | Calendario |
| Q-28 | ¿TikTok Shop u otros canales? | Más adelante | Nuevas conexiones |

---

## Preguntas para tu proveedor

1. ¿Cuánto stock tienes hoy y cómo me entero si cambia?
2. ¿En cuántas horas despachas? ¿Y los viernes y festivos?
3. ¿Le pones **mi etiqueta de Mercado Libre** al paquete?
4. ¿La caja va con tu marca, con la mía o neutra?
5. ¿Me das factura electrónica?
6. ¿Quién responde si llega dañado, y en cuánto tiempo?
7. ¿A dónde devuelve el cliente?
8. ¿Qué producto te devuelven más y por qué?
9. ¿Cuánto me avisas antes de subir el precio?
10. ¿Cuántos vendedores más venden lo mismo?

## Preguntas para la plataforma de dropshipping

1. ¿Qué cobras por pedido, por flete y por devolución?
2. ¿Cuándo puedo retirar mi plata?
3. ¿Me das un **token de integración** para conectar mi propio sistema?
4. ¿Quién le factura al cliente?
5. ¿Puedo vender tus productos en Mercado Libre?
6. ¿Qué nombre ve el cliente en la caja y en la guía?

## De dónde sale cada pregunta

| Aquí | En la investigación |
|---|---|
| Q-02, Q-10 | SI-4, PR-2, ME-1 |
| Q-03, Q-18, Q-19 | TE-3, TE-1, TE-2 y TE-4 |
| Q-04, Q-15, Q-26, Q-27 | PR-1, PR-3 y ME-2, LE-4, PR-4 |
| Q-05, Q-08, Q-22 | SI-1, SI-3, SI-2 |
| Q-07, Q-16 | ML-1 y LE-1 y LE-3, LE-2 |
| Q-09, Q-21 | ML-4, ML-3 |
| Q-11, Q-23, Q-24 | ML-2 y LO-1, LO-2, LO-3 |
| Q-12, Q-14 | ME-3, ME-4 |
| Q-17, Q-25 | PA-1, PA-2 y PA-3 |
| Q-01, Q-06, Q-13, Q-20, Q-28 | Nuevas, salen de la economía unitaria y la matriz |
