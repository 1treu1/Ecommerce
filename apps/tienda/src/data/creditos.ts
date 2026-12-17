// Fotos de colecciones abiertas. La licencia obliga a dar el crédito mientras se usen.
const cc = (tipo: string) => `https://creativecommons.org/licenses/${tipo}/`;
const commons = (archivo: string) => `https://commons.wikimedia.org/wiki/File:${archivo}`;

export const creditos = [
  { archivo: 'puerta-azul.jpg', titulo: 'Puerta, Bogotá (recortada)', autor: 'William Neuheisel', licencia: 'CC BY 2.0', enlaceLicencia: cc('by/2.0'), pagina: commons('Puerta,_Bogota_(5617495775).jpg') },
  { archivo: 'mercado.jpg', titulo: 'Mercado en Bogotá', autor: 'Mussi Katz', licencia: 'CC0', enlaceLicencia: 'https://creativecommons.org/publicdomain/zero/1.0/', pagina: 'https://commons.wikimedia.org/w/index.php?curid=157033124' },
  { archivo: 'pinzas.jpg', titulo: 'Pinzas de ropa', autor: 'Caspar Rubin', licencia: 'CC0', enlaceLicencia: 'https://creativecommons.org/publicdomain/zero/1.0/', pagina: commons('Out_to_Dry_(Unsplash).jpg') },
  { archivo: 'puerta-roja.jpg', titulo: 'Puerta en La Candelaria', autor: 'Felipe Restrepo Acosta', licencia: 'CC BY-SA 4.0', enlaceLicencia: cc('by-sa/4.0'), pagina: commons('2019_Bogot%C3%A1_-_Puerta_en_La_Candelaria_-_Carrera_5_-_11_-_62.jpg') },
  { archivo: 'torres-del-parque.jpg', titulo: 'Torres del Parque', autor: 'Felipe Restrepo Acosta', licencia: 'CC BY-SA 3.0', enlaceLicencia: cc('by-sa/3.0'), pagina: commons('Torres_del_Parque_-_Bogot%C3%A1.JPG') },
  { archivo: 'torres-y-arboles.jpg', titulo: 'Torres y árboles', autor: 'Peter Angritt', licencia: 'CC BY-SA 4.0', enlaceLicencia: cc('by-sa/4.0'), pagina: commons('Torres_del_Parque_-_Torres_y_%C3%A1rboles.JPG') },
];
