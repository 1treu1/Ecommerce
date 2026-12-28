import { Radio } from '@base-ui/react/radio';
import { RadioGroup } from '@base-ui/react/radio-group';
import { delEnvio, delFrio } from '../../data/textos';
import { cop, calendario, enPalabras, hoyEnColombia } from '../../modulos/base';
import { textoDias, type Cotizacion, type Opcion } from '../../modulos/envios';

/** "Llega entre el lunes 14 y el martes 15 de diciembre" */
function cuando(o: Opcion): string {
  if (o.diasMax <= 0) return 'Cuando acordemos por WhatsApp';
  const { desde, hasta } = calendario(hoyEnColombia(), [o.diasMin, o.diasMax]);
  if (o.diasMin === o.diasMax) return `Llega el ${enPalabras(hasta)}`;
  return `Llega entre el ${enPalabras(desde)} y el ${enPalabras(hasta)}`.replace(/ de (\S+) y el (.*) de \1$/, ' y el $2 de $1');
}

function Detalle({ o }: { o: Opcion }) {
  return (
    <span className="flex flex-1 flex-col gap-1 leading-snug">
      <span className="flex items-baseline justify-between gap-4">
        <span className="font-semibold">{o.empresa}</span>
        <span className="font-semibold whitespace-nowrap">{o.total ? cop(o.total) : 'Gratis'}</span>
      </span>
      <span>{o.entrega}.</span>
      <span className="text-chico">
        {o.diasMax > 0 ? `${textoDias(o)} hábiles. ` : ''}
        {cuando(o)}.{o.termos > 0 && ` Incluye ${delFrio.empaque(o.termos)} (${cop(o.empaque)}).`}
      </span>
    </span>
  );
}

interface Props {
  cotizacion: Cotizacion;
  congelado: boolean;
  elegida?: string | null;
  alElegir?: (id: string) => void;
  nombre?: string;
}

/** Cómo puede viajar el pedido, de la forma más barata a la más cara, y lo que no se ofrece y por qué. */
export default function Opciones({ cotizacion, congelado, elegida, alElegir, nombre = 'Cómo te llega' }: Props) {
  const { opciones, descartadas, destino } = cotizacion;
  // Si no hay cómo, se dice por qué: lo congelado no aguanta el viaje, o no hay envíos a ese municipio.
  const porElFrio = congelado && descartadas.length > 0;

  return (
    <div className="flex flex-col gap-4">
      {opciones.length === 0 ? (
        <div role="status" className="bg-accent p-4 text-accent-foreground">
          <p className="font-semibold">{porElFrio ? delFrio.noLlega(destino.nombre) : delEnvio.noLlega(destino.nombre)}</p>
          <p className="pt-1">{porElFrio ? delFrio.noLlegaPorQue : delEnvio.noLlegaPorQue}</p>
        </div>
      ) : alElegir ? (
        <RadioGroup value={elegida ?? ''} onValueChange={(v) => alElegir(v as string)} aria-label={nombre} className="flex flex-col gap-2">
          {opciones.map((o) => (
            <label
              key={o.servicioId}
              className="flex items-start gap-4 bg-card px-4 py-4 transition-colors duration-200 has-data-checked:bg-foreground has-data-checked:text-background"
            >
              <Radio.Root
                value={o.servicioId}
                aria-label={o.empresa}
                className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full border-2 border-muted-foreground bg-card data-checked:border-accent data-checked:bg-accent"
              >
                <Radio.Indicator className="size-2.5 rounded-full bg-foreground" />
              </Radio.Root>
              <Detalle o={o} />
            </label>
          ))}
        </RadioGroup>
      ) : (
        <ul className="flex flex-col gap-2" aria-label={nombre}>
          {opciones.map((o) => (
            <li key={o.servicioId} className="flex bg-card px-4 py-4 text-card-foreground">
              <Detalle o={o} />
            </li>
          ))}
        </ul>
      )}

      {congelado && descartadas.length > 0 && (
        <div className="text-chico">
          <p className="font-semibold">{delFrio.noSeOfrece}</p>
          <ul className="flex flex-col gap-1 pt-1">
            {descartadas.map((d) => (
              <li key={d.empresa}>
                {d.empresa}. {d.motivo}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
