import R from '../rules_es.json';
import { dominio } from '../core';
// Registro de adaptadores: para sumar una plataforma, agrega una entrada
export const adapters = [
  { id: 'youtube', hosts: ['youtube.com'], labels: 'ytd-watch-metadata, ytd-reel-video-renderer, ytd-info-panel-content-renderer' },
  { id: 'tiktok', hosts: ['tiktok.com'], labels: '[data-e2e*="video-desc"], [data-e2e*="aigc"]' },
  { id: 'instagram', hosts: ['instagram.com'], labels: 'article header, article span' },
  { id: 'pinterest', hosts: ['pinterest.com'], labels: '[data-test-id*="pin"]' },
  { id: 'generico', hosts: [] as string[], labels: 'figcaption, [class*="label"], [class*="badge"]' },
];
const on = (url: string, list: string[]) => { const h = new URL(url).hostname; return list.some(d => dominio(h, d)); };
export const adapterFor = (url: string) => adapters.find(a => on(url, a.hosts)) ?? adapters.at(-1)!;
const hashtags = /#(ia|ai|aiart|aivideo|aigenerated|videoia|sora|sora2|veo3|midjourney)(?![\p{L}\p{N}_])/iu;
const phrases = /(hecho|creado|generad[oa]) (con|por) (ia|inteligencia artificial)|made with ai|ai[- ](generated|info)|contenido (generado|sintético)/i;
// Las frases sueltas solo cuentan en textos cortos, para no marcar artículos que hablan de IA
export const hasAiLabel = (text: string) => hashtags.test(text) || (text.length < 80 && (phrases.test(text) || R.etiquetasIA.some(w => text.toLowerCase().includes(w))));
export const hasAiMeta = (values: string[]) => values.some(v => /midjourney|dall-?e|stable diffusion|firefly/i.test(v) || hashtags.test(v));
export const isAiSource = (src: string) => /oaidalleapiprod|cdn\.midjourney\.com|cdn\.leonardo\.ai|replicate\.delivery|videos\.openai\.com/i.test(src);
export const isShop = (url: string) => on(url, R.tiendas);
export const isSensitive = (url: string) => on(url, R.sensibles);
