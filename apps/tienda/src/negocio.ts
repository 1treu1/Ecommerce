// Lo único que hay que editar para que la tienda sea tuya.
// Los productos van aparte, en src/content/productos (un archivo por producto).

export const negocio = {
  nombre: 'Cuarto Útil',
  descripcion:
    'Organizadores para la cocina, la zona de ropas, la alcoba y el baño. Los pides sin pagar y pagas cuando te llegan.',

  // Con https y sin barra al final. Mientras sea .example, la tienda está en modo de prueba.
  dominio: 'https://ecommer.1treu1.com',

  // Número que recibe los pedidos: 57 + el celular, sin espacios. Ejemplo: '573001234567'
  whatsapp: '',

  // La ley pide mostrar estos datos en todo momento (Ley 1480 de 2011, artículo 50).
  vendedor: {
    nombre: '',
    nit: '',
    direccion: '',
    ciudad: '',
    correo: '',
  },

  // Costo del envío en pesos. 0 = el envío ya está incluido en el precio.
  envio: 0,

  // Días hábiles desde que el cliente confirma hasta que le llega: [mínimo, máximo].
  // Ajústalos con los tiempos reales de tu proveedor y su transportadora.
  entrega: {
    Bogotá: [2, 4],
    Medellín: [2, 4],
    Cali: [2, 4],
    Barranquilla: [3, 5],
    Bucaramanga: [3, 5],
    Cartagena: [3, 5],
    Pereira: [3, 5],
    'Otra ciudad': [4, 8],
  } as Record<string, [number, number]>,

  medicion: {
    googleTagManager: '', // GTM-XXXXXXX. Vacío = no se carga
    cloudflare: true, // Cloudflare cuenta las visitas, sin cookies. Se ven en su panel, en Web Analytics
  },
};

/** Lo que falta para poder vender. Si la lista no está vacía, la tienda queda en modo de prueba. */
export function pendientes(n = negocio): string[] {
  const falta: string[] = [];
  if (!/^57\d{10}$/.test(n.whatsapp)) falta.push('el número de WhatsApp');
  if (n.dominio.endsWith('.example')) falta.push('el dominio');
  const { nombre, nit, direccion, ciudad, correo } = n.vendedor;
  if (![nombre, nit, direccion, ciudad, correo].every(Boolean)) falta.push('los datos del vendedor');
  return falta;
}
