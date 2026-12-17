// @ts-check
import { defineConfig, fontProviders } from 'astro/config';
import react from '@astrojs/react';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';
import { negocio } from './src/negocio.ts';

const { googleTagManager, cloudflare } = negocio.medicion;

// Lo que cada herramienta de medición necesita cargar. Si no la usas, no se le abre la puerta.
const scripts = [
  ...(googleTagManager ? ['https://www.googletagmanager.com', 'https://connect.facebook.net'] : []),
  ...(cloudflare ? ['https://static.cloudflareinsights.com'] : []),
];
const conexiones = [
  ...(googleTagManager
    ? ['https://www.googletagmanager.com', 'https://*.google-analytics.com', 'https://www.facebook.com']
    : []),
  ...(cloudflare ? ['https://cloudflareinsights.com'] : []),
];

/** Agrega `client:calma`: el carrito espera a que la página se vea. */
const calma = {
  name: 'calma',
  hooks: {
    /** @param {import('astro').HookParameters<'astro:config:setup'>} p */
    'astro:config:setup': ({ addClientDirective }) =>
      addClientDirective({ name: 'calma', entrypoint: './src/directivas/calma.ts' }),
  },
};

export default defineConfig({
  site: negocio.dominio,
  build: { inlineStylesheets: 'always' }, // los estilos llegan con la página: se ve antes
  trailingSlash: 'always',
  prefetch: { defaultStrategy: 'hover' },
  integrations: [react(), calma, sitemap({ filter: (pagina) => !pagina.includes('/pedido/') })],
  vite: { plugins: [tailwindcss()] },
  markdown: { syntaxHighlight: false }, // aquí no se muestra código
  fonts: [
    {
      provider: fontProviders.google(),
      name: 'Schibsted Grotesk',
      cssVariable: '--fuente',
      weights: ['400 800'],
      styles: ['normal'],
      subsets: ['latin'],
      fallbacks: ['Helvetica Neue', 'Arial', 'sans-serif'],
    },
  ],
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
