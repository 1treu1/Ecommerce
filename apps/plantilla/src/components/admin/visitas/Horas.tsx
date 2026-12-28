// Las páginas vistas por hora del día, en columnas y en tabla.
import { Columnas, ComoTabla, cuenta } from './Graficas';

export function Horas({ horas }: { horas: number[] }) {
  const etiqueta = (h: number) => (h === 0 ? '12 a. m.' : h < 12 ? `${h} a. m.` : h === 12 ? '12 m.' : `${h - 12} p. m.`);
  return (
    <>
      <Columnas
        nombre="Páginas vistas por hora del día"
        alto={160}
        cadaCuanto={3}
        filas={horas.map((v, h) => ({
          clave: String(h),
          corto: etiqueta(h),
          valor: v,
          globo: (
            <>
              <strong>
                De {etiqueta(h)} a {etiqueta((h + 1) % 24)}
              </strong>
              <span>{cuenta(v, 'página vista', 'páginas vistas')}</span>
            </>
          ),
        }))}
      />
      <ComoTabla titulos={['Hora', 'Páginas vistas']} filas={horas.map((v, h) => [etiqueta(h), v])} />
    </>
  );
}
