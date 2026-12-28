/**
 * El ícono de Instagram: el cuadro redondeado con la lente y el punto del flash. Toma el color del texto.
 * Sirve en las páginas de Astro y en las islas de React.
 */
export default function IconoInstagram({ className = 'size-[1.25em] shrink-0' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true" focusable="false">
      <rect x="2.5" y="2.5" width="19" height="19" rx="5.5" />
      <circle cx="12" cy="12" r="4.25" />
      <circle cx="17.4" cy="6.6" r="0.9" fill="currentColor" stroke="none" />
    </svg>
  );
}
