// @ts-check
import { defineConfig, fontProviders } from 'astro/config';
import react from '@astrojs/react';
import tailwindcss from '@tailwindcss/vite';
import { alTerminar } from './herramientas/construir.mjs';
import { palabrasDe } from './herramientas/revisar-diseno.mjs';
import { negocio as muestra } from './pruebas/ficha/negocio.ts';
import { marca } from './src/data/marca.ts';
import { sitio } from './src/modulos/seo/index.ts';
import { negocio } from './src/negocio.ts';

// Lo que cada herramienta de medición necesita cargar. Si no la usas, no se le abre la puerta.
// Google Tag Manager solo con los anuncios encendidos (negocio.modulos.anuncios): trae su aviso de cookies.
const anuncios = negocio.modulos.anuncios && !!negocio.medicion.googleTagManager;
const { cloudflare } = negocio.medicion;
const scripts = [
  ...(anuncios ? ['https://www.googletagmanager.com', 'https://connect.facebook.net'] : []),
  ...(cloudflare ? ['https://static.cloudflareinsights.com'] : []),
];
const conexiones = [
  ...(anuncios ? ['https://www.googletagmanager.com', 'https://*.google-analytics.com', 'https://www.facebook.com'] : []),
  ...(cloudflare ? ['https://cloudflareinsights.com'] : []),
];

/** Agrega `client:calma`: el carrito espera a que la página se vea. */
const calma = {
  name: 'calma',
  hooks: {
    /** @param {import('astro').HookParameters<'astro:config:setup'>} p */
    'astro:config:setup': ({ addClientDirective }) => addClientDirective({ name: 'calma', entrypoint: './src/directivas/calma.ts' }),
  },
};

/** Una letra de la marca (src/data/marca.ts), de Google Fonts. */
const letra = (/** @type {typeof marca.letras.titulo} */ l, /** @type {string} */ cssVariable) => ({
  provider: fontProviders.google(),
  name: l.nombre,
  cssVariable,
  weights: /** @type {[string | number, ...(string | number)[]]} */ (l.pesos), // la ficha exige al menos uno
  styles: /** @type {['normal']} */ (['normal']),
  subsets: /** @type {[string, ...string[]]} */ (['latin']),
  fallbacks: l.respaldo,
});

export default defineConfig({
  // Los ensayos pueden compartir node_modules, nunca la colección de productos.
  cacheDir: './.astro/cache',
  site: sitio(negocio),
  build: { inlineStylesheets: 'always' }, // los estilos llegan con la página: se ve antes
  trailingSlash: 'always',
  prefetch: { defaultStrategy: 'hover' },
  integrations: [
    react(),
    calma,
    // Una tienda de verdad no nombra a la de muestra (la plantilla es la de muestra).
    alTerminar({ sitio: sitio(negocio), abierta: negocio.estado === 'abierta', otraTienda: negocio.slug === muestra.slug ? [] : palabrasDe(muestra) }),
  ],
  vite: { cacheDir: '.astro/vite', plugins: [tailwindcss()] },
  markdown: { syntaxHighlight: false }, // aquí no se muestra código
  fonts: [letra(marca.letras.titulo, '--fuente-titulo'), letra(marca.letras.texto, '--fuente-texto')],
  security: {
    csp: {
      directives: [
        "default-src 'self'",
        "img-src 'self' data: https:",
        "font-src 'self'",
        `connect-src 'self' ${conexiones.join(' ')}`,
        "base-uri 'self'",
        "form-action 'self'",
        "object-src 'none'",
      ],
      styleDirective: { resources: ["'self'", "'unsafe-inline'"] },
      scriptDirective: { resources: ["'self'", ...scripts] },
    },
  },
});
