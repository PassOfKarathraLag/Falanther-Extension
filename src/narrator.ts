// Narrador con tono agudo, como de niño. Solo da por bueno el intento si la voz empieza a sonar.
const PITCH = 1.6, RATE = 1.02;
const PREFERRED = /sabina|dalia|paulina|helena|m[oó]nica|female|mujer/i;
type Voice = { lang?: string; voiceName?: string; name?: string; remote?: boolean; localService?: boolean };
export function pickVoice<T extends Voice>(voices: T[]) {
  // Las voces locales sí permiten subir el tono; las de internet suelen ignorarlo
  const score = (v: T) => (v.remote || v.localService === false ? 0 : 4) + (PREFERRED.test(v.voiceName ?? v.name ?? '') ? 2 : 0) + (/es[-_](MX|US)/i.test(v.lang ?? '') ? 1 : 0);
  return voices.filter(v => v.lang?.toLowerCase().startsWith('es')).sort((a, b) => score(b) - score(a))[0];
}
const attempt = (run: (done: (ok: boolean) => void) => void) => new Promise<boolean>(done => {
  setTimeout(() => done(false), 2500);
  try { run(done); } catch { done(false); }
});
async function extensionVoice(text: string) {
  if (!globalThis.chrome?.tts) return false;
  const voice = pickVoice(await chrome.tts.getVoices());
  return attempt(done => chrome.tts.speak(text, { lang: voice?.lang ?? 'es-ES', voiceName: voice?.voiceName, pitch: PITCH, rate: RATE,
    onEvent: e => { if (e.type === 'start') done(true); if (e.type === 'error') done(false); } }));
}
export async function webVoice(text: string) {
  if (!globalThis.speechSynthesis) return false;
  if (!speechSynthesis.getVoices().length) await new Promise(ok => { speechSynthesis.addEventListener('voiceschanged', ok, { once: true }); setTimeout(ok, 800); });
  return attempt(done => {
    const u = new SpeechSynthesisUtterance(text), voice = pickVoice(speechSynthesis.getVoices());
    Object.assign(u, { lang: voice?.lang ?? 'es-MX', pitch: PITCH, rate: RATE });
    if (voice) u.voice = voice;
    u.onstart = () => done(true); u.onerror = () => done(false);
    speechSynthesis.cancel(); speechSynthesis.speak(u);
  });
}
// El proceso de fondo no tiene voz web: la pide a un documento oculto de la extensión
async function hiddenVoice(text: string) {
  if (globalThis.speechSynthesis || !globalThis.chrome?.offscreen) return false;
  try {
    await chrome.offscreen.createDocument({ url: 'offscreen.html', reasons: ['AUDIO_PLAYBACK' as chrome.offscreen.Reason], justification: 'Narrador de avisos' }).catch(() => {});
    return !!(await chrome.runtime.sendMessage({ type: 'offscreen-say', text }))?.ok;
  } catch { return false; }
}
export async function say(raw: string) {
  const text = raw.replace(/[\p{Extended_Pictographic}]/gu, '').slice(0, 1500);
  return (await extensionVoice(text)) || (await webVoice(text)) || (await hiddenVoice(text));
}
export function hush() {
  globalThis.chrome?.tts?.stop();
  globalThis.speechSynthesis?.cancel();
  if (globalThis.chrome?.offscreen) void chrome.runtime.sendMessage({ type: 'offscreen-hush' }).catch(() => {});
}
