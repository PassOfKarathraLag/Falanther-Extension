import { verifyPin } from './pinGuard';
import { load, today, update } from './state';
import { hush, pickVoice, say } from './narrator';
const $ = (i: string) => document.getElementById(i)!;
const s = await load(), d = today(s);
const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
const host = tab?.url?.startsWith('http') ? new URL(tab.url).hostname : '';
const off = s.skip.includes(host);
$('stats').textContent = s.on ? 'Protegido' : 'Apagado';
$('stats').classList.toggle('off', !s.on);
$('min').textContent = String(Math.round(d.feed / 60));
$('warns').textContent = String(d.warnings);
$('stops').textContent = String(d.pauses);
const week = [...Array(7)].map((_, i) => { const day = new Date(Date.now() - (6 - i) * 86400000); return { name: day.toLocaleDateString('es-MX', { weekday: 'narrow' }), min: Math.round((s.days[day.toLocaleDateString('sv')]?.feed ?? 0) / 60) }; });
const top = Math.max(1, ...week.map(w => w.min));
$('week').replaceChildren(...week.map(w => {
  const col = document.createElement('span'), bar = document.createElement('i');
  bar.style.height = `${(w.min / top) * 60}px`; col.append(String(w.min), bar, w.name); return col;
}));
$('skip').hidden = !host;
$('skip').textContent = off ? `Volver a proteger ${host}` : `No proteger ${host}`;
$('skip').prepend(Object.assign(document.createElement('b'), { textContent: off ? '✅' : '🚫' }));
($('pin') as HTMLInputElement).hidden = !host || off || !s.pin;
let sure = false;
$('skip').onclick = async () => {
  if (!off) {
    if (s.pin && !(await verifyPin(($('pin') as HTMLInputElement).value, s.pin))) return void ($('fb').textContent = 'PIN incorrecto.');
    if (!sure) { sure = true; return void ($('fb').textContent = 'Dejarás de recibir avisos aquí. Pulsa otra vez para confirmar.'); }
  }
  await update(x => { x.skip = off ? x.skip.filter(h => h !== host) : [...x.skip, host]; });
  $('fb').textContent = 'Listo. Recarga la página.';
  ($('skip') as HTMLButtonElement).disabled = true;
};
$('opt').onclick = () => chrome.runtime.openOptionsPage();

for (const w of s.wait.filter(w => Date.now() - w.at > 86400000)) {
  const p = document.createElement('p'), a = Object.assign(document.createElement('a'), { href: w.url, target: '_blank', textContent: `¿Aún lo quieres? ${w.title}` });
  const b = Object.assign(document.createElement('button'), { textContent: 'Quitar' });
  b.onclick = async () => { await update(x => { x.wait = x.wait.filter(y => y.at !== w.at); }); p.remove(); };
  p.append(a, b); $('wait').append(p);
}

const paused = Date.now() < s.pauseUntil, pinBox = $('pin') as HTMLInputElement;
$('pause').textContent = paused ? 'Reanudar avisos' : 'Pausar 15 minutos';
$('pause').prepend(Object.assign(document.createElement('b'), { textContent: paused ? '▶️' : '⏸️' }));
if (!paused && s.pin) pinBox.hidden = false;
$('pause').onclick = async () => {
  if (!paused && s.pin && !(await verifyPin(pinBox.value, s.pin))) return void ($('fb').textContent = 'Escribe tu PIN para pausar.');
  await update(x => { x.pauseUntil = paused ? 0 : Date.now() + 15 * 60000; });
  $('fb').textContent = paused ? 'Avisos activos.' : 'Pausa de 15 minutos. Fraudes, pagos y descargas siguen protegidos.';
  ($('pause') as HTMLButtonElement).disabled = true;
};
const { list } = await chrome.storage.local.get('list');
$('list').textContent = !s.autoList ? 'Lista de fraudes apagada.' : list?.count ? `Lista de fraudes: ${list.count.toLocaleString('es-MX')} sitios, ${new Date(list.at).toLocaleDateString('es-MX')}.${list.error ? ' No se pudo actualizar.' : ''}` : list?.error ? `Lista de fraudes: ${list.error}` : 'Descargando lista de fraudes…';

const hello = !s.on ? 'La protección está apagada.' : paused ? 'Avisos en pausa. Sigo cuidando fraudes y pagos.' : d.warnings ? `Hoy te avisé ${d.warnings} ${d.warnings === 1 ? 'vez' : 'veces'}.` : 'Todo tranquilo. Aquí estoy contigo.';
$('hello').textContent = hello;
if (s.narrator) void say(hello);
for (const b of document.querySelectorAll<HTMLButtonElement>('nav button')) b.onclick = () => {
  for (const x of document.querySelectorAll('nav button')) x.setAttribute('aria-selected', String(x === b));
  for (const x of document.querySelectorAll('section')) x.hidden = x.id !== b.dataset.t;
  if (s.narrator) void say(b.textContent!);
};
for (const c of document.querySelectorAll<HTMLInputElement>('[data-k]')) {
  const k = c.dataset.k as 'narrator' | 'big' | 'noShorts';
  c.checked = s[k];
  c.onchange = async () => { s[k] = c.checked; if (k === 'narrator' && !c.checked) hush(); await update(x => { x[k] = c.checked; }); };
}
$('ns').hidden = !!s.pin;

$('voice').onclick = async () => {
  $('vmsg').textContent = 'Probando…';
  const ok = await say('¡Hola! Soy Falanther y te voy a acompañar.');
  const voices = chrome.tts ? await chrome.tts.getVoices() : [], web = globalThis.speechSynthesis?.getVoices() ?? [];
  const name = pickVoice(voices)?.voiceName ?? pickVoice(web)?.name;
  $('vmsg').textContent = !name ? `No encontré voces en español (${voices.length + web.length} voces en total). Instala una en Windows: Configuración, Hora e idioma, Voz.`
    : ok ? `Usando: ${name}. Si no la oyes, revisa el volumen de Opera en el mezclador de Windows.` : `La voz ${name} no arrancó. Mándame una captura de este mensaje.`;
};
