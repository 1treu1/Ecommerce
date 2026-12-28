import { describe, expect, it } from 'vitest';
import { navegadorYSistema } from './navegador';

describe('con qué se conecta', () => {
  const chromeAndroid = 'Mozilla/5.0 (Linux; Android 14; SM-A146M) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36';
  const safariIphone =
    'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1';
  const edge = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36 Edg/131.0';

  it('reconoce el navegador y el sistema a grandes rasgos', () => {
    expect(navegadorYSistema(chromeAndroid)).toEqual({ navegador: 'Chrome', sistema: 'Android' });
    expect(navegadorYSistema(safariIphone)).toEqual({ navegador: 'Safari', sistema: 'iOS' });
    expect(navegadorYSistema(edge)).toEqual({ navegador: 'Edge', sistema: 'Windows' });
  });
});
