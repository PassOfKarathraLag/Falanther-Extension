// @ts-nocheck (usa la lista descargada en /tmp)
import { existsSync, readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { buildIndex, has } from '../src/blocklist';
test.skipIf(!existsSync('/tmp/p1.txt'))('lista real', () => {
  const t = performance.now(), i = buildIndex(readFileSync('/tmp/p1.txt', 'utf8') + readFileSync('/tmp/p2.txt', 'utf8'));
  console.log('entradas', i.length, 'ms', Math.round(performance.now() - t), 'bytes', i.byteLength);
  for (const d of ['google.com', 'youtube.com', 'facebook.com', 'tiktok.com', 'amazon.com.mx', 'mercadolibre.com.mx', 'bbva.mx', 'temu.com', 'web.whatsapp.com', 'sites.google.com']) expect(has(i, d), d).toBe(false);
});
