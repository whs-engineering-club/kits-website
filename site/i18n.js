// Language: English or Spanish. The choice is remembered per browser; a first visit follows the
// browser's language. Interface text is written inline as t('English', 'Español'); kit content
// comes from data.js / data-es.js (built from data/es.mjs) and 3D captions from labels-es.js.
import LABELS_ES from './labels-es.js';

const KEY = 'kits-lang';
const saved = (() => { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } })();
export let lang = saved === 'es' || saved === 'en' ? saved : (navigator.language || '').toLowerCase().startsWith('es') ? 'es' : 'en';

export const isEs = () => lang === 'es';
export const t = (en, es) => (lang === 'es' ? es : en);
export const label3d = (text) => (lang === 'es' ? LABELS_ES[text] ?? text : text);

export function setLang(next) {
  lang = next === 'es' ? 'es' : 'en';
  try { localStorage.setItem(KEY, JSON.stringify(lang)); } catch { /* private mode */ }
  applyDocument();
}

// The parts of index.html that live outside the rendered page.
export function applyDocument() {
  document.documentElement.lang = lang;
  const skip = document.querySelector('.skip');
  if (skip) skip.textContent = t('Skip to content', 'Saltar al contenido');
  document.querySelector('meta[name="description"]')?.setAttribute('content', t(
    'Low-cost engineering kits, lesson plans and 3D step-by-step builds for Title I elementary and middle school classrooms, from the WHS Engineering Club.',
    'Kits de ingeniería de bajo costo, planes de clase y construcciones paso a paso en 3D para salones de primaria y secundaria Title I, del Club de Ingeniería de WHS.',
  ));
}
