// npm run fechar: pone la fecha de hoy a las políticas cuyo texto cambió (src/data/versiones.json) y vuelve a construir
// para que la página la muestre. Cada persona que acepta una política queda con el texto exacto de su versión.
import { execSync } from 'node:child_process';

const construir = (env = {}) => execSync('npx astro build', { stdio: 'inherit', env: { ...process.env, ...env } });
construir({ FECHAR: '1' });
construir();
