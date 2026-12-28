import { NumberField } from '@base-ui/react/number-field';
import { Minus, Plus } from 'lucide-react';
import { MAXIMO } from '../../modulos/carrito';

interface Props {
  valor: number;
  nombre: string;
  /** En el carrito es 0: bajar de 1 quita el producto. Al escoger, es 1. */
  minimo?: number;
  /** Lo disponible, si el inventario controla la presentación. Sin esto, el tope general del carrito. */
  maximo?: number;
  alCambiar: (valor: number) => void;
}

const boton = 'flex size-11 items-center justify-center bg-secondary transition-colors hover:bg-foreground hover:text-background data-disabled:opacity-40';

/** Menos, número, más. También se puede escribir el número. */
export default function Cantidad({ valor, nombre, alCambiar, minimo = 0, maximo = MAXIMO }: Props) {
  return (
    <NumberField.Root value={valor} min={minimo} max={Math.min(maximo, MAXIMO)} onValueChange={(v) => v !== null && alCambiar(v)}>
      <NumberField.Group className="flex items-center">
        <NumberField.Decrement className={boton} aria-label={`Quitar uno: ${nombre}`}>
          <Minus size={18} aria-hidden="true" />
        </NumberField.Decrement>
        <NumberField.Input className="h-11 w-14 bg-transparent text-center font-semibold" aria-label={`Cantidad de ${nombre}`} />
        <NumberField.Increment className={boton} aria-label={`Agregar uno: ${nombre}`}>
          <Plus size={18} aria-hidden="true" />
        </NumberField.Increment>
      </NumberField.Group>
    </NumberField.Root>
  );
}
