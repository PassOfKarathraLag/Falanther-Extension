import { hashPin, verifyPin } from './pinGuard';
import { cleanDomain } from './guards/extra';
import { load, update } from './state';
const f = document.getElementById('f') as HTMLFormElement, msg = document.getElementById('msg')!;
const s = await load();
const field = (name: string, label: string, type: string, value: unknown) =>
  `<label>${label}<input name="${name}" type="${type}" ${type === 'checkbox' ? (value ? 'checked' : '') : `value="${value}"`}></label><br>`;
f.innerHTML = '<h2>Protección</h2>' + field('on', 'Protección activa ', 'checkbox', s.on) + field('sound', 'Sonidos ', 'checkbox', s.sound) + field('narrator', 'Narrador (lee los avisos) ', 'checkbox', s.narrator) + field('autoList', 'Lista automática de fraudes ', 'checkbox', s.autoList) +
  '<h2>Atención y descanso</h2>' + field('noShorts', 'Sin Shorts ni Reels ', 'checkbox', s.noShorts) + field('dayLimit', 'Límite diario en redes y tiendas (min, 0 = sin límite)', 'number', s.dayLimit) + field('night', 'Pausa nocturna ', 'checkbox', s.night) + field('from', 'Desde (hora)', 'number', s.from) + field('to', 'Hasta (hora)', 'number', s.to) +
  field('maxTabs', 'Máximo de pestañas', 'number', s.maxTabs) + field('doomMin', 'Avisar cada (min) en feeds', 'number', s.doomMin) +
  `<h2>Avisos y seguridad</h2><label>Intensidad<select name="level">${['suave', 'normal', 'estricta'].map(l => `<option ${l === s.level ? 'selected' : ''}>${l}</option>`).join('')}</select></label><br>` +
  field('secs', 'Segundos que dura la espera de cada aviso', 'number', s.secs) + field('big', 'Texto grande ', 'checkbox', s.big) +
  field('bigAmount', 'Ofrecer "esperar a mañana" desde ($)', 'number', s.bigAmount) +
  '<label>Sitios de confianza (uno por línea)<textarea name="trusted" rows="3"></textarea></label><label>Sitios bloqueados (uno por línea)<textarea name="blocked" rows="3"></textarea></label>' +
  field('unmute', 'Restaurar avisos silenciados ', 'checkbox', false) +
  (s.pin ? field('pin', 'PIN actual', 'password', '') : '') + field('newPin', 'Nuevo PIN de acompañamiento (opcional, 6+ cifras)', 'password', '') + '<button>Guardar</button>';
for (const k of ['trusted', 'blocked'] as const) (f.elements.namedItem(k) as HTMLTextAreaElement).value = s[k].join('\n');
f.onsubmit = async e => {
  e.preventDefault();
  const v = new FormData(f), text = (k: string) => String(v.get(k) ?? '');
  if (s.pin && !(await verifyPin(text('pin'), s.pin))) return void (msg.textContent = 'PIN incorrecto. No se guardó nada.');
  const newPin = text('newPin');
  if (newPin && !/^\d{6,}$/.test(newPin)) return void (msg.textContent = 'El PIN debe tener al menos 6 cifras.');
  const pin = newPin ? await hashPin(newPin) : s.pin;
  const num = (k: string, min: number, max: number) => Math.min(max, Math.max(min, Number(text(k)) || min));
  const turningOff = s.on && !v.has('on');
  const list = (k: string) => [...new Set(text(k).split('\n').map(cleanDomain).filter(d => /^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(d)))];
  await update(x => Object.assign(x, { level: text('level'), narrator: v.has('narrator'), noShorts: v.has('noShorts'), dayLimit: Math.min(600, Math.max(0, Number(text('dayLimit')) || 0)), autoList: v.has('autoList'), secs: num('secs', 2, 15), big: v.has('big'), bigAmount: num('bigAmount', 1, 1e7),
    trusted: list('trusted'), blocked: list('blocked'), muted: v.has('unmute') ? [] : x.muted }));
  await update(x => Object.assign(x, { pin, on: turningOff || v.has('on'), sound: v.has('sound'), night: v.has('night'),
    from: num('from', 0, 23), to: num('to', 0, 23), maxTabs: num('maxTabs', 3, 200), doomMin: num('doomMin', 1, 120) }));
  if (turningOff) await chrome.storage.session.set({ offOk: true });
  if (turningOff) location.href = 'friction.html?off=1'; else location.reload();
};
for (const kind of ['json', 'csv']) document.getElementById(kind)!.onclick = async () => {
  const { days } = await load(), week = Object.entries(days).sort().slice(-7);
  const body = kind === 'json' ? JSON.stringify(Object.fromEntries(week), null, 2)
    : ['fecha,segundos_feed,avisos,pausas', ...week.map(([k, d]) => [k, d.feed, d.warnings, d.pauses].join())].join('\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([body])); a.download = `falanther-semana.${kind}`; a.click();
};
