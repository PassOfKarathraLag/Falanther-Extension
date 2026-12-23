import { gateBusy, prefs, reflectionGate, type Extra, type Face } from './gate';
import { amount, imitates, isListed, isRemoteTool, looksLikeCard, scrollEvery, isShortVideo, SHORTS_CSS } from './guards/extra';
import { cardTail, darkPatterns, findTotal, isPayLabel } from './guards/checkout';
import { phishing } from './guards/phishing';
import { adapterFor, hasAiLabel, hasAiMeta, isAiSource, isSensitive, isShop } from './guards/media';
import { isNextButton, reentry } from './guards/scroll';
import { analyzeUrl, isFeed, isNight } from './core';
import { defaults, type State } from './state';

let state: State = defaults, ready = false, passUntil = 0, cardEnd = '';
const active = () => ready && state.on && !state.skip.includes(location.hostname);
const paused = () => Date.now() < state.pauseUntil;
const send = (type: string) => chrome.runtime.sendMessage({ type }).catch(() => undefined);
const pageText = () => (document.body?.innerText ?? '').slice(0, 30000);
const shown = new Set<string>();
const ask: Extra = ['Preguntar a alguien', () => {
  void navigator.clipboard.writeText(`¿Me ayudas? No sé si es seguro: ${location.origin}${location.pathname}`);
  return 'Copiado: pégalo en tu chat';
}];
function notice(key: string, face: Face, title: string, lines: string[], why: string, exit = false) {
  const id = location.pathname + key, mute = location.hostname + '|' + key;
  if (shown.has(id) || gateBusy() || state.muted.includes(mute) || (paused() && face !== 'alerta')) return;
  const extras: Extra[] = [];
  if (face === 'alerta') extras.push(ask);
  if (!state.pin) extras.push(['Fue un error', () => { void chrome.storage.local.set({ muted: [...state.muted, mute] }); return 'cerrar'; }]);
  void reflectionGate({ face, title, lines, why, extras, no: exit ? 'Salir' : undefined, yes: exit ? 'Seguir' : 'Entendido' })
    .then(ok => { if (exit && !ok) history.length > 1 ? history.back() : location.assign('about:blank'); });
  shown.add(id); void send('warned');
}
const checkboxes = () => [...document.querySelectorAll<HTMLInputElement>('input[type=checkbox]:checked')]
  .filter(c => c.defaultChecked).map(c => c.labels?.[0]?.innerText ?? '');

// UniversalCheckoutGuard y formularios en dominios dudosos: se frena antes de que actúe la página
function guard(e: Event, target: HTMLElement, submitter?: HTMLElement | null) {
  if (!active() || Date.now() < passUntil) return;
  const form = target.closest('form');
  const label = (submitter ?? target).innerText || (submitter ?? target).getAttribute('value') || '';
  const paying = isPayLabel(label.trim()) || !!form?.querySelector('input[autocomplete^=cc-]');
  const risky = analyzeUrl(location.href).length > 0 && !!form?.querySelector('input[type=password],input[autocomplete=one-time-code]');
  if (!paying && !risky) return;
  e.preventDefault(); e.stopImmediatePropagation();
  const total = findTotal(pageText());
  const extras: Extra[] = risky ? [ask] : [];
  if (paying && amount(total) >= state.bigAmount) extras.push(['Esperar a mañana', () => {
    void chrome.storage.local.set({ wait: [...state.wait, { url: location.origin + location.pathname, title: document.title, at: Date.now() }] });
    return 'cerrar';
  }]);
  void reflectionGate({
    face: 'alerta', no: 'Volver', yes: 'Continuar', steps: risky || state.level === 'estricta' ? 3 : 2, extras,
    title: risky ? 'Sitio dudoso' : 'Revisa antes de pagar',
    why: paying ? 'Pulsaste un botón de pago.' : 'Vas a enviar una clave a una dirección rara.',
    lines: [location.hostname,
      ...(paying ? [total ? `Total: ${total}` : 'Busca el total.', cardEnd ? `Tarjeta terminada en ${cardEnd}` : '¿Es la tarjeta correcta?'] : ['No escribas claves si llegaste por un enlace.']),
      ...darkPatterns(pageText(), checkboxes())],
  }).then(ok => {
    if (!ok) return;
    passUntil = Date.now() + 5000;
    if (submitter === undefined) target.click(); else (target as HTMLFormElement).requestSubmit(submitter);
  });
}
addEventListener('click', e => {
  const b = (e.target as Element).closest?.<HTMLElement>('button,a,input[type=submit],[role=button]');
  if (b) guard(e, b);
}, true);
addEventListener('submit', e => guard(e, e.target as HTMLElement, (e as SubmitEvent).submitter), true);
addEventListener('input', e => {
  const i = e.target as HTMLInputElement;
  if (i.autocomplete === 'cc-number') cardEnd = cardTail(i.value);
}, true);

function scan() {
  if (!active() || !document.body) return;
  const url = location.href, text = pageText();
  const asks = !!document.querySelector('input[type=password],input[autocomplete^=cc-],input[autocomplete=one-time-code]');
  const risks = phishing(url, text, asks);
  if (risks.length) notice('fraude', 'alerta', 'Cuidado', risks, 'Vi señales comunes de engaño.');
  const copy = imitates(location.hostname, state.trusted);
  if (copy) notice('copia', 'alerta', '¿Es el sitio real?', [`Estás en ${location.hostname}`, `Tu sitio de confianza es ${copy}`], 'Las direcciones se parecen.', true);
  const shop = isShop(url) || [...document.querySelectorAll<HTMLElement>('button,input[type=submit]')].some(b => /agregar al carrito|añadir al carrito|add to cart/i.test(b.innerText || (b as HTMLInputElement).value));
  if (shop && !sessionStorage.getItem('falanther:tienda')) {
    if (!gateBusy()) sessionStorage.setItem('falanther:tienda', '1');
    notice('tienda', 'feliz', 'Compra con calma', ['Lee la descripción y las medidas.', 'Mira reseñas con fotos.', 'Revisa vendedor, envío y devoluciones.'], 'Entraste a una tienda.');
  }
  if (seesAi()) aiNotice();
  else void metadataAi().then(found => { if (found) aiNotice(); });
  if (isSensitive(url) && asks) notice('origen', 'feliz', 'Revisa la dirección', [location.hostname, 'Nadie serio te mete prisa.'], 'Este sitio pide datos delicados.');
}
let pending = 0, limitAt = 0;
const later = () => { if (!pending) pending = window.setTimeout(() => { pending = 0; scan(); }, 1500); };

const aiNotice = () => notice('ia', 'ia', 'Puede ser IA', ['Verifica antes de creer o compartir.'], 'Hay una etiqueta o señal de IA.');
const onScreen = (el: Element) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.bottom > 0 && r.top < innerHeight; };
function seesAi() {
  if (hasAiMeta([...document.querySelectorAll('meta[name=generator],meta[property="og:description"]')].map(m => m.getAttribute('content') ?? ''))) return true;
  const nodes = document.querySelectorAll<HTMLElement>(`span,a,p,h1,h2,strong,small,figcaption,${adapterFor(location.href).labels}`);
  for (const el of [...nodes].slice(0, 3000)) {
    const t = el.textContent?.trim() ?? '';
    if (t.length < 300 && hasAiLabel(t) && onScreen(el)) return true;
  }
  return [...document.images].some(i => onScreen(i) && i.width > 120 && (hasAiLabel(i.alt) || isAiSource(i.currentSrc)));
}
// Algunas imágenes declaran en sus metadatos que las creó una IA
const checked = new Set<string>();
async function metadataAi() {
  const imgs = [...document.images].filter(i => onScreen(i) && i.width > 200 && i.currentSrc.startsWith(location.origin) && !checked.has(i.currentSrc)).slice(0, 4);
  for (const i of imgs) {
    checked.add(i.currentSrc);
    const text = await fetch(i.currentSrc).then(r => r.arrayBuffer()).then(b => new TextDecoder('latin1').decode(b.slice(0, 200000))).catch(() => '');
    if (text.includes('trainedAlgorithmicMedia')) return true;
  }
  return false;
}

// Un avance puede venir de rueda, barra, teclado, flechas en pantalla, dedo o cambio de video
let advances = 0, lastAdvance = 0, used = Date.now(), lastUrl = location.href;
function advance() {
  const now = Date.now();
  used = now;
  if (!active() || paused() || gateBusy() || !isFeed(location.href) || now - lastAdvance < 900) return;
  lastAdvance = now;
  later();
  if (++advances % scrollEvery[state.level] === 0)
    void reflectionGate({ face: 'scroll', title: `Van ${advances} desplazamientos`, lines: ['¿Buscas algo o el dedo va solo?'], no: 'Salir', yes: 'Seguir' })
      .then(ok => { if (!ok) location.assign('about:blank'); });
}
addEventListener('scroll', advance, { capture: true, passive: true });
addEventListener('wheel', advance, { capture: true, passive: true });
addEventListener('touchend', advance, { capture: true, passive: true });
addEventListener('keydown', e => {
  const t = e.target as HTMLElement;
  if (!t.isContentEditable && !/INPUT|TEXTAREA/.test(t.tagName) && ['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', ' ', 'j', 'k'].includes(e.key)) advance();
}, true);
addEventListener('click', e => {
  const b = (e.target as Element).closest?.('button,[role=button]');
  if (b && isNextButton(`${b.getAttribute('aria-label')} ${b.getAttribute('data-e2e')} ${b.id}`)) advance();
}, true);
addEventListener('pointerdown', () => { used = Date.now(); }, true);
function entry() {
  const key = 'falanther:' + location.hostname;
  if (!active() || paused() || state.level === 'suave' || !isFeed(location.href) || sessionStorage.getItem(key)) return;
  void reflectionGate({ face: 'scroll', title: 'Antes de empezar', lines: ['¿A qué vienes?', 'Ojo: hay videos falsos hechos con IA.'], no: 'Salir', yes: 'Entrar' })
    .then(ok => { if (ok) sessionStorage.setItem(key, '1'); else location.assign('about:blank'); });
}
setInterval(() => {
  if (location.href === lastUrl) return;
  lastUrl = location.href; advance(); later();
}, 1000);
chrome.runtime.onMessage.addListener((m, _s, reply) => {
  if (m.type !== 'show' || document.hidden || gateBusy()) return;
  void reflectionGate({ face: 'scroll', title: 'Muchas pestañas', lines: [String(m.text)] });
  reply({ ok: true });
});

setInterval(async () => {
  const watching = [...document.querySelectorAll('video')].some(v => !v.paused);
  if (!active() || document.hidden || (!watching && Date.now() - used > 60000)) return;
  scan();
  const r = await send('tick');
  if (r?.over && !paused()) {
    shown.delete(location.pathname + 'limite');
    if (Date.now() - limitAt > 5 * 60000) { limitAt = Date.now(); notice('limite', 'scroll', 'Llegaste a tu límite', [`Hoy: ${state.dayLimit} minutos en redes y tiendas.`], 'Tú pusiste este límite.', true); }
  }
  if (r?.nudge) {
    shown.delete(location.pathname + 'tiempo');
    notice('tiempo', 'scroll', 'Ya llevas un rato', [isShop(location.href) ? 'No compres por impulso.' : 'Descansa la vista.'], 'Sigues activo en este sitio.');
  }
}, 30000);

chrome.storage.local.get(defaults).then(async v => {
  state = v as State; ready = true; Object.assign(prefs, { secs: state.secs, big: state.big, narrator: state.narrator });
  const start = () => {
    for (const [file, weight] of [['Regular', '400'], ['ExtraBold', '800']])
      try { const f = new FontFace('FalantherNunito', `url(${chrome.runtime.getURL(`fonts/Nunito-${file}.ttf`)})`, { weight }); void f.load().then(x => document.fonts.add(x)).catch(() => {}); } catch { /* la página no permite fuentes externas */ }
    scan();
    new MutationObserver(later).observe(document.body, { childList: true, subtree: true });
    if (!active()) return;
    if (state.night && isNight(new Date().getHours(), state.from, state.to)) notice('noche', 'dormida', 'A descansar', ['Mañana seguirá aquí.'], 'Es tu horario nocturno.');
    entry();
    if (isFeed(location.href)) {
      const key = 'visitas:' + location.hostname + new Date().toDateString(), n = Number(sessionStorage.getItem(key)) + 1;
      sessionStorage.setItem(key, String(n));
      if (reentry(n)) notice('regreso', 'scroll', 'Otra vez aquí', [`Van ${n} visitas. ¿Qué buscas?`], 'Has vuelto varias veces.');
    }
  };
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', start); else start();
});
chrome.storage.onChanged.addListener(c => { for (const k in c) (state as any)[k] = c[k].newValue; Object.assign(prefs, { secs: state.secs, big: state.big, narrator: state.narrator }); });

// Programas de acceso remoto y datos pegados. El dato pegado no se guarda.
addEventListener('click', e => {
  const a = (e.target as Element).closest?.('a');
  if (!a || !active() || !isRemoteTool(a.href) || !/download|descarg|\.(exe|apk|msi|dmg)/i.test(a.href + a.innerText)) return;
  notice('remoto', 'alerta', '¡Alto! Control remoto', ['Este programa deja que otra persona use tu equipo.', 'Si alguien te llamó y te lo pidió, cuelga.'], 'Es una herramienta usada en estafas.');
}, true);
addEventListener('paste', e => {
  const i = e.target as HTMLInputElement, host = location.hostname;
  if (!active() || isListed(host, state.trusted) || isShop(location.href) || isSensitive(location.href)) return;
  const card = looksLikeCard(e.clipboardData?.getData('text') ?? '');
  if (card || (i.type === 'password' && (state.level === 'estricta' || analyzeUrl(location.href).length)))
    notice('pegado', 'alerta', card ? 'Pegaste una tarjeta' : 'Pegaste una clave', [`¿Conoces ${host}?`], 'El sitio no está en tu lista de confianza.');
}, true);

// Modo sin videos cortos: oculta las repisas y saca de Shorts y Reels
const style = Object.assign(document.createElement('style'), { textContent: SHORTS_CSS });
function shorts() {
  const host = location.hostname.replace(/^(www|m)\./, '');
  if (!active() || !state.noShorts || !['youtube.com', 'instagram.com', 'facebook.com'].includes(host)) return style.remove();
  if (isShortVideo(location.href)) location.replace('/');
  else if (!style.isConnected) document.documentElement.append(style);
}
setInterval(shorts, 700);
