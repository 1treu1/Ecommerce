// GET /api/versiones: las versiones publicadas de las políticas. Con ?h=<huella>, el texto de una, para que
// cualquiera lea lo que aceptó. Son textos públicos: no hay datos de nadie.
import { publico, type RutaPublica } from '../../base/servidor';
import { versiones, versionPorHuella } from './servicio';

const UN_RATO = { 'Cache-Control': 'public, max-age=300' };

export const rutasDeLegal: RutaPublica[] = [
  {
    camino: '/api/versiones',
    metodo: 'GET',
    sinBase: () => publico({ versiones: [] }, 200, UN_RATO),
    async atender({ url, ctx }) {
      const huella = url.searchParams.get('h');
      if (huella === null) return publico({ versiones: await versiones(ctx) }, 200, UN_RATO);
      const version = await versionPorHuella(ctx, huella);
      return version ? publico(version, 200, UN_RATO) : publico({ error: 'No existe' }, 404);
    },
  },
];
