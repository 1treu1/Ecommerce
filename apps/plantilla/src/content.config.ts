// Los productos: un archivo .md por producto en src/content/productos. Su forma está en src/modulos/ficha/esquema.ts.
import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { esquemaProducto } from './modulos/ficha';

const productos = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/productos' }),
  schema: ({ image }) => esquemaProducto(image()),
});

export const collections = { productos };
