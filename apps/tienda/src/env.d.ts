import 'astro';

declare module 'astro' {
  interface AstroClientDirectives {
    'client:calma'?: boolean; // src/directivas/calma.ts
  }
}
