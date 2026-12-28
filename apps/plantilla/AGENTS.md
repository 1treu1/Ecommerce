# Guía para la IA que trabaje en la plantilla

Esta carpeta es la plantilla de las tiendas: lo que cambies aquí lo traen todas, con `npm run comparar` (desde la raíz de Ecommerce). No es una tienda y no se publica. Cada tienda trae su propia guía, `CLAUDE.md`, que escribe el generador (`herramientas/nueva-tienda/modelos/CLAUDE.md`).

Antes de escribir código, lee «Las carpetas» y «Las reglas» en `README.md`. Las reglas de fondo están en `../../02-constitucion.md`, principios XIII y XIV.

## Dónde va cada cosa

| Qué vas a agregar                                    | Dónde                                                                 |
| ---------------------------------------------------- | --------------------------------------------------------------------- |
| Un dato o un texto de esta tienda o de sus productos | La ficha: `src/negocio.ts`, `src/data/`, `src/content/`               |
| Una regla que usan la página, el panel y el servidor | `src/modulos/<módulo>/`, y se publica en su `index.ts`                |
| Una consulta a la base                               | El `repositorio.ts` del módulo dueño de la tabla                      |
| Un caso de uso del servidor                          | `servicio.ts`: devuelve datos o `problema('texto', estado)`           |
| Una dirección nueva                                  | `rutas.ts` del módulo, con su permiso si es del panel                 |
| Una pantalla del panel                               | `src/components/admin/<pestaña>/`, en piezas de menos de 300 líneas   |
| Una tabla o una columna                              | Una migración nueva en `migrations/`. Las que ya existen no se editan |

`worker/` solo une los módulos. No lleva lógica.

## Lo que no se hace

- No publiques esta carpeta: `npm run publicar` y `wrangler deploy` son para las tiendas.
- No pongas datos de una tienda de verdad en la de muestra (`pruebas/ficha/`, `src/content/productos/`): todo ahí es inventado, y las pruebas de todas las tiendas la usan.
- No nombres ninguna tienda, sus productos ni su lugar en el código común. Léelo de la ficha.
- No importes un archivo interno de otro módulo. Entra por su puerta: `index`, `navegador`, `astro`, `servidor` o `datos/`.
- No cambies la prueba de arquitectura para que pase. Mueve el código.
- No cambies el texto, el orden de los campos ni el secreto con que se sellan las autorizaciones: las guardadas dejarían de cuadrar.
- No leas ni imprimas `.dev.vars` ni `CLAVE-ADMIN.txt`. Las pruebas usan secretos inventados.
- No corras Prettier sobre todo el proyecto. El formato está en `.prettierrc.json` y se aplica a lo que tocas. Hay archivos con finales de línea CRLF: no los conviertas de paso.
- No publiques, no hagas commits ni cambies precios o inventario en vivo sin que te lo pidan.
- No inventes testimonios, permisos, números del INVIMA ni beneficios para la salud.

## Cómo se comprueba

```
npm test         la lógica, el servidor en una base local y la arquitectura
npm run build    los tipos (también los del Worker) y las páginas
```

- Cada caso de uso del servidor tiene su prueba en `pruebas/`, y cada ruta del panel, su fila en `pruebas/permisos.test.ts`.
- Si solo mueves código, graba antes y después y compara. El comando está en «Las pruebas», en el README.
- Un error que encuentres en el camino se arregla aparte, con su prueba.

## El servidor de desarrollo de Astro

Para dejarlo corriendo en segundo plano:

```
astro dev --background
```

Se maneja con `astro dev stop`, `astro dev status` y `astro dev logs`.

## Documentación de Astro

Está en https://docs.astro.build

Consulta estas guías antes de trabajar en su tema:

- [Adding pages, dynamic routes, or middleware](https://docs.astro.build/en/guides/routing/)
- [Working with Astro components](https://docs.astro.build/en/basics/astro-components/)
- [Using React, Vue, Svelte, or other framework components](https://docs.astro.build/en/guides/framework-components/)
- [Adding or managing content](https://docs.astro.build/en/guides/content-collections/)
- [Adding styles or using Tailwind](https://docs.astro.build/en/guides/styling/)
- [Supporting multiple languages](https://docs.astro.build/en/guides/internationalization/)
