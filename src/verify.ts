import { createC2pa, Reader } from '@contentauth/c2pa-web';
import { summarize } from './credentials';
import { say as speak } from './narrator';
import { load } from './state';
const $ = <T extends HTMLElement>(i: string) => document.getElementById(i) as T;
const url = (p: string) => chrome.runtime.getURL(p);
const say = (lines: string[]) => {
  $('out').replaceChildren(...lines.map(t => Object.assign(document.createElement('p'), { textContent: t })));
  if (lines.length > 1) void load().then(s => { if (s.narrator) void speak(lines.join('. ')); });
};
// La librería solo admite https: se le entrega el worker propio de la extensión (versión fija 0.17.5)
const ownWorker = { protocol: 'https:', toString: () => url('c2pa/c2pa_worker.js') } as URL;
let sdk: ReturnType<typeof createC2pa> | undefined;
async function check(blob: Blob) {
  say(['Revisando…']);
  if (blob.type.startsWith('image/')) { const img = $<HTMLImageElement>('img'); img.src = URL.createObjectURL(blob); img.hidden = false; }
  try {
    sdk ??= createC2pa({ wasmSrc: url('c2pa/c2pa_bg.wasm'), workerSrc: ownWorker });
    const reader = await Reader.fromBlob(await sdk, blob.type, blob);
    say(summarize(reader && (await reader.manifestStore())));
    await reader?.free();
  } catch (e) {
    say(['No pude revisar este archivo.', String((e as Error).message)]);
  }
}
$<HTMLInputElement>('file').onchange = e => { const f = (e.target as HTMLInputElement).files?.[0]; if (f) void check(f); };
const src = new URLSearchParams(location.search).get('src');
if (src && /^(https?:|data:image\/)/.test(src))
  fetch(src).then(r => { if (!r.ok) throw 0; return r.blob(); }).then(check)
    .catch(() => say(['No pude descargar la imagen. Guárdala y elígela aquí.']));
