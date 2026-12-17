# Constitución del proyecto

> SDD fase 0 · **Versión 1.2.0** · Propuesta el 2026-12-09, pendiente de que la apruebes · 1.1.0 (2026-12-13) agrega el principio XIII y las carpetas · 1.2.0 (2026-12-16) le suma las capas del servidor, agrega el principio XIV y dibuja el árbol de carpetas
> Son las reglas que no se negocian. Si una idea, una tarea o un pedazo de código choca con una regla, gana la regla.

## Principios

### I. La ley y las reglas de cada plataforma van primero
- El sistema **DEBE** cumplir la Ley 1480 (consumidor), la 1581 (datos) y la 2300 (horarios), y las políticas de Mercado Libre y Meta.
- **NO DEBE** hacer scraping prohibido, enviar mensajes sin autorización ni vender réplicas o productos sin permiso.
- *Se comprueba:* un producto sin permiso o un mensaje fuera de horario no pasa.

### II. Una persona aprueba lo que mueve plata o no se puede deshacer
- Reembolsos, reclamos, garantías, precios por debajo del mínimo y aumentos de publicidad **DEBEN** tener tu aprobación.
- *Se comprueba:* no existe ningún camino en el sistema que haga eso solo.

### III. Primero vender, después programar
- **NO DEBE** programarse el hub antes de la primera venta, ni automatizarse algo que no hayas hecho a mano 10 veces.
- La tienda sí va antes, porque sin ella no se puede vender por redes.
- *Se comprueba:* cada automatización enlaza a los pasos escritos del proceso manual.

### IV. Lo que no deja margen no se vende
- Un producto **DEBE** pasar el margen mínimo para publicarse, y un anuncio **DEBE** apagarse si supera el CPA máximo.
- *Se comprueba:* el sistema bloquea la publicación y avisa del anuncio.

### V. Un solo lugar manda
- El hub es la única fuente de verdad de productos, stock, pedidos y plata. Los canales son copias.
- **NO DEBE** publicarse más stock del que tiene el proveedor.
- *Se comprueba:* ningún dato se corrige a mano en dos sitios.

### VI. Construir lo que nos diferencia, comprar lo demás
- Se construye el hub. Se contratan pagos, envíos, factura, mensajería e IA.
- **NO DEBE** guardarse ni pedirse un número de tarjeta.
- *Se comprueba:* cada cosa que se construye explica por qué no se compra.

### VII. Costo fijo bajo
- El software **NO DEBERÍA** costar más de USD 70 al mes mientras el negocio no gane plata.
- *Se comprueba:* el resumen mensual muestra el gasto.

### VIII. Nada se pierde y todo deja rastro
- Todo aviso de una plataforma **DEBE** guardarse antes de procesarse, procesarse una sola vez y poder repetirse.
- Toda acción, de una persona o del sistema, **DEBE** quedar registrada.
- *Se comprueba:* si un aviso llega dos veces, el resultado es el mismo.

### IX. Todo lo automático tiene tope, alarma e interruptor
- *Se comprueba:* cada automatización se apaga con un clic, y hay un botón que las apaga todas.

### X. Los datos del cliente se cuidan
- Solo se guarda lo necesario, con autorización, y se borra si el cliente lo pide.
- Contraseñas y llaves **NO DEBEN** estar en el código ni en un chat.
- *Se comprueba:* hay un registro de autorizaciones y una revisión de secretos en cada cambio.

### XI. Los datos llevan fuente
- Tarifas, leyes y comisiones **DEBEN** tener fuente y fecha, o la marca ⚠️. En el sistema son configuración, no código.

### XII. La spec manda
- Primero se cambia [spec.md](specs/001-hub-omnicanal/spec.md), después el código.

### XIII. Por módulos
- Cada capacidad (catálogo, carrito, envíos, pedidos, inventario, equipo, legal, SEO, medición) **DEBE** vivir en su propia carpeta, con su parte del servidor y sus pruebas, y entrar por sus puertas. Así se cambia, se apaga o se lleva a otra tienda sin romper lo demás.
- Desde fuera, a un módulo **NO DEBE** entrarse sino por una de sus puertas, y entre módulos **NO DEBE** haber ciclos.
- Un módulo **NO DEBE** escribir en su código lo propio de una tienda (productos, precios, contacto, marca, reglas como el pedido mínimo): lo lee de la ficha. Es el principio XI llevado al código.
- La lógica **DEBE** ser la misma en la página, el panel y el servidor: un solo archivo, no tres copias.
- En el servidor, cada módulo **DEBE** separar tres capas, y cada una solo llama a la de abajo: la **ruta** habla con el navegador, el **servicio** hace el caso de uso y el **repositorio** habla con la base.
- Cada tabla **DEBE** tener un solo módulo dueño. Los demás le piden los datos por su puerta.
- *Se comprueba:* una prueba que corre con todas las demás revisa los imports, los ciclos, las capas, el dueño de cada tabla y los datos de la tienda en el código común. Lo que todavía no cumple queda escrito como pendiente en esa prueba, no escondido.

### XIV. Buenas prácticas que se comprueban
Una buena práctica que nadie revisa se olvida. Estas **DEBEN** tener una prueba o una configuración que las vigile:

- **Permisos a la vista.** Cada ruta del panel declara quién puede usarla, y eso se revisa en un solo lugar, antes de llegar a la ruta. Una ruta sin permiso declarado no pasa las pruebas.
- **Todo o nada.** Lo que debe pasar junto se guarda en un solo lote de la base. Las garantías que importan (no vender lo que no hay, no repetir) las da la base, no solo el código.
- **Los errores esperados son respuestas, no sustos.** Un servicio devuelve `{ error, estado }` con un texto que entiende una persona.
- **Tipos en todo el código,** también en el servidor, con el modo estricto.
- **Piezas cortas:** 60 líneas por función en el servidor y 300 por pantalla. Si una pasa, se anota por qué.
- **Cada caso de uso del servidor tiene su prueba,** contra una base local con las migraciones de verdad y con datos inventados.
- **Mover código no cambia lo que hace.** Antes de reordenar se graba cómo responde el sistema; después debe responder igual. Un error que aparezca en el camino se arregla aparte, con su prueba.
- **Versiones fijas** de las herramientas con las que se prueba y se publica.
- **Nada de más.** Una capa, una interfaz o una dependencia que no se necesita hoy **NO DEBE** agregarse.
- *Se comprueba:* `npm test` corre las pruebas de la lógica, del servidor y de la arquitectura, y `npm run build` revisa los tipos. No se publica si algo falla.

## Carpetas

Es un **monolito modular**: un solo programa y una sola base, divididos por dentro en módulos con fronteras claras. Es lo que conviene a un negocio pequeño: un solo despliegue, costo bajo y pocas piezas que cuidar.

```
apps/<tienda>/
  src/
    negocio.ts  data/  content/      1. LA FICHA: lo propio de la tienda
    modulos/<módulo>/                2. LOS MÓDULOS: una carpeta por capacidad
      index.ts                          puerta: lógica pura, corre en todas partes
      navegador.ts                      puerta: solo en el navegador
      astro.ts                          puerta: solo al construir el sitio
      servidor.ts                       puerta: solo en el servidor
      servidor/
        rutas.ts                        HTTP: lee la petición y arma la respuesta
        servicio.ts                     casos de uso
        repositorio.ts                  la base y los archivos guardados
      datos/                            datos de solo lectura
      *.test.ts                         las pruebas, al lado de lo que prueban
    pages/ layouts/ components/      3. LAS SUPERFICIES: lo que ve el cliente y el panel
    scripts/ styles/ assets/
  worker/                            3. LAS SUPERFICIES: el servidor. Solo une los módulos
  migrations/                        las tablas, numeradas. Solo se agregan; una ya aplicada no se edita
  pruebas/                           de punta a punta: compra, panel, permisos, limpieza
  herramientas/                      programas de mantenimiento; no salen en el sitio
  public/                            archivos que se publican tal cual
```

**Las tres capas de la tienda.** Cada una solo usa la de abajo:

| Capa | Qué va | Qué no |
|---|---|---|
| 1. La ficha | Datos del negocio, tarifas, productos, textos | Lógica. De los módulos solo toma tipos |
| 2. Los módulos | Las reglas y los casos de uso | Datos de la tienda, páginas, estilos |
| 3. Las superficies | Lo que se ve, y el programa que une todo | Reglas de negocio |

**Las puertas de un módulo.** Desde fuera se entra solo por estas:

| Puerta | Dónde corre | Qué cuida |
|---|---|---|
| `index.ts` | En todas partes | No arrastra Astro, React, nanostores ni el servidor |
| `navegador.ts` | Solo en el navegador | Lo que se recuerda entre páginas |
| `astro.ts` | Solo al construir el sitio | Lo que lee `src/content` |
| `servidor.ts` | Solo en el servidor | Nunca llega al navegador |
| `datos/` | Donde se pidan | Datos de solo lectura, como los municipios |

**Las capas del servidor,** dentro de cada módulo:

| Capa | Qué hace | Qué no hace |
|---|---|---|
| `rutas.ts` | Lee la petición, llama al servicio y arma la respuesta | Ni reglas de negocio ni SQL |
| `servicio.ts` | El caso de uso completo: crear un pedido, confirmar, devolver | No conoce `Request` ni `Response`, ni escribe SQL |
| `repositorio.ts` | El único que habla con la base y los archivos guardados | No decide nada |

- Un módulo crea solo los archivos que necesita.
- Si un módulo tiene varios temas, cada tema lleva su carpeta dentro de `servidor/`, con las mismas tres capas.
- Si una consulta necesita juntar tablas de dos módulos, la excepción se escribe en la prueba de arquitectura, con su razón.
- Lo que solo tiene sentido en un diseño (una escena, un mapa dibujado) vive junto al componente que lo usa, no en `src/modulos`.

**Los patrones que se usan, y para qué:**

| Patrón | Dónde | Para qué |
|---|---|---|
| Repositorio | `repositorio.ts` de cada módulo | Cambiar una tabla sin buscar por todo el código |
| Tabla de rutas | `rutas.ts` y el servidor | Permisos y límites en un solo lugar |
| Máquina de estados | Los pedidos | Un pedido no se salta pasos ni vuelve atrás |
| Estrategia | Las formas de envío | Agregar una sin tocar las demás |
| Solo se agregan filas | Inventario, autorizaciones, actividad | Nada se borra por error y todo se puede explicar |
| Idempotencia | Pedidos, solicitudes, avisos de plataformas | Repetir un envío no duplica |

## Límites fijos

| Tema | Regla |
|---|---|
| Moneda | Pesos colombianos, en números enteros |
| Hora | Se guarda en UTC y se muestra en hora de Colombia |
| Idioma | Español, para ti y para el cliente |
| Uso | Todo se puede hacer desde el celular |
| Gasto | Cada servicio que cobra por uso tiene un tope mensual |

## Cómo se trabaja

1. **Cambio en la spec** → 2. **plan** → 3. **tareas** → 4. **código con pruebas** → 5. **apagado por defecto, se prende cuando lo apruebas**.

**Antes de dar algo por terminado:**

- [ ] Cumple el criterio de la tarea y tiene prueba.
- [ ] Respeta las carpetas y las capas: pasa la prueba de arquitectura.
- [ ] Si agrega una ruta, declara quién puede usarla y tiene su prueba.
- [ ] Si falla, avisa; si se repite, no duplica.
- [ ] Se puede apagar.
- [ ] No deja secretos ni datos de clientes en el código o en los registros.
- [ ] Se usó en el celular.

## Cómo se cambia esta constitución

La cambias tú. Cada cambio sube la versión: **mayor** si se quita o contradice un principio, **menor** si se agrega uno, **parche** si solo se aclara. La revisión contra estos principios está en [plan.md](specs/001-hub-omnicanal/plan.md#3-revisión-contra-la-constitución).
