import { hush, say } from './narrator';
// ReflectionGate: tarjeta centrada sobre la página, con lectura obligatoria y salida siempre disponible
export type Face = 'feliz' | 'alerta' | 'ia' | 'scroll' | 'dormida';
let busy = false;
export const prefs = { secs: 4, big: false, narrator: true };
// La voz la pone el proceso de la extensión, que no necesita un clic previo
const speakOut = (text: string) => void chrome.runtime.sendMessage({ type: 'say', text })
  ?.then?.(r => { if (!r?.ok) void say(text); }).catch(() => void say(text));
const quiet = () => { void chrome.runtime.sendMessage({ type: 'hush' })?.catch?.(() => {}); hush(); };
// Cada extra devuelve el texto nuevo de su botón, o 'cerrar'
export type Extra = [string, () => string];
export const gateBusy = () => busy;
export function reflectionGate(o: { face: Face; title: string; lines: string[]; steps?: number; no?: string; yes?: string; why?: string; extras?: Extra[] }): Promise<boolean> {
  if (busy) return Promise.resolve(false);
  busy = true;
  const steps = o.steps ?? 1, yes = o.yes ?? 'Entendido';
  const host = document.createElement('falanther-gate'), root = host.attachShadow({ mode: 'open' });
  root.innerHTML = `<style>
  .w{position:fixed;inset:0;z-index:2147483647;background:#071330cc;backdrop-filter:blur(6px);display:grid;place-items:center}
  .c{box-sizing:border-box;width:min(460px,94vw);max-height:94vh;overflow:auto;background:#fff;color:#0b1a3a;border-radius:28px;box-shadow:0 24px 70px #0009;font:19px/1.5 FalantherNunito,system-ui;text-align:center;animation:up .3s ease-out}
  .h{background:linear-gradient(135deg,#0862c9,#27b3ff);padding:18px}
  img{width:120px;display:block;margin:auto;animation:wig .7s ease-out .2s}
  .b{padding:6px 24px 22px}h2{font:800 27px/1.25 FalantherNunito,system-ui;margin:14px 0}p{margin:8px 0;padding:10px 14px;background:#eef5ff;border-radius:14px;text-align:left}
  .bar{height:8px;background:#dbe7fb;border-radius:8px;margin:16px 0 6px;overflow:hidden}.bar i{display:block;height:100%;background:#0862c9;animation:fill ${prefs.secs}s linear forwards}
  button{width:100%;min-height:54px;margin-top:10px;border-radius:16px;border:0;border-bottom:4px solid #0005;font:800 19px FalantherNunito,system-ui;cursor:pointer;background:#0862c9;color:#fff}
  .n{background:#e3ecfa;color:#0b1a3a}button:disabled{opacity:.45}
  #x{display:flex;flex-wrap:wrap;gap:8px}#x button{flex:1 1 40%;width:auto;min-height:44px;font-size:16px;background:none;color:#0862c9;border:2px solid #0862c9}small{display:block;font-size:15px;opacity:.75;margin-top:8px}
  .big p,.big button{font-size:23px}.big h2{font-size:32px}
.brand{color:#fff;font-size:18px;letter-spacing:.5px}
  @keyframes up{from{opacity:0;transform:translateY(30px)}}@keyframes wig{30%{transform:rotate(-9deg)}60%{transform:rotate(7deg)}}@keyframes fill{from{width:0}}
  .c{border-radius:32px;animation:up .45s cubic-bezier(.2,1.5,.4,1)}.h{padding:16px 16px 6px;background:linear-gradient(160deg,#1cb0f6,#0862c9)}
  img{height:150px;width:auto;animation:wig .7s ease-out .2s,hop 2.4s ease-in-out 1s infinite}
  h2{position:relative;border:2px solid #e3e8f2;border-radius:18px;padding:12px;margin-top:6px}h2::before{content:'';position:absolute;top:-9px;left:50%;width:14px;height:14px;background:#fff;border-left:2px solid #e3e8f2;border-top:2px solid #e3e8f2;transform:translateX(-50%) rotate(45deg)}
  p{border:2px solid #e3e8f2;border-bottom-width:4px;background:#fff;animation:in .4s ease both}p:nth-child(2){animation-delay:.12s}p:nth-child(3){animation-delay:.24s}p:nth-child(4){animation-delay:.36s}
  button{border-radius:18px;border-bottom-width:5px;text-transform:uppercase;letter-spacing:.6px;transition:transform .08s}button:active:enabled{transform:translateY(4px);border-bottom-width:1px}
  #go{background:#58cc02;border-bottom-color:#46a302}#go:disabled{background:#e5e5e5;color:#777;border-bottom-color:#cfcfcf;opacity:1}.n{background:#fff;border:2px solid #e3e8f2;border-bottom-width:5px;color:#0862c9}
  @keyframes hop{50%{transform:translateY(-7px)}}@keyframes in{from{opacity:0;transform:translateY(14px)}}
  @media(max-height:850px){img{height:96px}.brand{display:none}h2{font-size:22px;padding:8px;margin:8px 0}p{font-size:17px;padding:6px 12px;margin:5px 0}button{min-height:46px;margin-top:7px}.bar{margin:8px 0 0}}
  .c{width:min(420px,94vw)}.h{padding:14px 0 0}img{height:116px}.brand{display:none}.b{padding:4px 24px 20px}.bar{display:none}
  h2{border:0;padding:0;margin:14px 0 8px;font-size:25px}h2::before{display:none}
  #l{background:#f3f7fd;border-radius:18px;padding:4px 16px}p{border:0;border-radius:0;background:none;margin:0;padding:9px 0;text-align:center}p+p{border-top:1px solid #dfe8f6}
  details{font-size:15px;color:#56657f;margin:8px 0}summary{cursor:pointer;list-style:none;text-decoration:underline}[hidden]{display:none!important}
  #x{justify-content:center;gap:4px 18px}#x button{flex:0 0 auto;border:0;min-height:36px;font-size:15px;text-transform:none;letter-spacing:0;padding:0;box-shadow:none}
  .big p{font-size:22px}.big img{height:100px}
  @media(prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}</style>
  <div class="w"><div class="c ${prefs.big ? 'big' : ''}" role="alertdialog" aria-modal="true" aria-labelledby="t"><div class="h"><img alt=""><b class="brand">Falanther</b></div><div class="b"><h2 id="t"></h2><div id="l"></div><details id="why"><summary>¿Por qué?</summary><span></span></details><div id="x"></div><div class="bar"><i></i></div><button class="n" id="no"></button><button id="go"></button></div></div></div>`;
  const $ = <T extends Element>(q: string) => root.querySelector<T>(q)!;
  $<HTMLImageElement>('img').src = chrome.runtime.getURL(`assets/mascota-${o.face}.webp`);
  $('h2').textContent = o.title;
  for (const line of o.lines) $('#l').append(Object.assign(document.createElement('p'), { textContent: line }));
  const no = $<HTMLButtonElement>('#no'), go = $<HTMLButtonElement>('#go');
  no.textContent = o.no ?? ''; no.hidden = !o.no;
  $('#why span').textContent = o.why ?? '';
  $<HTMLElement>('#why').hidden = !o.why;
  // La tarjeta no se lee en voz alta
  const script = [o.title, ...o.lines.map(l => (l.startsWith('Tarjeta') ? 'Revisa tu tarjeta.' : l))].join('. ');
  let talking = prefs.narrator;
  const speak: Extra = [talking ? '🔇 Silenciar' : '🔊 Escuchar', () => {
    talking = !talking;
    if (talking) speakOut(script); else quiet();
    return talking ? '🔇 Silenciar' : '🔊 Escuchar';
  }];
  // Mientras está abierto, la página no recibe teclas, rueda ni reproduce video
  const block = (e: Event) => { if (e.target !== host) { e.preventDefault(); e.stopImmediatePropagation(); } };
  const pause = () => document.querySelectorAll('video').forEach(v => v.pause());
  return new Promise(resolve => {
    let step = 1, n = prefs.secs;
    const label = () => { go.disabled = n > 0; go.textContent = n > 0 ? `Lee con calma (${n})` : steps > 1 ? `${yes} (${step} de ${steps})` : yes; };
    const img = $<HTMLImageElement>('img'), face = img.src;
    const blink = window.setInterval(() => { img.src = chrome.runtime.getURL('assets/mascota-dormida.webp'); setTimeout(() => { img.src = face; }, 160); }, 3200);
    const timer = window.setInterval(() => { if (n > 0) { n--; label(); } pause(); }, 1000);
    const done = (ok: boolean) => {
      clearInterval(timer); clearInterval(blink); quiet(); host.remove(); busy = false;
      for (const t of ['keydown', 'wheel', 'touchmove']) removeEventListener(t, block, true);
      resolve(ok);
    };
    for (const [text, run] of [speak, ...(o.extras ?? [])]) {
      const b = Object.assign(document.createElement('button'), { textContent: text });
      b.onclick = e => { if (!e.isTrusted) return; const r = run(); if (r === 'cerrar') done(false); else b.textContent = r; };
      $('#x').append(b);
    }
    no.onclick = () => { done(false); cheer(); };
    go.onclick = e => {
      if (!e.isTrusted || n > 0) return;
      if (step === steps) return done(true);
      step++; n = prefs.secs; label();
      const bar = $('.bar'); bar.innerHTML = '<i></i>';
    };
    host.addEventListener('keydown', e => { if (e.key === 'Escape') done(false); });
    for (const t of ['keydown', 'wheel', 'touchmove']) addEventListener(t, block, { capture: true, passive: false });
    document.documentElement.append(host);
    if (talking) speakOut(script);
    pause(); label(); $<HTMLElement>('.c').setAttribute('tabindex', '-1'); $<HTMLElement>('.c').focus();
  });
}

function cheer() {
  const host = document.createElement('falanther-cheer'), root = host.attachShadow({ mode: 'open' });
  root.innerHTML = `<style>div{position:fixed;z-index:2147483647;left:50%;bottom:24px;transform:translateX(-50%);background:#d9f7c4;color:#2f6b00;border-bottom:5px solid #58a700;border-radius:20px;padding:14px 26px;font:800 22px FalantherNunito,system-ui;animation:p 1.8s ease forwards;pointer-events:none}@keyframes p{0%{opacity:0;transform:translate(-50%,60px) scale(.7)}18%{opacity:1;transform:translate(-50%,-8px) scale(1.05)}30%,80%{opacity:1;transform:translateX(-50%)}100%{opacity:0}}</style><div role="status">✓ ¡Bien pensado!</div>`;
  document.documentElement.append(host);
  setTimeout(() => host.remove(), 1900);
}
