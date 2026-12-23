import { analyzeUrl, doomTick, isFeed, isRiskyDownload, tabOverload } from './core';
import { isShop } from './guards/media';
import { load, today, update } from './state';
import { hush, say } from './narrator';
import { listed, updateList } from './blocklist';
import { isRemoteTool } from './guards/extra';

const page = (q: string) => chrome.runtime.getURL('friction.html?' + q);
// Aviso encima de la página activa; si el navegador no lo permite ahí, abre una ventana propia
async function warn(text: string) {
  const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
  try { if (tab?.id && (await chrome.tabs.sendMessage(tab.id, { type: 'show', text }))?.ok) return; } catch { /* página sin permiso */ }
  await chrome.windows.create({ url: page('info=' + encodeURIComponent(text)), type: 'popup', width: 520, height: 640 });
}
async function checkTabs() {
  const s = await load(), n = (await chrome.tabs.query({})).length;
  const { tabAlert = 0 } = await chrome.storage.local.get('tabAlert');
  if (!s.on || Date.now() < s.pauseUntil || !tabOverload(n, s.maxTabs) || Date.now() - tabAlert < 30 * 60000) return;
  await chrome.storage.local.set({ tabAlert: Date.now() });
  await warn(`Tienes ${n} pestañas. Cierra las que ya no uses y respira.`);
}
chrome.runtime.onInstalled.addListener(async () => {
  chrome.alarms.create('tabs', { periodInMinutes: 5 });
  // Activa la protección en las pestañas que ya estaban abiertas
  for (const t of await chrome.tabs.query({ url: ['http://*/*', 'https://*/*'] }))
    chrome.scripting.executeScript({ target: { tabId: t.id! }, files: ['content.js'] }).catch(() => {});
});
chrome.alarms.onAlarm.addListener(a => { if (a.name === 'tabs') void checkTabs(); });
chrome.tabs.onCreated.addListener(checkTabs);

chrome.tabs.onUpdated.addListener(async (id, change) => {
  if (!change.url?.startsWith('http')) return;
  const s = await load();
  const known = s.autoList && await listed(new URL(change.url).hostname).catch(() => false);
  if (!known && !analyzeUrl(change.url).length) return;
  if (!s.on || s.skip.includes(new URL(change.url).hostname)) return;
  const { allowed = [] } = await chrome.storage.session.get('allowed');
  if (!allowed.includes(new URL(change.url).hostname)) chrome.tabs.update(id, { url: page((known ? 'list=1&' : '') + 'url=' + encodeURIComponent(change.url)) });
});

chrome.downloads.onCreated.addListener(async d => {
  if (d.state !== 'in_progress' || !(await load()).on) return;
  const name = d.filename || new URL(d.finalUrl || d.url).pathname;
  const remote = isRemoteTool(name + d.url);
  if (!remote && !isRiskyDownload(name)) return;
  try { await chrome.downloads.pause(d.id); chrome.tabs.create({ url: page('download=' + d.id + (remote ? '&remote=1' : '')) }); }
  catch { await warn('Se descargó un programa. No lo abras si no lo esperabas.'); }
});

chrome.runtime.onMessage.addListener((m, sender, reply) => {
  if (m.type === 'hush') { hush(); return reply({ ok: true }); }
  if (m.type?.startsWith('offscreen-')) return;
  if (m.type === 'say') { void say(String(m.text)).then(ok => reply({ ok })); return true; }
  (async () => {
    const s = await load();
    if (!s.on || !sender.tab?.url || s.skip.includes(new URL(sender.tab.url).hostname)) return reply({});
    const url = sender.tab.url;
    if (m.type === 'warned') { await update(x => { today(x).warnings++; }); return reply({}); }
    if (m.type === 'tick' && (isFeed(url) || isShop(url))) {
      let nudge = false;
      await update(x => { const d = today(x), r = doomTick(d.feed, 30, x.doomMin); d.feed = r.total; nudge = r.nudge; });
      return reply({ nudge, over: s.dayLimit > 0 && today(await load()).feed >= s.dayLimit * 60 });
    }
    reply({});
  })();
  return true;
});

// Sitios que la persona bloqueó: se detienen antes de cargar
async function syncBlocked() {
  const s = await load(), old = await chrome.declarativeNetRequest.getDynamicRules();
  await chrome.declarativeNetRequest.updateDynamicRules({ removeRuleIds: old.map(r => r.id),
    addRules: !s.on || !s.blocked.length ? [] : [{ id: 1, priority: 1, action: { type: 'block' as chrome.declarativeNetRequest.RuleActionType },
      condition: { requestDomains: s.blocked, resourceTypes: ['main_frame' as chrome.declarativeNetRequest.ResourceType] } }] });
}
chrome.storage.onChanged.addListener(c => { if (c.blocked || c.on) void syncBlocked(); });
chrome.runtime.onInstalled.addListener(syncBlocked);

// Lista automática (una vez al día) y revisión de credenciales desde el menú de una imagen
const refresh = async () => { if ((await load()).autoList) await updateList(); };
chrome.runtime.onInstalled.addListener(() => {
  chrome.alarms.create('list', { periodInMinutes: 1440 });
  chrome.contextMenus.create({ id: 'c2pa', title: 'Falanther: ¿de dónde salió esta imagen?', contexts: ['image'] });
  void refresh();
});
chrome.alarms.onAlarm.addListener(a => { if (a.name === 'list') void refresh(); });
chrome.runtime.onStartup.addListener(async () => {
  const { list } = await chrome.storage.local.get('list');
  if (!list || Date.now() - list.at > 86400000) await refresh();
});
chrome.contextMenus.onClicked.addListener(i => { if (i.menuItemId === 'c2pa' && i.srcUrl) chrome.tabs.create({ url: page('x=1').replace('friction.html?x=1', 'verify.html?src=' + encodeURIComponent(i.srcUrl)) }); });

// Leer en voz alta cualquier texto seleccionado
chrome.runtime.onInstalled.addListener(() => { chrome.contextMenus.create({ id: 'leer', title: 'Falanther: leer en voz alta', contexts: ['selection'] }); });
chrome.contextMenus.onClicked.addListener(i => { if (i.menuItemId === 'leer' && i.selectionText) void say(i.selectionText); });
