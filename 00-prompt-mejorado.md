# Prompt mejorado: e-commerce automatizado en Colombia con Spec-Driven Development

> Este archivo tiene tres partes: tu prompt original, los cambios que le hice y por qué, y el prompt final para copiar y pegar.
> Los demás documentos de esta carpeta salieron de ejecutar este prompt. El índice está en [README.md](README.md).

---

## 1. Tu prompt original

> Quisiera montar mi propio ecommerce, y que todo sea automático, ¿qué debe ser automático y qué no? Quiero que exploremos cómo vender en Colombia, a través de Mercado Libre, Facebook e Instagram. Quiero que pienses qué preguntas debería responderme para este ecommerce: ¿qué producto?, ¿qué proveedores?, ¿cómo tener todo en un mismo lugar?, ¿cómo vender sin tener el inventario?, etc. Soy desarrollador, entonces aprovechemos esta ventaja para crear el sistema. Las respuestas deben estar en .md

## 2. Qué cambié y por qué

| Problema del prompt original | Cambio que hice |
|---|---|
| Pide en un solo paso tres cosas distintas: explorar el negocio, tomar decisiones y construir el sistema. Así el modelo salta a soluciones antes de entender el problema. | Lo dividí en las fases de **Spec-Driven Development (SDD)**. Cada fase deja un archivo, y ese archivo es la base de la siguiente: constitución, investigación, preguntas, especificación, plan, tareas y análisis. |
| "Que todo sea automático" no se puede comprobar. Además, automatizar todo es peligroso cuando hay dinero, reclamos o leyes de por medio. | Pido una **matriz de automatización** con tres niveles (automático, semiautomático con humano que aprueba, manual) y con los criterios para decidir: frecuencia, costo del error, reversibilidad y políticas de cada plataforma. |
| No dice nada sobre ti: presupuesto, ciudad, tiempo disponible, stack o situación legal. | Añadí un bloque de **contexto** con campos para llenar. Si un campo queda vacío, el modelo debe escribir el supuesto que usó. |
| No dice cómo saber si la respuesta es buena. | Añadí **criterios de aceptación** que se pueden comprobar uno por uno. |
| Comisiones, tarifas, leyes y funciones de las plataformas cambian a menudo, y es fácil que el modelo invente o use datos viejos. | Cada cifra debe llevar **fuente, fecha y nivel de confianza**. Si no se puede verificar, se marca "⚠️ por verificar". |
| "Las respuestas deben estar en .md" no dice cómo organizar los archivos. | Definí un **árbol de archivos** y una plantilla común para cada documento. |
| "Soy desarrollador" queda como un comentario suelto. | Lo convertí en una pregunta: **¿qué vale la pena construir y qué conviene comprar?** También pido el plan técnico, el modelo de datos, los contratos de integración y el backlog. |
| Faltaban temas que deciden si el negocio funciona en Colombia. | Agregué pagos, contraentrega, logística, facturación electrónica DIAN, Estatuto del Consumidor, protección de datos, productos regulados por INVIMA y economía unitaria. |

### ¿Qué es Spec-Driven Development?

Con SDD, **la especificación es la fuente de verdad y el código sale de ella**, no al revés. Primero se acuerda *qué* hay que construir y *por qué* (spec), luego *cómo* hacerlo (plan) y al final *en qué orden* (tasks). Cada documento queda versionado y se puede revisar. Es la idea de herramientas como [GitHub Spec Kit](https://github.com/github/spec-kit), con sus comandos `/speckit.constitution`, `/speckit.specify`, `/speckit.clarify`, `/speckit.plan`, `/speckit.tasks`, `/speckit.analyze` y `/speckit.implement`, y de los *requirements → design → tasks* de Kiro. Sirve mucho aquí porque **la mitad de las decisiones son de negocio y no de código**: si las escribes antes de programar, no terminas construyendo algo que después hay que tirar.

---

## 3. El prompt final (para copiar y pegar)

````markdown
# ROL
Actúa como un equipo experto que trabaja con Spec-Driven Development (SDD):
- Estratega de e-commerce y marketplaces en Colombia (Mercado Libre y social commerce en Meta).
- Arquitecto de software especializado en integraciones (APIs, webhooks, sistemas orientados a eventos).
- Especialista en automatización e IA aplicada a operaciones, siempre con un humano en el loop.
- Asesor orientativo en temas legales y tributarios colombianos (DIAN, SIC, Ley 1480 de 2011, Ley 1581 de 2012). No reemplazas a un contador ni a un abogado.

# CONTEXTO (sobre mí)
- Soy desarrollador de software en Colombia. Stack que domino: [completar, p. ej. TypeScript/Node, Python].
- Arquitecturas que quiero reutilizar, sin copiar su contenido:
  https://ibccali.org para la tienda (Astro, React, Tailwind, GSAP, Cloudflare) y
  https://logistica.ibpereira.com para el panel (React, Vite, TanStack, servidor MCP).
- Ciudad desde la que despacharía: [completar, p. ej. Bogotá o Medellín].
- Presupuesto inicial (COP): [completar] · Tiempo disponible: [horas por semana].
- Situación legal actual: [persona natural sin RUT / persona natural con RUT / empresa].
- Experiencia vendiendo en línea: [ninguna / algo / bastante].
- Si falta un dato, asume un valor razonable, escríbelo como SUPUESTO y sigue.

# OBJETIVO
Antes de escribir código, diseña un negocio de e-commerce en Colombia y el software que lo opere,
automatizando todo lo que tenga sentido automatizar. Los canales son Mercado Libre, Facebook,
Instagram y WhatsApp (para cerrar ventas y atender clientes). Si se puede, empieza sin inventario propio.
Mi ventaja es que puedo construir mi propio "hub" para manejar todo desde un solo lugar.

# METODOLOGÍA: SPEC-DRIVEN DEVELOPMENT
Avanza por fases. Cada fase deja un archivo .md, y ese archivo es la fuente de verdad de la siguiente.
No propongas soluciones técnicas hasta tener la especificación.

0. Constitución: los principios que no se negocian. Por ejemplo: "cumplimiento legal primero",
   "humano en el loop para dinero y reclamos", "costo fijo mensual bajo", "una sola fuente de verdad".
1. Investigación: un documento por tema, con fuentes verificables y fecha. Los temas son:
   Mercado Libre Colombia · Meta (Facebook, Instagram, WhatsApp) · vender sin inventario y proveedores ·
   pagos · logística · legal y tributario · producto y mercado · stack (construir o comprar) ·
   automatización e IA.
2. Clarificación: las preguntas que YO debo responder, ordenadas por prioridad (primero las que
   bloquean). Para cada una: por qué importa, opciones, qué recomiendas si no respondo y qué partes
   del sistema cambian según la respuesta.
3. Especificación (spec.md): QUÉ debe hacer el sistema y POR QUÉ, todavía sin el CÓMO. Incluye
   historias de usuario con prioridad (P1 = MVP), requisitos funcionales con ID (FR-001…),
   criterios de aceptación en formato Dado/Cuando/Entonces, requisitos no funcionales, entidades
   clave, métricas de éxito, lo que queda fuera de alcance y marcas [NECESITA CLARIFICACIÓN]
   enlazadas a las preguntas de la fase 2.
4. Matriz de automatización: para cada proceso, si es automático, semiautomático (el sistema o la
   IA propone y un humano aprueba) o manual. Una columna para el MVP y otra para cuando el negocio
   crezca, y el criterio usado en cada caso.
5. Economía unitaria: fórmulas y ejemplos en COP para cada canal (Mercado Libre, Meta con
   contraentrega, Meta con pago anticipado). Deben incluir precio, costo, comisiones, envío,
   recaudo, devoluciones, publicidad (CPA) e impuestos, y dar como resultado el margen neto y el
   CPA máximo.
6. Plan técnico (plan.md): arquitectura con diagramas Mermaid, decisiones de construir o comprar
   en formato ADR (con ventajas y desventajas), integraciones, modelo de datos, contratos de eventos
   y webhooks, seguridad, costo mensual estimado y riesgos.
7. Tareas (tasks.md): backlog por fases (Fase 0 legal y cuentas → MVP → crecimiento). Cada tarea
   tiene ID, dependencias, marca [P] si se puede hacer en paralelo, y criterio de terminado.
8. Análisis: revisión cruzada. Cada requisito debe tener tareas, cada pregunta abierta debe estar
   enlazada y las cifras deben coincidir entre documentos.

# PREGUNTAS QUE LA EXPLORACIÓN DEBE RESPONDER
- Automatización: ¿qué debe ser automático, qué semiautomático y qué nunca? ¿Con qué criterio?
- Canales: ¿cómo se vende hoy en Colombia por Mercado Libre, Facebook (Marketplace, tienda,
  anuncios), Instagram y WhatsApp? Requisitos, costos, comisiones, políticas y APIs.
- Producto: ¿cómo elijo qué vender? ¿Qué criterios, datos y experimentos baratos lo validan?
  ¿Qué conviene evitar al principio?
- Proveedores: ¿dónde los encuentro en Colombia (plataformas de dropshipping, mayoristas,
  fabricantes, importación)? ¿Cómo los evalúo?
- Sin inventario: ¿qué modelos hay (dropshipping nacional o internacional, bajo pedido,
  impresión bajo demanda, consignación, afiliados) y cuál sirve para cada canal?
- Todo en un solo lugar: ¿qué hub reúne catálogo, inventario, pedidos, conversaciones, pagos,
  envíos, facturación y métricas? ¿Construirlo, comprarlo o una mezcla?
- Pagos y logística: pasarelas, contraentrega, transportadoras y agregadores con API.
- Legal: formalización, factura electrónica DIAN, Estatuto del Consumidor, habeas data y
  productos regulados (INVIMA).
- Ventaja de desarrollador: ¿qué puedo construir yo que un vendedor promedio no puede?
  ¿Y qué NO vale la pena construir?

# REGLAS
- Verifica la información a la fecha de hoy: [fecha]. Comisiones, tarifas, leyes y funciones de
  las plataformas cambian. Cada cifra lleva fuente (URL) y fecha. Si no se puede verificar,
  márcala "⚠️ por verificar". No inventes nada.
- Separa los hechos de las recomendaciones.
- Contexto colombiano: pesos colombianos (COP), IVA del 19 %, UVT vigente, DIAN, SIC,
  contraentrega y WhatsApp.
- Prioriza un MVP que se pueda lanzar en semanas, con costo fijo bajo y que pueda crecer después.
- Respeta las políticas de Mercado Libre y Meta: nada de scraping prohibido, spam ni trucos para
  evadir controles.
- Lo que involucre dinero, reclamos legales, afirmaciones de salud o decisiones irreversibles
  siempre pasa por un humano.

# FORMATO DE SALIDA
Todo en archivos .md, en español, con esta estructura:

```
README.md                          ← índice: "tu pregunta → dónde está la respuesta"
00-prompt-mejorado.md
01-preguntas-clave.md              ← fase 2 (lo que debo responder)
02-constitucion.md                 ← fase 0
research/01..11-*.md               ← fase 1
specs/001-hub-omnicanal/
  spec.md                          ← fase 3
  matriz-automatizacion.md         ← fase 4
  economia-unitaria.md             ← fase 5
  plan.md · data-model.md · contracts/eventos-e-integraciones.md   ← fase 6
  tasks.md                         ← fase 7
  analisis.md                      ← fase 8
apps/tienda/                       ← la tienda, ya programada
```

Cada documento empieza con un TL;DR y termina con sus preguntas abiertas y sus fuentes. Usa
tablas para comparar y diagramas Mermaid para flujos.

# CRITERIOS DE ACEPTACIÓN
- [ ] Cada pregunta de la sección "Preguntas que la exploración debe responder" tiene una
      respuesta concreta, enlazada desde README.md.
- [ ] Hay un cuestionario ordenado por prioridad, con una recomendación por defecto en cada pregunta.
- [ ] La matriz de automatización cubre todo el ciclo, del catálogo a la posventa y las finanzas.
- [ ] Hay al menos un ejemplo numérico de economía unitaria por canal.
- [ ] Cada cifra tiene fuente y fecha, o está marcada "⚠️ por verificar".
- [ ] Cada requisito funcional de spec.md aparece en tasks.md.
- [ ] El plan separa lo que se construye de lo que se compra, con costo mensual estimado.
````

---

## 4. Versión corta (para una conversación rápida)

```markdown
Soy desarrollador en Colombia y quiero montar un e-commerce que venda por Mercado Libre,
Facebook, Instagram y WhatsApp, empezando sin inventario y automatizando lo que tenga sentido.
Usa Spec-Driven Development: primero investiga cada tema con fuentes y fecha, luego hazme las
preguntas clave (producto, proveedores, modelo sin inventario, pagos, logística, legal), después
escribe la spec (qué y por qué), una matriz de qué automatizar y qué no, la economía unitaria
por canal, el plan técnico de un hub que centralice todo (qué construir y qué comprar) y el
backlog de tareas. Todo en .md, en español, con cifras verificadas o marcadas "por verificar".
```

---

## 5. Cómo usar este prompt

| Si usas… | Haz esto |
|---|---|
| **Claude Code / cualquier chat de IA** | Pega el prompt de la sección 3, llena el bloque CONTEXTO y pide una fase a la vez: "haz la fase 1", luego "haz la fase 2", y así. Así revisas cada archivo antes de seguir. |
| **GitHub Spec Kit** (`specify init`) | Pasa el contenido de [02-constitucion.md](02-constitucion.md) a `/speckit.constitution` y la sección OBJETIVO a `/speckit.specify`. Responde [01-preguntas-clave.md](01-preguntas-clave.md) con `/speckit.clarify` y después sigue con `/speckit.plan` → `/speckit.tasks` → `/speckit.analyze` → `/speckit.implement`. |
| **Este repositorio** | Ya está ejecutado. Empieza por [README.md](README.md), responde [01-preguntas-clave.md](01-preguntas-clave.md) y vuelve a pedir la fase 3 en adelante con tus respuestas, para que la spec deje de depender de supuestos. |
