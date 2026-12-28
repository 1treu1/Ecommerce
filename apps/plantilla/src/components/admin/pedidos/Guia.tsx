// La transportadora y el número de guía: los mismos campos al pasar a «Enviado» y en la tarjeta del envío.
import type { Guia } from './comunes';

export const CamposGuia = ({ guia, setGuia }: { guia: Guia; setGuia: (g: Guia) => void }) => (
  <div className="fila-campos">
    <label>
      <span>Transportadora</span>
      <input value={guia.transportadora} onChange={(e) => setGuia({ ...guia, transportadora: e.target.value })} maxLength={60} />
    </label>
    <label>
      <span>Número de guía</span>
      <input value={guia.guia} onChange={(e) => setGuia({ ...guia, guia: e.target.value })} maxLength={60} />
    </label>
  </div>
);
