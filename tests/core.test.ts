import { expect, test } from 'vitest';
import { pickVoice } from '../src/narrator';
import { buildIndex, has } from '../src/blocklist';
import { summarize } from '../src/credentials';
import { cleanDomain, imitates, isRemoteTool, isShortVideo, looksLikeCard } from '../src/guards/extra';
import * as c from '../src/core';
import { hashPin, verifyPin } from '../src/pinGuard';
import { cardTail, darkPatterns, findTotal, isPayLabel } from '../src/guards/checkout';
import { phishing } from '../src/guards/phishing';
import { adapterFor, hasAiLabel, isShop } from '../src/guards/media';

test('compras', () => {
  expect(isPayLabel('Realizar pedido')).toBe(true);
  expect(isPayLabel('Ver más')).toBe(false);
  expect(findTotal('Subtotal $90.00 Total: $120.50')).toBe('$120.50');
  expect(cardTail('4111 1111 1111 1111')).toBe('1111');
  expect(darkPatterns('Oferta termina en 04:59', ['Suscríbeme'])).toHaveLength(2);
});
test('fraude', () => {
  expect(phishing('https://paypa1.com', '', false)).toHaveLength(1);
  expect(phishing('https://a.com', 'Tu equipo tiene un virus, llama a soporte', false)).toHaveLength(1);
  expect(phishing('https://a.com', 'Receta de sopa', false)).toHaveLength(0);
  expect(c.isRiskyDownload('factura.pdf.exe')).toBe(true);
});
test('adaptadores, tiempo y pestañas', () => {
  expect(adapterFor('https://www.tiktok.com/x').id).toBe('tiktok');
  expect(adapterFor('https://otro.com').id).toBe('generico');
  expect(hasAiLabel('Contenido generado con IA')).toBe(true);
  expect(isShop('https://es.aliexpress.com')).toBe(true);
  expect(hasAiLabel('mira esto #ia')).toBe(true);
  expect(hasAiLabel('#iamgood en la playa')).toBe(false);
  expect(c.doomTick(570, 30, 10).nudge).toBe(true);
  expect(c.tabOverload(16, 15)).toBe(true);
});
test('pinGuard', async () => {
  const s = await hashPin('123456');
  expect(await verifyPin('123456', s)).toBe(true);
  expect(await verifyPin('000000', s)).toBe(false);
});

test('versión 1.5', () => {
  expect(imitates('bbva-mx.com', ['bbva.mx'])).toBe('bbva.mx');
  expect(imitates('www.bbva.mx', ['bbva.mx'])).toBeUndefined();
  expect(looksLikeCard('4111 1111 1111 1111')).toBe(true);
  expect(looksLikeCard('1234567890123')).toBe(false);
  expect(isRemoteTool('AnyDesk.exe')).toBe(true);
  expect(cleanDomain('https://www.Ejemplo.com/a')).toBe('ejemplo.com');
});

test('lista de fraudes y credenciales', () => {
  const i = buildIndex('malo.example\nwww.otro.example\nsites.google.com\n');
  expect(has(i, 'www.malo.example')).toBe(true);
  expect(has(i, 'otro.example')).toBe(true);
  expect(has(i, 'sites.google.com')).toBe(false);
  expect(has(i, 'bueno.example')).toBe(false);
  expect(summarize(null)[0]).toMatch('Sin credenciales');
});

test('videos cortos', () => {
  expect(isShortVideo('https://www.youtube.com/shorts/abc')).toBe(true);
  expect(isShortVideo('https://www.instagram.com/reels/')).toBe(true);
  expect(isShortVideo('https://www.youtube.com/watch?v=1')).toBe(false);
});

test('elige una voz local en español', () => {
  const v = [{ lang: 'en-US', name: 'David' }, { lang: 'es-US', name: 'Google español', localService: false }, { lang: 'es-MX', name: 'Microsoft Sabina', localService: true }];
  expect(pickVoice(v)?.name).toBe('Microsoft Sabina');
});
