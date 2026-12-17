import { useId, useState } from 'react';
import { Radio } from '@base-ui/react/radio';
import { RadioGroup } from '@base-ui/react/radio-group';
import { $abierto, $carrito } from '../../lib/estado';
import { agregar, ahorro, type ProductoCatalogo } from '../../lib/carrito';
import { cop } from '../../lib/dinero';
import { medir } from '../../lib/medir';

interface Props {
  producto: ProductoCatalogo;
  nombres: string[]; // cómo se llama cada pack: "1 caja", "6 cajas"
}

export default function ElegirPack({ producto, nombres }: Props) {
  const { packs } = producto;
  const [unidades, setUnidades] = useState(packs[0].unidades);
  const titulo = useId();
  const pack = packs.find((p) => p.unidades === unidades)!;

  if (!producto.disponible) {
    return (
      <button type="button" className="boton w-full" disabled>
        Agotado por ahora
      </button>
    );
  }

  const alCarrito = () => {
    const { slug, nombre, foto, fondo } = producto;
    $carrito.set(agregar($carrito.get(), { slug, nombre, foto, fondo, unidades, cantidad: 1, precio: pack.precio }));
    $abierto.set(true);
    medir('add_to_cart', pack.precio);
  };

  return (
    <div className="flex flex-col gap-4">
      {packs.length === 1 && <p className="text-titulo leading-none font-extrabold tracking-[-0.04em]">{cop(pack.precio)}</p>}
      {packs.length > 1 && (
        <RadioGroup value={unidades} onValueChange={(v) => setUnidades(v as number)} aria-labelledby={titulo} className="flex flex-col gap-2">
          <p id={titulo} className="font-semibold">
            ¿Cuánto llevas?
          </p>
          {packs.map((p, i) => {
            const ahorras = ahorro(packs, p);
            return (
              <label
                key={p.unidades}
                className="flex min-h-16 items-center gap-4 bg-card px-4 py-3 transition-colors duration-200 has-data-checked:bg-foreground has-data-checked:text-background"
              >
                <Radio.Root
                  value={p.unidades}
                  className="flex size-6 shrink-0 items-center justify-center rounded-full border-2 border-muted-foreground bg-card data-checked:border-accent data-checked:bg-accent"
                >
                  <Radio.Indicator className="size-2.5 rounded-full bg-foreground" />
                </Radio.Root>
                <span className="flex-1 leading-tight">
                  <span className="font-semibold">{nombres[i]}</span>
                  {ahorras > 0 && <span className="block text-chico">Ahorras {cop(ahorras)}</span>}
                </span>
                <span className="font-semibold">{cop(p.precio)}</span>
              </label>
            );
          })}
        </RadioGroup>
      )}
      <button type="button" onClick={alCarrito} className="boton w-full">
        Agregar al carrito por {cop(pack.precio)}
      </button>
    </div>
  );
}
