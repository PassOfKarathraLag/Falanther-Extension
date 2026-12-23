export const defaults = {
  on: true, maxTabs: 20, doomMin: 5, night: false, from: 22, to: 7, sound: true, skip: [] as string[],
  autoList: true, narrator: true, noShorts: false, dayLimit: 0, pauseUntil: 0, level: 'normal' as 'suave' | 'normal' | 'estricta', secs: 4, big: false, bigAmount: 2000,
  trusted: [] as string[], blocked: [] as string[], muted: [] as string[],
  wait: [] as { url: string; title: string; at: number }[],
  pin: null as null | { salt: string; hash: string },
  days: {} as Record<string, { feed: number; warnings: number; pauses: number }>,
};
export type State = typeof defaults;
export const load = async () => (await chrome.storage.local.get(defaults)) as State;
let queue: Promise<unknown> = Promise.resolve();
export function update(fn: (s: State) => void) {
  const next = queue.then(async () => { const s = await load(); fn(s); await chrome.storage.local.set(s); return s; });
  queue = next.catch(() => {});
  return next;
}
export function today(s: State) {
  const k = new Date().toLocaleDateString('sv');
  return (s.days[k] ??= { feed: 0, warnings: 0, pauses: 0 });
}
