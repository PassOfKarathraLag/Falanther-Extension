import { load, today, update } from './state';
import { say } from './narrator';
const $ = (i: string) => document.getElementById(i) as HTMLButtonElement;
const q = new URLSearchParams(location.search), url = q.get('url'), dl = q.get('download'), off = q.get('off');
const texts = [
  q.get('list') ? `${new URL(url!).hostname} está en una lista de sitios de phishing. Lo más seguro es salir.` : url ? `Vas a entrar a ${new URL(url).hostname}. ¿Reconoces esa dirección, letra por letra?` : dl ? (q.get('remote') ? 'Este programa deja que otros controlen tu equipo. Si te lo pidieron por teléfono, cancela.' : '¿Tú buscaste este programa?') : 'Vas a apagar la protección. ¿Alguien te lo está pidiendo?',
  'Si hay prisa, premios o amenazas, suele ser una trampa. Puedes preguntar a alguien de confianza.',
  'Última lectura: continúa solo si tú lo decidiste.'];
let step = 0, timer = 0;
const { secs, narrator } = await load();
function render() {
  $('t').textContent = `Pausa ${step + 1}/3`; $('p').textContent = texts[step];
  if (narrator) void say(texts[step]);
  let n = secs; clearInterval(timer);
  const tick = () => { $('go').disabled = n > 0; $('go').textContent = n > 0 ? `Lee con calma (${n})` : step < 2 ? 'Ya lo leí' : 'Continuar'; n--; };
  tick(); timer = window.setInterval(tick, 1000);
}
$('go').onclick = async () => {
  if (step < 2) { step++; return render(); }
  if (url && /^https?:/.test(url)) {
    const { allowed = [] } = await chrome.storage.session.get('allowed');
    await chrome.storage.session.set({ allowed: [...allowed, new URL(url).hostname] });
    location.replace(url);
  } else if (dl) { await chrome.downloads.resume(+dl); window.close(); }
  else if (off && (await chrome.storage.session.get('offOk')).offOk) {
    await chrome.storage.session.remove('offOk'); await update(s => { s.on = false; }); location.replace('options.html');
  } else location.replace('options.html');
};
$('back').onclick = async () => {
  if (dl) await chrome.downloads.cancel(+dl);
  await update(s => { today(s).pauses++; });
  if ((await load()).sound) await new Audio('audio/chime.ogg').play().catch(() => {});
  $('p').textContent = 'Cancelado. Ya puedes cerrar esta pestaña.';
  clearInterval(timer); $('go').hidden = $('back').hidden = true;
};

const info = q.get('info');
if (info) { $('t').textContent = 'Aviso de Falanther'; $('p').textContent = info; $('go').hidden = true; if (narrator) void say(info); $('back').textContent = 'Entendido'; $('back').onclick = () => window.close(); }
else render();
