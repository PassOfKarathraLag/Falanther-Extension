import R from '../rules_es.json';
import { analyzeText, analyzeUrl } from '../core';
export function phishing(url: string, text: string, asksData: boolean): string[] {
  const out = [...analyzeUrl(url), ...analyzeText(text, asksData)];
  if (new RegExp(R.soporte, 'is').test(text)) out.push('Parece una falsa alerta de virus. No llames ni instales nada.');
  if (new RegExp(R.avisos, 'i').test(text)) out.push('Te empujan a permitir notificaciones. Pulsa "Bloquear".');
  return out;
}
