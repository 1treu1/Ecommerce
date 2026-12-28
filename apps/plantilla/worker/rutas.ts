// Las direcciones que atiende el servidor. Cada módulo trae las suyas; aquí solo se juntan.
import type { RutaPublica } from '../src/modulos/base/servidor';
import { rutasDeFotos, rutasDeFotosEnElPanel, rutasDeProductos } from '../src/modulos/catalogo/servidor';
import { rutasDeCuentas, type RutaDelPanel } from '../src/modulos/equipo/servidor';
import { rutasDeInventario } from '../src/modulos/inventario/servidor';
import { rutasDeLegal } from '../src/modulos/legal/servidor';
import { rutasDeMedicion, rutasDeMedicionEnElPanel } from '../src/modulos/medicion/servidor';
import { rutasDePedidos, rutasDePedidosEnElPanel } from '../src/modulos/pedidos/servidor';
import { rutasDePrivacidad } from '../src/modulos/privacidad/servidor';
import { rutasDeSolicitudes, rutasDeSolicitudesEnElPanel } from '../src/modulos/solicitudes/servidor';

/** Las de la tienda: las usa cualquiera. */
export const RUTAS_PUBLICAS: RutaPublica[] = [...rutasDeMedicion, ...rutasDePedidos, ...rutasDeSolicitudes, ...rutasDeLegal, ...rutasDeFotos];

/** Las del panel (/admin/api/…): piden sesión, y cada una dice qué permiso. */
export const RUTAS_DEL_PANEL: RutaDelPanel[] = [
  ...rutasDeMedicionEnElPanel,
  ...rutasDePedidosEnElPanel,
  ...rutasDeInventario,
  ...rutasDeProductos,
  ...rutasDeFotosEnElPanel,
  ...rutasDeSolicitudesEnElPanel,
  ...rutasDePrivacidad,
  ...rutasDeCuentas,
];
