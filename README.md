# Mi e-commerce en Colombia

> Vender por Mercado Libre, Facebook e Instagram, sin inventario, con un sistema propio.
> 2026-12-09 · Hecho con Spec-Driven Development

**La tienda ya está en internet: https://ecommer.1treu1.com**, en modo de prueba y con productos de muestra. El código está en [`apps/tienda`](apps/tienda/README.md). Para abrirla en tu computador:

```bash
cd apps/tienda
npm install
npm run dev
```

Abre la dirección que aparece: casi siempre es http://localhost:4321.

**Para armar la tienda de otro negocio**, usa Node 24 y ejecuta `npm run nueva-tienda` desde esta carpeta. La tienda queda en su propia carpeta, al lado de esta, y en prueba. Consulta la [guía de la plantilla](apps/plantilla/README.md) y los [resultados de validación](specs/003-plantilla/ensayo/resultados.md).

## Lo más importante

1. **Empieza por Mercado Libre y contenido propio en redes.** Una venta en Mercado Libre deja entre $13.600 y $37.400 en el ejemplo. Con anuncios y contraentrega, unos $6.200.
2. **Confirma siempre la contraentrega.** Sin confirmar pierdes plata; confirmando, ganas.
3. **Ponle tus productos a la tienda y vende.** El hub, que son unas 113 horas, constrúyelo cuando ya sepas qué se vende.
4. **Para empezar necesitas unos $3.000.000**, y parar si pierdes $1.500.000.
5. **Fecha límite:** si ya tienes RUT y te conviene el Régimen Simple, es el **26 de febrero de 2027**.

## Tus preguntas, respondidas

| Preguntaste | Respuesta corta | Detalle |
|---|---|---|
| **¿Qué debe ser automático?** | Reunir pedidos, pausar lo agotado, confirmar la contraentrega, seguir envíos, calcular la ganancia y avisar problemas | [Matriz](specs/001-hub-omnicanal/matriz-automatizacion.md) |
| **¿Y qué no?** | Escoger producto y proveedor, prender anuncios, resolver reclamos, devolver plata e impuestos | [Matriz](specs/001-hub-omnicanal/matriz-automatizacion.md) |
| **¿Cómo vendo por Mercado Libre?** | Productos de más de $60.000 que te cuesten menos de la mitad, con un proveedor que pegue tu etiqueta. Cobra de 9 a 20 % | [Mercado Libre](research/01-mercado-libre-colombia.md) |
| **¿Y por Facebook e Instagram?** | Videos propios que llevan a WhatsApp. Anuncios solo para probar, o para packs de más de $120.000 | [Meta](research/02-meta-facebook-instagram-whatsapp.md) |
| **¿Qué preguntas debo responderme?** | Son 28. Siete antes de empezar | [Preguntas](01-preguntas-clave.md) |
| **¿Qué producto vendo?** | Nadie lo sabe de antemano: escoge 5 con puntaje, prueba con $900.000 y quédate con el que venda. Yo empezaría por hogar y organización | [Producto](research/07-producto-y-mercado-colombia.md) |
| **¿Qué proveedores?** | Una plataforma como Dropi para redes, y un mayorista o importador con bodega para Mercado Libre | [Proveedores](research/03-vender-sin-inventario-y-proveedores.md) |
| **¿Cómo vendo sin inventario?** | Vendes, y el proveedor despacha desde Colombia. Nada de AliExpress: tarda y paga IVA | [Sin inventario](research/03-vender-sin-inventario-y-proveedores.md) |
| **¿Cómo tengo todo en un solo lugar?** | Con un hub propio: productos, pedidos, chats, envíos y ganancia en tu celular | [Plan](specs/001-hub-omnicanal/plan.md) |
| **¿Cómo aprovecho que soy desarrollador?** | La tienda y el hub son tuyos; lo demás se contrata. La tienda cuesta $0 al mes, y con el hub unos $100.000 | [Plan](specs/001-hub-omnicanal/plan.md) |
| **¿Cómo cobro y envío?** | Contraentrega y Wompi. Al principio despacha la plataforma | [Pagos](research/04-pagos-colombia.md) · [Envíos](research/05-logistica-envios-colombia.md) |
| **¿Qué me exige la ley?** | RUT, retracto de 5 días, política de datos y una hora con un contador | [Legal](research/06-legal-tributario-colombia.md) |
| **¿Cuánto gano?** | Depende del canal; aquí están las cuentas y la plantilla | [Economía](specs/001-hub-omnicanal/economia-unitaria.md) |
| **¿Sirve el stack de ibccali.org?** | Sí: con él se hizo la tienda | [Referencia](research/11-plataforma-referencia-ibccali.md) |
| **¿Sirve la plataforma de logística?** | Sí: será el modelo del panel, el inicio de sesión y la conexión con Claude | [Referencia](research/10-plataforma-referencia-logistica-ibp.md) |

## Qué hacer ahora

**En diciembre** (la publicidad está cara; prepara):

1. Responde las [7 preguntas rojas](01-preguntas-clave.md): 10 minutos.
2. Saca o actualiza el RUT y agenda una hora con un contador.
3. Abre las cuentas: Mercado Libre, WhatsApp Business, Meta y dos plataformas de dropshipping.
4. Busca **un proveedor que pegue tu etiqueta de Mercado Libre**. Es lo que más puede trancar el plan.
5. Pon tus datos en [la tienda](apps/tienda/README.md#lo-que-debes-hacer-para-vender).

**En enero** (vende):

6. Pide muestras, publica 2 productos en la tienda y en Mercado Libre, y sube videos.
7. Prueba 5 productos con anuncios, con tope.
8. Atiende a mano las primeras 10 ventas y escribe los pasos.

**Con la primera venta:** empieza el hub. El paso a paso está en [tasks.md](specs/001-hub-omnicanal/tasks.md).

## Todos los documentos

| | Documento | Para qué |
|---|---|---|
| 🏪 | [La tienda](apps/tienda/README.md) | Cómo usarla, cambiarla y publicarla |
| 📝 | [00 · Prompt mejorado](00-prompt-mejorado.md) | El prompt que pediste, listo para copiar |
| ❓ | [01 · Preguntas clave](01-preguntas-clave.md) | Lo que decides tú |
| 📜 | [02 · Constitución](02-constitucion.md) | Reglas que no se negocian |
| 🍒 | [03 · Prompt camu camu](03-prompt-camucamu.md) | Ejercicio: la tienda como plantilla para vender camu camu |
| 🏭 | [04 · Prompt plantilla](04-prompt-plantilla.md) | El pedido: que la plantilla arme tiendas nuevas en minutos |
| 🧩 | Plantilla: [cómo se usa](apps/plantilla/README.md) · [inventario](specs/003-plantilla/inventario.md) · [spec](specs/003-plantilla/spec.md) · [plan](specs/003-plantilla/plan.md) · [tareas](specs/003-plantilla/tasks.md) | Qué sirve de camucamu, cómo quedó y cómo se arma una tienda. Spec aprobada el 16 de diciembre de 2026 |
| 🎬 | [05 · Prompt videos](05-prompt-videos.md) | Videos con IA para agrocamucamu.com, y lo aprendido a la plantilla |
| 🎯 | [Especificación](specs/001-hub-omnicanal/spec.md) | Qué hace el sistema |
| 🤖 | [Matriz de automatización](specs/001-hub-omnicanal/matriz-automatizacion.md) | Qué se automatiza |
| 💰 | [Economía unitaria](specs/001-hub-omnicanal/economia-unitaria.md) | Cuánto se gana |
| 🛠️ | [Plan técnico](specs/001-hub-omnicanal/plan.md) · [Datos](specs/001-hub-omnicanal/data-model.md) · [Contratos](specs/001-hub-omnicanal/contracts/eventos-e-integraciones.md) | Cómo se construye |
| ✅ | [Tareas](specs/001-hub-omnicanal/tasks.md) | En qué orden |
| 🔎 | [Análisis](specs/001-hub-omnicanal/analisis.md) | Qué falta verificar |
| 📚 | Investigación: [01](research/01-mercado-libre-colombia.md) · [02](research/02-meta-facebook-instagram-whatsapp.md) · [03](research/03-vender-sin-inventario-y-proveedores.md) · [04](research/04-pagos-colombia.md) · [05](research/05-logistica-envios-colombia.md) · [06](research/06-legal-tributario-colombia.md) · [07](research/07-producto-y-mercado-colombia.md) · [08](research/08-stack-tecnologico-build-vs-buy.md) · [09](research/09-automatizacion-e-ia.md) · [10](research/10-plataforma-referencia-logistica-ibp.md) · [11](research/11-plataforma-referencia-ibccali.md) | De dónde salen los datos |

⚠️ en cualquier documento significa **por verificar**. Nada de esto reemplaza a un contador ni a un abogado.
