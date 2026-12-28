import { useEffect, useId, useState } from 'react';
import { useStore } from '@nanostores/react';
import { Checkbox } from '@base-ui/react/checkbox';
import { Radio } from '@base-ui/react/radio';
import { RadioGroup } from '@base-ui/react/radio-group';
import { Check } from 'lucide-react';
import { delAlcohol } from '../../data/textos';
import { $abierto, $carrito, $mayor } from '../../modulos/carrito/navegador';
import { agregar, ahorro, etiqueta, MAXIMO, type ProductoCatalogo } from '../../modulos/carrito';
import { cop } from '../../modulos/base';
import { medir } from '../../modulos/medicion/navegador';
import { useProductoVivo } from '../../modulos/catalogo/navegador';
import Cantidad from './Cantidad';

/**
 * Elegir el tamaño (o la talla) y cuántas, y agregarlo al carrito. Lo que lleva alcohol pide antes confirmar la mayoría de edad.
 * `oscuro`: va sobre un fondo oscuro, y el botón toma el color de acento para que se vea.
 * Los precios y lo agotado pueden haber cambiado en el panel después de publicar: se toman los de hoy.
 */
export default function ElegirPresentacion({ producto: dePagina, oscuro = false }: { producto: ProductoCatalogo; oscuro?: boolean }) {
  const producto = useProductoVivo(dePagina);
  const { presentaciones } = producto;
  const [elegida, setElegida] = useState(presentaciones[0].etiqueta);
  const [cuantas, setCuantas] = useState(1);
  const titulo = useId();
  // «¿De qué tamaño?» para gramos y mililitros; «¿Cuál quieres?» para tallas, juegos y unidades.
  const pregunta = presentaciones.every((x) => x.unidad !== 'unidad') ? '¿De qué tamaño?' : '¿Cuál quieres?';
  // Si la elegida se agotó, queda la primera que hay.
  const p = presentaciones.find((x) => x.etiqueta === elegida) ?? presentaciones[0];
  // Con inventario, no se puede pedir más de lo disponible (el Worker lo vuelve a revisar al guardar el pedido).
  const tope = Math.min(MAXIMO, p.maximo ?? MAXIMO);
  useEffect(() => {
    if (cuantas > tope) setCuantas(Math.max(1, tope));
  }, [cuantas, tope]);

  // Lo que el navegador recuerda solo se lee después de pintar, para que no cambie lo que mandó el servidor.
  const mayorGuardado = useStore($mayor);
  const [enNavegador, setEnNavegador] = useState(false);
  useEffect(() => setEnNavegador(true), []);
  const mayor = enNavegador && mayorGuardado;
  const bloqueado = producto.soloMayores && !mayor;

  if (!producto.disponible) {
    return (
      <button type="button" className="boton w-full" disabled data-producto={producto.slug}>
        Agotado por ahora
      </button>
    );
  }

  const alCarrito = () => {
    if (bloqueado) return;
    const { slug, nombre, foto, fondo, conservacion, soloMayores } = producto;
    $carrito.set(
      agregar($carrito.get(), {
        slug,
        nombre,
        foto,
        fondo,
        conservacion,
        soloMayores,
        presentacion: p.etiqueta,
        cantidad: cuantas,
        precio: p.precio,
        pesoGramos: p.pesoGramos,
      }),
    );
    $abierto.set(true);
    medir('add_to_cart', p.precio * cuantas);
  };

  return (
    <div className="flex flex-col gap-4" data-producto={producto.slug}>
      {presentaciones.length === 1 ? (
        <p className="text-titulo leading-none font-extrabold">
          {cop(p.precio)} <span className="block pt-2 text-guia font-semibold">{p.etiqueta}</span>
        </p>
      ) : (
        <RadioGroup value={p.etiqueta} onValueChange={(v) => setElegida(v as string)} aria-labelledby={titulo} className="flex flex-col gap-2">
          <p id={titulo} className="font-semibold">
            {pregunta}
          </p>
          {presentaciones.map((x) => {
            const ahorras = ahorro(presentaciones, x);
            return (
              <label
                key={x.etiqueta}
                className="flex min-h-16 items-center gap-4 bg-card px-4 py-3 text-card-foreground transition-colors duration-200 has-data-checked:bg-foreground has-data-checked:text-background"
              >
                <Radio.Root
                  value={x.etiqueta}
                  aria-label={`${x.etiqueta}, ${cop(x.precio)}`}
                  className="flex size-6 shrink-0 items-center justify-center rounded-full border-2 border-muted-foreground bg-card data-checked:border-accent data-checked:bg-accent"
                >
                  <Radio.Indicator className="size-2.5 rounded-full bg-foreground" />
                </Radio.Root>
                <span className="flex-1 leading-tight">
                  <span className="font-semibold">{x.etiqueta}</span>
                  {ahorras > 0 && <span className="block text-chico">Ahorras {cop(ahorras)} frente a la más pequeña</span>}
                  {x.pocas && <span className="block text-chico font-semibold">Últimas unidades</span>}
                </span>
                <span className="font-semibold">{cop(x.precio)}</span>
              </label>
            );
          })}
        </RadioGroup>
      )}

      {producto.soloMayores && (
        <label className="flex items-start gap-3 bg-card px-4 py-3 leading-snug text-card-foreground">
          <Checkbox.Root
            checked={mayor}
            onCheckedChange={(v) => $mayor.set(v)}
            aria-label="Tengo 18 años o más"
            className="mt-0.5 flex size-6 shrink-0 items-center justify-center border-2 border-muted-foreground bg-card data-checked:border-primary data-checked:bg-primary data-checked:text-primary-foreground"
          >
            <Checkbox.Indicator className="flex">
              <Check size={18} strokeWidth={3} aria-hidden="true" />
            </Checkbox.Indicator>
          </Checkbox.Root>
          <span>
            <span className="font-semibold">Tengo 18 años o más.</span>
            <span className="block text-chico">{delAlcohol.paraAgregarlo}</span>
          </span>
        </label>
      )}

      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <p className="font-semibold">Cantidad</p>
        <div className="flex items-center gap-3">
          {cuantas > 1 && p.etiqueta === etiqueta(p.contenido, p.unidad) && <span className="text-chico">Son {etiqueta(p.contenido * cuantas, p.unidad)}</span>}
          <Cantidad valor={cuantas} minimo={1} maximo={tope} nombre={`${producto.nombre}, ${p.etiqueta}`} alCambiar={setCuantas} />
        </div>
      </div>
      {p.maximo !== undefined && cuantas >= p.maximo && p.maximo < MAXIMO && (
        <p className="text-chico" role="status">
          Por ahora tenemos hasta {p.maximo} de {p.etiqueta}.
        </p>
      )}
      {presentaciones.length === 1 && p.pocas && <p className="text-chico font-semibold">Últimas unidades</p>}

      <button type="button" onClick={alCarrito} className={`boton w-full ${oscuro ? 'boton-acento' : ''}`} disabled={bloqueado}>
        {bloqueado ? 'Confirma tu edad para agregarlo' : `Agregar ${cuantas > 1 ? `${cuantas} × ` : ''}${p.etiqueta} por ${cop(p.precio * cuantas)}`}
      </button>
    </div>
  );
}
