import R from './rules_es.json';

export const dominio = (h: string, d: string) => h === d || h.endsWith('.' + d);
const leet: Record<string, string> = { '0': 'o', '1': 'l', '3': 'e', '5': 's' };

export function analyzeUrl(raw: string): string[] {
  let u: URL;
  try { u = new URL(raw); } catch { return []; }
  const h = u.hostname, out: string[] = [];
  if (R.acortadores.some(d => dominio(h, d))) out.push('Enlace acortado: no se ve a dónde lleva.');
  if (h.split('.').some(p => p.startsWith('xn--'))) out.push('La dirección usa letras que pueden imitar a otras.');
  const plano = h.replace(/[0135]/g, c => leet[c]);
  if (plano !== h && R.marcas.some(m => plano.includes(m) && !h.includes(m))) out.push('Parece imitar a una marca conocida.');
  if (u.username) out.push('La dirección esconde su destino real con una @.');
  return out;
}

export function analyzeText(text: string, pideDatos: boolean): string[] {
  const t = text.toLowerCase();
  const hay = (l: string[]) => l.some(w => new RegExp(`(^|[^\\p{L}])${w}($|[^\\p{L}])`, 'u').test(t));
  const out: string[] = [];
  if (hay(R.urgencia) && (pideDatos || hay(R.secretos))) out.push('Te meten prisa y piden datos. No compartas claves ni códigos.');
  if (hay(R.clickbait)) out.push('Posible gancho o texto automático. Verifica la fuente.');
  return out;
}

export const isRiskyDownload = (name: string) => R.ejecutables.includes(name.split('.').pop()!.toLowerCase());
export const isFeed = (url: string) => {
  try {
    const u = new URL(url);
    return R.feeds.some(f => { const [d, p] = f.split('/'); return dominio(u.hostname, d) && (!p || u.pathname.startsWith('/' + p)); });
  } catch { return false; }
};
export const tabOverload = (n: number, max: number) => n > max;
export const isNight = (h: number, from: number, to: number) => from > to ? h >= from || h < to : h >= from && h < to;

// Devuelve los segundos acumulados y si toca avisar
export function doomTick(prev: number, secs: number, everyMin: number) {
  const total = prev + secs, step = everyMin * 60;
  return { total, nudge: Math.floor(total / step) > Math.floor(prev / step) };
}
