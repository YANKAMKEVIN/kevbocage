import type { App } from './app';

/** Centre d'un élément en coordonnées logiques de la scène (la scène est mise à l'échelle par CSS). */
export function centreScene(app: App, el: Element): { x: number; y: number } {
  const s = app.scene.getBoundingClientRect();
  const r = el.getBoundingClientRect();
  const k = s.width / app.scene.offsetWidth || 1;
  return { x: (r.left + r.width / 2 - s.left) / k, y: (r.top + r.height / 2 - s.top) / k };
}
