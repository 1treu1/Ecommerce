# Tareas 003: la plantilla

> Sale de [plan.md](plan.md). `[x]` es hecho y comprobado. Cada fase termina con las pruebas en verde, y nada se publica sin preguntar.

## Fase 3. El núcleo pasa a `apps/plantilla`

- [x] T01 Copiar camucamu desde su commit `cf96dde`, sin claves
- [x] T02 Comprobar que la copia responde igual
- [x] T03 Quitar lo que es solo de camucamu: la escena del río, «Nosotros», fotos, videos, la migración `0005`. Queda a propósito `pruebas/datos-viejos.json`: son datos sellados de una versión anterior, para probar que se siguen leyendo
- [x] T04 Quitar el pedido mínimo (A3)
- [x] T05 Escribir la tienda de muestra en `pruebas/ficha/` y cuatro productos (R2)
- [x] T06 Que las pruebas usen siempre esa ficha (E1, R3)
- [x] T07 Colores y letras en `data/marca.ts` (C2)
- [x] T08 Un diseño neutro: inicio, producto, encabezado, pie y 404, hecho solo con las piezas
- [x] T09 Formatear una vez, con `.prettierrc.json` y `.gitattributes`

## Fase 4. Los arreglos

- [x] T10 Vender por unidades y por tallas (A1)
- [x] T11 Domicilio en la ciudad de donde sale (A2) y dirección según la entrega (B5)
- [x] T12 Cada producto dice si necesita permiso (A4)
- [x] T13 Formas de pago en la ficha (A5, R23)
- [x] T14 El estado se escribe y el servidor lo lee (B1, B2, R24 a R28)
- [x] T15 Frío, alcohol y cosecha, fuera del código común (B6, C1)
- [x] T16 Marca, código de barras, id del catálogo y retracto (C3, C4, C5)
- [x] T17 Aeropuertos con su servicio (C6), `BASE` (C7) y medidas del mapa (C8)
- [x] T18 La prueba de arquitectura, sin falsas alarmas (E2), y los perfiles del navegador (E3)

## Fase 5. Ficha validada, estados, permisos y políticas

- [x] T19 El módulo `ficha`: esquema, lista «Qué falta», contraste y permisos (R5, R6, R12 a R16)
- [x] T20 Frenar la construcción si al estado le falta algo (R25). Comprobado construyendo la muestra en «vendiendo»: frena en la primera página y dice qué falta
- [x] T21 «Qué falta» en el panel, solo para quien entra (R29)
- [x] T22 Un permiso vencido sale de Google sin volver a publicar (R6). También a quien pide «ya la tengo»: no recibe un 304 con la copia de antes (`pruebas/permiso-vencido.test.ts`)
- [x] T23 Las cinco políticas armadas desde la ficha (A7)
- [x] T24 Fecha y huella de cada política, y `npm run fechar` (R34)
- [x] T25 El servidor archiva cada versión publicada (R35, A6) (`pruebas/politicas.test.ts`)

## Fase 6. Piezas, verificador e interruptores

- [x] T26 Las piezas del diseño en `src/components/piezas/`: Precio, ListaPrecios, Galeria, ElegirPresentacion, DatosParaGoogle, BotonCarrito y QuienVende. Las páginas salen iguales que antes
- [x] T27 `npm run revisar-diseno` (R17). Corre también al construir y la frena si falta una pieza (`pruebas/revisar-diseno.test.ts`)
- [x] T28 Interruptores: inventario, medición, fotos, promociones, «Nosotros» y anuncios (R21)
- [x] T29 El aviso de cookies para los anuncios: «Aceptar» y «Rechazar» iguales, y nada de Google ni de Meta antes del «sí» (comprobado con `npm run cookies` y los anuncios encendidos)
- [x] T30 Probar que lo apagado no deja rastro, con todo apagado: el servidor en `pruebas/todo-apagado.test.ts`; las páginas, construyendo así y buscando cada módulo (cero menciones y nada de su código)
- [x] T31 Cero cookies en la parte pública, con un programa que sirva para cualquier tienda (`npm run cookies`)
- [x] T32 Capturas a 360, 768 y 1440 px, y desbordes (`npm run capturas`: 51 capturas, nada se sale)

## Fase 7. Generador, documentos y guía para la IA

- [x] T33 Preguntas, archivo de datos y validación (R7, R14). Lo que no se sabe queda vacío o «por confirmar», nunca inventado; un producto sin permiso se puede pedir, pero sale de Google (`herramientas/nueva-tienda/pruebas/datos.test.mjs` y `preguntas.test.mjs`)
- [x] T34 Copiar, escribir la ficha, la imagen para compartir y el ícono. La ficha escrita se vuelve a leer y tiene que decir lo mismo que los datos. Probado armando los organizadores de verdad: 530 pruebas de la tienda, `astro check` sin errores, 15 páginas y nada de la tienda de muestra en `dist`
- [x] T35 Los ocho documentos se generan con la ficha. Pasaron las 82 pruebas del generador, incluidas 14 de documentos. Pendiente la revisión jurídica de cada tienda.
- [x] T36 Los pasos de Cloudflare, con un Wrangler de mentira para probarlos (R30 a R33). Pregunta antes de ir y otra vez antes de crear; los secretos van por la entrada de Wrangler, antes de publicar; la revisión en vivo hace un pedido de prueba y mira que quede sellado. Probado sin internet, también cortándolo a la mitad y con los límites del plan gratis (`pruebas/cloudflare.test.mjs`, 20 pruebas). Contra Cloudflare de verdad se prueba en T42
- [x] T37 `npm run comparar` (R4). Compara el núcleo con la plantilla y dice quién cambió cada archivo, si sabe; el diseño va aparte y la ficha no se compara. Sale con 1 si el núcleo cambió. Probado también con los organizadores armados de verdad: mostró justo los 5 archivos que cambiaron en la plantilla después. Ecommerce tiene ahora su `package.json` con `nueva-tienda`, `comparar` y `test`
- [x] T38 `CLAUDE.md` de la tienda y la skill `nueva-tienda`

## Fase 8. Las dos pruebas finales

- [x] T39 Camucamu reconstruida con guía interactiva, identidad, páginas interiores y video. Ver la [comparación](ensayo/camucamu-dist.csv) y las diferencias intencionales del informe.
- [x] T40 Organizadores con otro diseño, contra entrega y sin inventario. Generación local repetida en 90,3 s. El generador no llama a modelos de IA. El informe separa los tokens de texto del consumo del asistente.
- [x] T41 Revisados los criterios de la sección 10 uno por uno. El [informe](ensayo/resultados.md) distingue lo comprobado de lo pendiente.
- [x] T42 Publicada Orden en Casa en prueba con D1 y R2, con autorización del usuario. Ver [resultados y pendientes de T39 a T41](ensayo/resultados.md).
