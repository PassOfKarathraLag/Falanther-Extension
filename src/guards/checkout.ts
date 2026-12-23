import R from '../rules_es.json';
export const isPayLabel = (t: string) => t.length < 60 && new RegExp(R.pago, 'i').test(t);
export function darkPatterns(text: string, prechecked: string[]): string[] {
  const out: string[] = [];
  if (new RegExp(R.contador, 'i').test(text)) out.push('Hay un contador o escasez que mete prisa.');
  if (new RegExp(R.recurrente, 'i').test(text)) out.push('Puede haber un cobro que se repite.');
  if (prechecked.some(l => /suscr[ií]|seguro|oferta|promo|donar|env[ií]o (rápido|premium)/i.test(l))) out.push('Hay una casilla de extras ya marcada.');
  return out;
}
// Importe junto a la última mención de "total" (no "subtotal")
export const findTotal = (text: string) =>
  [...text.matchAll(/(?<!sub)total[^\d$€]{0,30}((?:MXN|US\$|\$|€)\s?\d[\d.,]*)/gi)].pop()?.[1];
export const cardTail = (value: string) => { const n = value.replace(/\D/g, ''); return n.length >= 13 ? n.slice(-4) : ''; };
