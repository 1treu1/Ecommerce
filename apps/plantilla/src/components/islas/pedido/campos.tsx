// Los campos y las casillas del pedido, con su error o su ayuda bien amarrados para quien usa lector de pantalla.
import { useId, type ReactNode } from 'react';
import { Checkbox } from '@base-ui/react/checkbox';
import { Check } from 'lucide-react';

export function Campo({
  nombre,
  error,
  ayuda,
  children,
}: {
  nombre: string;
  error?: string;
  ayuda?: string;
  children: (p: { id: string; 'aria-invalid'?: true; 'aria-describedby'?: string }) => ReactNode;
}) {
  const id = useId();
  const nota = error ?? ayuda;
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="font-semibold">
        {nombre}
      </label>
      {children({ id, ...(error && { 'aria-invalid': true as const }), ...(nota && { 'aria-describedby': id + 'n' }) })}
      {nota && (
        <p id={id + 'n'} className={error ? 'text-chico font-semibold text-destructive' : 'text-chico'}>
          {nota}
        </p>
      )}
    </div>
  );
}

export function Casilla({ marcada, alCambiar, error, children }: { marcada: boolean; alCambiar: (v: boolean) => void; error?: string; children: ReactNode }) {
  return (
    <div>
      <label className="flex items-start gap-3 py-1 leading-snug">
        <Checkbox.Root
          checked={marcada}
          onCheckedChange={alCambiar}
          aria-invalid={error ? true : undefined}
          className="mt-0.5 flex size-6 shrink-0 items-center justify-center border-2 border-muted-foreground bg-card aria-invalid:border-destructive aria-invalid:bg-destructive/10 data-checked:border-primary data-checked:bg-primary data-checked:text-primary-foreground"
        >
          <Checkbox.Indicator className="flex">
            <Check size={18} strokeWidth={3} aria-hidden="true" />
          </Checkbox.Indicator>
        </Checkbox.Root>
        <span>{children}</span>
      </label>
      {error && <p className="pl-9 text-chico font-semibold text-destructive">{error}</p>}
    </div>
  );
}

/** El texto exacto de la casilla (el mismo que se guarda como prueba), con una frase hecha enlace. */
export function conEnlace(texto: string, frase: string, href: string): ReactNode {
  const i = texto.indexOf(frase);
  if (i < 0) return texto;
  return (
    <>
      {texto.slice(0, i)}
      <a className="enlace" href={href} target="_blank">
        {frase}
      </a>
      {texto.slice(i + frase.length)}
    </>
  );
}
