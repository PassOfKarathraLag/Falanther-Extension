import { webVoice } from './narrator';
chrome.runtime.onMessage.addListener((m, _s, reply) => {
  if (m.type === 'offscreen-hush') speechSynthesis.cancel();
  if (m.type !== 'offscreen-say') return;
  void webVoice(m.text).then(ok => reply({ ok }));
  return true;
});
