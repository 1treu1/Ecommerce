// Los 1.122 municipios de Colombia con sus coordenadas (DIVIPOLA). El buscador del envío los pide aquí.
import type { APIRoute } from 'astro';
import datos from '../modulos/envios/datos/municipios.json';

export const GET: APIRoute = () => Response.json(datos);
