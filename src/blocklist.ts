// Lista de phishing: se guarda como huellas ordenadas; la consulta no sale del equipo
const BASE = 'https://raw.githubusercontent.com/Phishing-Database/Phishing.Database/master/phishing-domains-ACTIVE/';
const SHARED = ['sites.google.com', 'docs.google.com', 'drive.google.com', 'forms.gle', 'github.com'];
export function hash(s: string) {
  let a = 0xdeadbeef, b = 0x41c6ce57;
  for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return 4294967296 * (2097151 & b) + (a >>> 0);
}
const clean = (h: string) => h.trim().toLowerCase().replace(/^www\./, '');
export const buildIndex = (text: string) =>
  Float64Array.from(text.split('\n').map(clean).filter(d => d.includes('.') && !SHARED.includes(d)), hash).sort();
export function has(index: Float64Array, host: string) {
  const x = hash(clean(host));
  let lo = 0, hi = index.length - 1;
  while (lo <= hi) { const m = (lo + hi) >> 1; if (index[m] === x) return true; if (index[m] < x) lo = m + 1; else hi = m - 1; }
  return false;
}
function idb<T>(mode: IDBTransactionMode, run: (s: IDBObjectStore) => IDBRequest): Promise<T> {
  return new Promise((ok, fail) => {
    const open = indexedDB.open('falanther', 1);
    open.onupgradeneeded = () => open.result.createObjectStore('list');
    open.onerror = () => fail(open.error);
    open.onsuccess = () => {
      const t = open.result.transaction('list', mode), r = run(t.objectStore('list'));
      t.oncomplete = () => { open.result.close(); ok(r.result as T); };
      t.onerror = () => fail(t.error);
    };
  });
}
let cache: Float64Array | undefined;
export async function listed(host: string) {
  cache ??= await idb<Float64Array | undefined>('readonly', s => s.get('index'));
  return !!cache && has(cache, host);
}
const get = async (name: string) => {
  const r = await fetch(BASE + name, { cache: 'no-cache' });
  if (!r.ok) throw new Error(`Error ${r.status} al descargar`);
  return r.text();
};
export async function updateList() {
  try {
    const parts = (await get('phishing-domains-ACTIVE.manifest.txt')).split('\n').map(x => x.trim()).filter(x => /^[\w.-]+\.txt$/.test(x));
    const index = buildIndex((await Promise.all([...new Set(parts)].map(get))).join(''));
    if (index.length < 50000) throw new Error('La lista llegó incompleta');
    await idb('readwrite', s => s.put(index, 'index'));
    cache = index;
    await chrome.storage.local.set({ list: { at: Date.now(), count: index.length, error: '' } });
  } catch (e) {
    // Se conserva la lista anterior
    const { list = { at: 0, count: 0 } } = await chrome.storage.local.get('list');
    await chrome.storage.local.set({ list: { ...list, error: String((e as Error).message) } });
  }
}
