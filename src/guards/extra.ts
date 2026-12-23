const base = (h: string) => h.replace(/^www\./, '');
function distance(a: string, b: string) {
  let row = [...Array(b.length + 1).keys()];
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(next[j - 1] + 1, row[j] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    row = next;
  }
  return row[b.length];
}
export const isListed = (host: string, list: string[]) => list.some(d => base(host) === d || host.endsWith('.' + d));
// Devuelve el sitio de confianza que este dominio parece imitar
export function imitates(host: string, trusted: string[]) {
  if (isListed(host, trusted)) return;
  const h = base(host);
  return trusted.find(d => { const name = d.split('.')[0]; return distance(h, d) <= 2 || (name.length > 3 && h.includes(name)); });
}
export const cleanDomain = (s: string) => s.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/^www\./, '').split('/')[0];
export const isRemoteTool = (s: string) => /anydesk|teamviewer|rustdesk|ultraviewer|quicksupport|supremo/i.test(s);
export function looksLikeCard(text: string) {
  const d = text.replace(/[\s-]/g, '');
  if (!/^\d{13,19}$/.test(d)) return false;
  return [...d].reverse().reduce((sum, c, i) => { const n = +c * (i % 2 ? 2 : 1); return sum + (n > 9 ? n - 9 : n); }, 0) % 10 === 0;
}
export const amount = (s?: string) => Number((s ?? '').replace(/[^\d.]/g, '')) || 0;
export const scrollEvery = { suave: 25, normal: 12, estricta: 6 };
export const isShortVideo = (url: string) => /^https:\/\/([\w-]+\.)?(youtube\.com\/shorts|instagram\.com\/reels?\b|facebook\.com\/reels?\b)/.test(url);
export const SHORTS_CSS = 'ytd-reel-shelf-renderer,ytd-rich-shelf-renderer[is-shorts],a[title="Shorts"],ytd-mini-guide-entry-renderer[aria-label="Shorts"],a[href="/reels/"],a[href*="/reel/?s="]{display:none!important}';
