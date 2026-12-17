import { NumberField } from '@base-ui/react/number-field';
import { Minus, Plus } from 'lucide-react';
import { MAXIMO } from '../../lib/carrito';

interface Props {
  valor: number;
  nombre: string;
  alCambiar: (valor: number) => void;
}

const boton =
  'flex size-11 items-center justify-center bg-secondary transition-colors hover:bg-foreground hover:text-background data-disabled:opacity-40';

/** Menos, número, más. Bajar de 1 quita el producto. */
export default function Cantidad({ valor, nombre, alCambiar }: Props) {
  return (
    <NumberField.Root value={valor} min={0} max={MAXIMO} onValueChange={(v) => v !== null && alCambiar(v)}>
      <NumberField.Group className="flex items-center">
        <NumberField.Decrement className={boton} aria-label={`Quitar uno: ${nombre}`}>
          <Minus size={18} aria-hidden="true" />
        </NumberField.Decrement>
        <NumberField.Input
          className="h-11 w-11 bg-transparent text-center font-semibold"
          aria-label={`Cantidad de ${nombre}`}
        />
        <NumberField.Increment className={boton} aria-label={`Agregar uno: ${nombre}`}>
          <Plus size={18} aria-hidden="true" />
        </NumberField.Increment>
      </NumberField.Group>
    </NumberField.Root>
  );
}
