# Guía para la IA que trabaje en {{nombre}}

{{nombre}} salió de la plantilla de Ecommerce. La tienda está en `apps/{{slug}}/`, sus documentos en `documentos/` y las reglas de fondo en `02-constitucion.md` (principios XIII y XIV). Cómo se opera: [README.md](README.md). Los comandos de abajo se corren en `apps/{{slug}}/`.

## Los pasos, en orden

1. **La ficha.** Lo propio de la tienda está en `src/negocio.ts`, `src/data/` y `src/content/productos/`. Lo que falta sale en «Qué falta», en el panel y en [el cuestionario](documentos/cuestionario.md). Cada dato nuevo entra con su fuente en `expediente.fuentes`.
2. **El cuestionario.** Lo que el dueño tiene que dar. Mientras un dato falte, la página dice «por confirmar»: nunca se llena con algo inventado.
3. **El diseño.** La idea sale del producto, no solo de los colores: cambia la escena. Se tocan las páginas que ve el cliente, sus componentes sueltos y los estilos (abajo, «Dónde va cada cosa»), siempre con las piezas de `src/components/piezas/`, porque el servidor las lee.
4. **La revisión.** `npm test`, `npm run build` (revisa los tipos y el diseño) y `npm run probar-tienda` (un pedido con la ficha de esta tienda).
5. **Las capturas.** `npm run capturas`, a 360, 768 y 1440 px. Se miran antes de mostrarlas.
6. **Publicar.** Solo cuando el usuario lo pida: `npm run publicar`.

## Lo que no se escribe otra vez

El servidor, el panel, los pedidos, las cuentas, las PQR, las políticas y la limpieza ya están hechos en `src/modulos/`, `worker/` y `src/components/admin/`. Si la tienda no pide algo nuevo, no se toca nada de eso. Desde Ecommerce, `npm run comparar -- ../{{slug}}` dice si el núcleo sigue igual al de la plantilla.

Si hace falta algo nuevo que sirva para todas las tiendas, se hace primero en la plantilla, con su prueba, y se trae.

## Dónde va cada cosa

| Qué vas a agregar | Dónde |
|---|---|
| Un dato o un texto de la tienda o de sus productos | La ficha: `src/negocio.ts`, `src/data/`, `src/content/` |
| El diseño | `src/pages/index.astro`, `src/pages/producto/`, `src/pages/404.astro`, `src/pages/[nosotros].astro`, los componentes sueltos de `src/components/` y `src/styles/` |
| Una regla que usan la página, el panel y el servidor | `src/modulos/<módulo>/`, publicada en su `index.ts` |
| Una consulta a la base | El `repositorio.ts` del módulo dueño de la tabla |
| Un caso de uso del servidor | `servicio.ts`: devuelve datos o `problema('texto', estado)` |
| Una dirección nueva | `rutas.ts` del módulo, con su permiso si es del panel |
| Una pantalla del panel | `src/components/admin/<pestaña>/`, en piezas de menos de 300 líneas |
| Una tabla o una columna | Una migración nueva en `migrations/`. Las que ya existen no se editan |

`worker/` solo une los módulos: no lleva lógica. Un módulo no importa un archivo interno de otro: entra por su puerta (`index`, `navegador`, `astro`, `servidor` o `datos/`). La prueba de arquitectura lo revisa, y no se cambia para que pase: se mueve el código.

## Las reglas de la primera versión

Cada una salió de una corrección del usuario en otra tienda:

- **Color:** 60 % neutro, 30 % el oscuro de la marca y 10 % acento. El acento, solo en botones y enlaces.
- **WhatsApp:** verde, con su ícono y texto oscuro (con blanco no alcanza el contraste), y solo en la acción de escribir. Las redes van con ícono y enlace.
- **Fotos:** un solo componente de marco para toda foto puesta sobre la página. No se estiran con la cuadrícula ni pasan de su tamaño original. La ficha lleva sus fotos a la izquierda, manejadas desde el panel.
- **Compra:** todos los productos con el mismo selector de tamaño y contador. El carrito trae «Seguir comprando».
- **Pie:** en columnas, con título, logo pequeño y créditos en letra chica.
- **Composición:** lo que va en pareja se centra entre sí, sin columnas vacías. Al agregar una sección se miran también las vecinas. Lo que se cruza en una escena lleva colores distintos.
- **Textos:** mejorar la redacción no puede cambiar el dato. Cada cifra se compara con su fuente.
- **Foto de producto mala:** se limpia el fondo, se avisa en el pie y se pide el original.

## Las trampas

- **Windows.** En Git Bash, `MSYS_NO_PATHCONV=1` para las rutas que empiezan con `/`. Los parches con barras invertidas y los scripts con tildes van en un archivo: en un heredoc se dañan. Hay archivos con finales de línea CRLF: no los conviertas de paso.
- **Formato.** El de `.prettierrc.json`, solo en lo que tocas. Prettier sobre todo el proyecto reformatea archivos enteros.
- **Antes de mover mucho código,** un commit, o una copia sin los secretos. Si solo mueves código, graba las pruebas antes y después y compara.
- **Probar la prueba.** Una prueba que vigila una regla se comprueba metiendo una violación a propósito.
- **D1 acepta 100 valores por consulta.** Una lista que puede crecer va en una subconsulta, no en un `IN (?, ?, …)`.
- **Un cuerpo `null` también es JSON válido.** El cuerpo de una petición se lee con la función que siempre devuelve un objeto.
- **La hora y el azar.** Las pruebas que dependen de ellos los fijan con el banco de pruebas.
- **YAML.** En los `.md` de productos, un texto con comas va entre comillas.
- **`content-visibility`** necesita la altura real de cada sección; si no, el menú lleva a otro lugar.
- **En vivo no se ensucia.** Los pedidos y las PQR de prueba van con `prueba: true` y se borran al otro día. Nunca se escribe al WhatsApp real, no se cambian precios reales y el inventario en vivo solo se lee.
- **Publicar tiene orden.** Primero las migraciones en remoto y los secretos; después `npm run publicar`.
- **Una sola dirección.** El Worker manda `http` y `www` a la dirección segura y sin `www`. Lo que no debe salir en Google dice `noindex` y no se bloquea en `robots.txt`: bloqueado, Google no lee el `noindex`.
- **La red.** Si un dominio nuevo no abre, puede ser el DNS de la oficina: prueba con un DNS público o `curl --resolve`, con `--max-time`.
- **El plan gratis alcanza:** 100.000 peticiones al Worker y 100.000 filas escritas en D1 por día, y 10 GB en R2. Cada archivo de una página cuenta como una petición.

## Lo que no se hace

- No nombres la tienda, sus productos ni su lugar en el código común: léelo de la ficha.
- No cambies el texto, el orden de los campos ni el secreto con que se sellan las autorizaciones: las guardadas dejarían de cuadrar.
- No leas ni imprimas `.dev.vars` ni `CLAVE-ADMIN.txt`. Las pruebas usan secretos inventados.
- No publiques, no hagas commits ni cambies precios o inventario en vivo sin que te lo pidan. Un cambio que no se ve tampoco se publica por su cuenta.
- Nada inventado: ni testimonios, ni reseñas, ni certificaciones, ni permisos, ni números del INVIMA, ni beneficios para la salud.
- Una foto de archivo muestra el mundo del producto y nunca se presenta como producto de la tienda. Cada foto lleva su origen y su licencia ([documentos/imagenes.md](documentos/imagenes.md)).
- Nadie reconocible sale sin su permiso firmado; si es menor, firman los padres. Los originales con caras no se suben a servicios externos.
- Los textos legales son un punto de partida, no asesoría jurídica. Antes de pasar a «vendiendo», un abogado los lee ([documentos/matriz-legal.md](documentos/matriz-legal.md)).

## Cómo se comprueba

```
npm test              la lógica, el servidor en una base local y la arquitectura
npm run build         los tipos (también los del Worker), las páginas y el diseño
npm run probar-tienda un pedido con la ficha de esta tienda, a su ciudad y a otra
npm run cookies       cero cookies en la parte pública (con la tienda corriendo)
npm run capturas      las capturas a 360, 768 y 1440 px
```

Cada caso de uso del servidor tiene su prueba en `pruebas/`, y cada ruta del panel, su fila en `pruebas/permisos.test.ts`. Un error que encuentres en el camino se arregla aparte, con su prueba.

La documentación de Astro está en https://docs.astro.build: consulta la guía de su tema antes de tocar rutas, componentes, contenido o estilos.
