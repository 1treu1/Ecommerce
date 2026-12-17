# Prompt mejorado: la tienda como plantilla, ejercicio con camu camu

> Tres partes: tu prompt original, qué le cambié y por qué, y el prompt final para copiar y pegar.
> Antes de escribirlo revisé las dos tiendas: la plantilla (`apps/tienda`) y el proyecto `D:\EPM\proyectos\camucamu`, solo leyendo. Lo que encontré está en el mismo prompt, para que quien lo ejecute no tenga que adivinar.

---

## 1. Tu prompt original

> Hagamos un ejercicio: me gusta el diseño de la página, es como toda una exploración. Me gustaría que para este ejemplo este front lo viéramos como una plantilla. Entonces te propongo que montemos este e-commerce para vender un fruto que se llama camu camu. Analiza el producto en este proyecto: `D:\EPM\proyectos\camucamu`. Y adaptemos esta "plantilla que hiciste" para montar aquí este producto, y que se vea así, súper profesional como hiciste, pero adaptado a este producto amazónico.

## 2. Qué cambié y por qué

| Problema | Cambio |
|---|---|
| "Me gusta el diseño, es una exploración" no dice **qué** hay que conservar. Quien lo ejecute puede copiar los colores y perder la idea, o al revés. | Separé lo que es la plantilla (el recorrido por una escena dibujada, sección por sección) de lo que es de Cuarto Útil (la casa, los cuartos, la puerta azul, la contraentrega). Y propuse el cambio: **la casa se vuelve el río**. |
| "Analiza el producto" es abierto. El proyecto ya tiene productos, precios, envíos, marca, dibujos y fotos. | Listé qué leer, qué no leer (claves y datos privados) y qué datos ya están decididos allá. |
| Camu camu no se vende como un organizador: la pulpa va congelada, el vino es solo para mayores de 18 y nada de esto sale de Bogotá en dos días. | Agregué las reglas del producto: cadena de frío, mayoría de edad, rutas desde Puerto Leguízamo y lo que la ley no deja decir. |
| "Súper profesional" no se puede comprobar. | Lo convertí en criterios que se miden: inspector de diseño, fotos reales, velocidad y una compra completa de prueba. |
| No dice dónde vive la tienda nueva. Hay dos riesgos: dañar Cuarto Útil, que ya está publicada, o pisar el proyecto camucamu, que es de una asociación real con su propia tienda. | Va en `apps/camucamu`, copiada de la plantilla. Los otros dos proyectos no se tocan. |
| "Ver el front como plantilla" puede llevar a reescribir todo como un sistema de temas antes de tiempo. | Con dos tiendas basta con **anotar las costuras**: qué archivo cambia de una marca a otra. Separar un paquete compartido queda para cuando haya una tercera. |
| No dice si se publica ni si recibe pedidos. | Queda en modo de prueba y sin publicar. Publicar es otra orden. |

### Qué encontré en los dos proyectos

- **La plantilla** (`apps/tienda`, Cuarto Útil): Astro 7 estático con islas de React. El inicio es una casa dibujada en corte que se recorre cuarto por cuarto (`src/components/casa`, `src/data/cuartos.ts`, `src/components/inicio/Cuarto.astro`). Cada cuarto tiene su color, sus productos dibujados adentro y fotos reales intercaladas. Arriba está la foto de una puerta azul de Bogotá con la frase gigante "pagas en la puerta". Lo que es de cada negocio vive en `src/negocio.ts` y en `src/content/productos`.
- **El proyecto camucamu** es la tienda de la **Asociación Productores Agrocamucamu**, de Puerto Leguízamo, Putumayo. Funciona en el servidor con Cloudflare (D1, R2 y un panel de administración), y su dominio configurado es `camucamu.1treu1.com`. Tiene:
  - **3 productos y 7 presentaciones** con precio (`migrations/0002_catalogo.sql`): pulpa congelada de 250 g, 500 g y 1 kg; vino artesanal de 125, 250 y 750 ml; y mermelada de 50 g.
  - **Envíos** desde un pueblo al que solo se llega por río o por avión: recoger en el pueblo, SATENA Carga, lancha más transportadora, Interrapidísimo y 4-72, con tarifas estimadas por zona y peso (`migrations/0003_envios.sql`). La lógica está en `src/modules/envios`, con pruebas, e incluye la regla de que la pulpa solo va por rutas que llegan antes de que se acabe el frío.
  - **Marca**: logo en `public/marca`, letras Rokkitt y Literata, colores vino, rosa y oliva, y dibujos propios del fruto, la maduración, la lancha, el termo, la botella, el frasco y el mapa (`public/dibujos`).
  - **Fotos**: el fruto, la pulpa, el vino y la mermelada salen del afiche y del catálogo de la asociación; el río Putumayo y la planta son de dominio público, de Wikimedia Commons, con crédito en el pie (`herramientas/fotos.mjs` dice el origen de cada una).
  - **Sus reglas** (`specs/mission.md`): no inventar testimonios, certificaciones, números de INVIMA ni beneficios para la salud, y acordar el pago por WhatsApp.

---

## 3. Prompt final (cópialo y pégalo)

```markdown
# Ejercicio: usar la tienda Cuarto Útil como plantilla para vender camu camu

## Contexto
Soy desarrollador en Colombia. En `D:\EPM\proyectos\Ecommerce\apps\tienda` está "Cuarto Útil", una tienda
que hiciste y que ya está publicada. Me gusta su diseño porque comprar se siente como una exploración.
Quiero comprobar que ese front sirve como plantilla: montarlo para otro producto muy distinto, el camu camu,
un fruto amazónico. Los datos reales del producto están en `D:\EPM\proyectos\camucamu`.
Escribe todo en español y en palabras simples. Los entregables de texto van en `.md`.

## Objetivo
Una tienda nueva en `apps/camucamu` que conserve la forma de explorar de la plantilla, cambie todo lo que
es de Cuarto Útil por lo que es del camu camu y de Puerto Leguízamo, y se vea igual de profesional.

## Límites (no se negocian)
1. `D:\EPM\proyectos\camucamu` es de solo lectura. No leas `.dev.vars`, `CLAVE-ADMIN.txt` ni `.wrangler/`.
   No cierres su servidor de desarrollo.
2. `apps/tienda` no cambia: sigue publicada en ecommer.1treu1.com. Copia; no la conviertas en un sistema de temas.
3. No publiques nada ni hagas commits. La tienda queda en modo de prueba: no recibe pedidos reales ni sale
   en Google.
4. Nada inventado: ni testimonios, ni certificaciones, ni números de INVIMA, ni beneficios para la salud.
   Si un dato no está en el proyecto camucamu, se marca "por confirmar con la asociación".
5. Una foto de archivo muestra el mundo del producto, nunca se presenta como producto de la asociación.
   Cada foto lleva su origen y su licencia.
6. Trabaja tú mismo, o con dos o tres subagentes como máximo. Nada de flujos con muchos agentes.

## Decisiones ya tomadas
Úsalas sin preguntar y anota en el informe cualquier otro supuesto.
- **Lugar**: `apps/camucamu`, copia de `apps/tienda` con el mismo stack (Astro estático, islas de React,
  Base UI, Tailwind 4, nanostores y GSAP).
- **Sin servidor**: nada de panel de administración ni base de datos. Productos y tarifas en archivos del
  repositorio. El panel, D1 y R2 se quedan en el proyecto camucamu.
- **Pago**: se acuerda por WhatsApp, como en el proyecto camucamu. No hay contraentrega, así que la promesa
  "pagas en la puerta" desaparece y se reemplaza por una que salga del producto.
- **Marca**: se respetan el logo, los colores y las letras del proyecto camucamu.

## Paso 1. Análisis del producto → `specs/002-camucamu/analisis-producto.md`
Lee en el proyecto camucamu: `specs/`, `migrations/`, `src/modules/` (sobre todo `envios`), `public/marca`,
`public/dibujos`, `src/assets/fotos`, `herramientas/fotos.mjs`, `insumos/` y las páginas de `src/pages`.
Escribe:
- **Inventario de lo que es solo de este producto**, entre 8 y 12 cosas: el nombre, el pueblo, el río,
  que del pueblo solo se sale por agua o por aire, la maduración del fruto de verde a vino, los termos de
  icopor, la lancha hasta Puerto Asís, la etiqueta del vino, etc.
- **Catálogo**: productos, presentaciones, precios, pesos y conservación.
- **Envíos**: servicios, zonas, tarifas (todas estimadas), días y la regla del frío.
- **Reglas legales del producto**, cada una con su fuente y "⚠️ por verificar" si no la confirmaste:
  - vino solo para mayores de 18, con las leyendas de la Ley 124 de 1994 y de la Ley 30 de 1986;
  - tornaguía para mover licor entre departamentos;
  - etiquetado de alimentos (Resolución 810 de 2021) y registro sanitario del INVIMA;
  - retracto de la Ley 1480 y sus excepciones para alimentos perecederos;
  - Meta no permite vender alcohol en sus catálogos: el vino no va en `catalogo.xml`.
- **Imágenes disponibles**: cada una con su origen, su licencia y para qué sirve.
- **Preguntas para la asociación**: temporada de cosecha, si hay pulpa todo el año, registros sanitarios
  y tiempos reales de envío.

## Paso 2. Especificación y plan → `specs/002-camucamu/spec.md` y `plan.md`
**Mapa de la plantilla a camu camu.** Es una propuesta de partida: si el inventario da una idea mejor,
cámbiala y explica por qué.

| Plantilla (Cuarto Útil) | Camu camu |
|---|---|
| La casa dibujada en corte | El río Putumayo en corte: la orilla que se inunda, el agua, el pueblo y el puerto |
| Cuatro cuartos con sus productos | Paradas del recorrido. Por ejemplo: la orilla (qué es el fruto), el congelador (pulpa), la bodega (vino) y la mesa (mermelada) |
| Foto de la puerta azul con "pagas en la puerta" | Foto real del río con una frase que salga del inventario |
| "Cómo llega" | El viaje: lancha y carretera, o avión, hasta el municipio del comprador |
| Packs de 1 o 2 unidades | Presentaciones por tamaño: 250 g, 500 g y 1 kg; 125, 250 y 750 ml; 50 g |
| Envío fijo y días por ciudad | Tarifa por servicio, zona y peso, con la regla del frío |
| Colores y letras de Cuarto Útil | Logo, colores y letras de la marca camu camu |

**Lo único interactivo**: el comprador escribe su municipio y ve la ruta desde Puerto Leguízamo, los días,
el precio de cada medio y si la pulpa llega congelada. Si no llega, se le dice y se le ofrece otra
opción. Lleva la lógica de `src/modules/envios` del proyecto camucamu como TypeScript puro, con sus
pruebas y con los datos en JSON. Debe funcionar en el celular con el pulgar, y sin JavaScript se ve
una tabla por zonas.

**Costuras de la plantilla** → `apps/camucamu/PLANTILLA.md`: la lista de archivos que cambian de una marca
a otra (`negocio.ts`, el esquema de productos, los datos de la escena, los dibujos, los colores, las
letras, los textos, las políticas y el catálogo para Meta) y de los que quedan iguales. Es lo que se
separaría el día que haya una tercera tienda.

**Cambios de código que hacen falta**
- Esquema de producto: `cuarto` pasa a `parada`; `packs` pasa a `presentaciones` (contenido, unidad,
  precio y peso); se agregan `conservacion` (congelado, seco o alcohol) y `soloMayores`.
- Carrito y mensaje de WhatsApp con presentación, medio de envío y costo del envío.
- El vino pide confirmar la mayoría de edad antes de agregarlo y muestra las leyendas legales.
- `pendientes()` también exige el registro sanitario de cada alimento antes de salir del modo de prueba.
- Políticas reescritas para alimentos y licor: envíos, cambios y retracto, y datos personales.

## Paso 3. Tareas → `specs/002-camucamu/tasks.md`
En orden, cada una con su forma de comprobarla.

## Paso 4. Construir
Usa la skill `design-taste-frontend` con `--keep palette,type`, porque la marca ya existe. Sigue la
plantilla: escena dibujada, un campo de color por parada, productos dibujados dentro de la escena y fotos
reales intercaladas. Lleva la idea a todas las secciones, también al pie, a las políticas y a la página
del pedido. Los textos van completos: qué es el fruto, a qué sabe (es muy ácido), cómo se prepara la
pulpa y cómo se guarda al recibirla.

## Paso 5. Verificar
- [ ] Alguien que no conoce el fruto entiende qué es y arma su pedido en menos de dos minutos.
- [ ] El comprador ve el costo y los días del envío a su municipio antes de pedir.
- [ ] La pulpa nunca se ofrece por una ruta que no llega congelada.
- [ ] El vino no se agrega sin confirmar la edad, muestra las leyendas y no sale en `catalogo.xml`.
- [ ] Ningún dato inventado. Cada foto con su crédito y ninguna foto de archivo presentada como producto.
- [ ] Inspector de la skill sin fallas en celular, tableta y computador; al menos cuatro fotos reales;
      ningún título de más de dos líneas.
- [ ] Velocidad igual o mejor que la plantilla, medida de la misma forma: inicio visible en 2 s o menos
      en un celular con 4G lenta. Lighthouse en celular de 95 o más.
- [ ] `npm test`, `astro check` y `npm run build` pasan. Pruebas nuevas para presentaciones, envíos,
      la regla del frío y la mayoría de edad.
- [ ] Una compra de prueba completa en celular y en computador, hasta abrir el mensaje de WhatsApp.
- [ ] `apps/tienda` sigue igual y sus pruebas pasan.

## Entregables
`specs/002-camucamu/` (análisis, spec, plan y tareas), `apps/camucamu/` con su `README.md` y su
`PLANTILLA.md`, capturas en tres anchos y un informe corto: qué se hizo, qué supuestos usaste,
qué falta confirmar con la asociación y qué datos de ejemplo hay que cambiar.
```
