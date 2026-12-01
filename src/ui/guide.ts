/**
 * Main fantôme du premier geste : un dessin posé sur la parcelle désignée par le module pur `guide`.
 * Elle ne prend aucun toucher (pointer-events: none) : on touche la parcelle « à travers » elle.
 */
import { COTE_GRILLE } from '../core/types';
import type { Guidage } from '../core/guide/guide';

const SVG = 'http://www.w3.org/2000/svg';

function trace(d: string, attrs: Record<string, string>): SVGPathElement {
  const p = document.createElementNS(SVG, 'path');
  p.setAttribute('d', d);
  for (const [k, v] of Object.entries(attrs)) p.setAttribute(k, v);
  return p;
}

/** Dessine la main (index tendu vers le haut, bout du doigt en haut à gauche du dessin). */
export function creerMainFantome(): SVGSVGElement {
  const svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('viewBox', '0 0 64 80');
  svg.setAttribute('class', 'main-fantome cache');
  svg.setAttribute('aria-hidden', 'true');
  svg.dataset['test'] = 'main-fantome';
  svg.append(
    // ondes du toucher autour du bout du doigt
    trace('M14 12a16 16 0 0 1 4-8M46 12a16 16 0 0 0-4-8', { class: 'main-ondes', fill: 'none', stroke: '#fff6dc', 'stroke-width': '4', 'stroke-linecap': 'round' }),
    trace('M24 40V12a6 6 0 0 1 12 0v20l13 3a7 7 0 0 1 5 7v10c0 11-7 20-18 20h-4c-6 0-10-3-13-8L9 49a5 5 0 0 1 8-6l7 7z', { fill: '#fff6dc', stroke: '#5a3b2a', 'stroke-width': '4', 'stroke-linejoin': 'round' }),
    trace('M36 34v8M43 36v7', { fill: 'none', stroke: '#5a3b2a', 'stroke-width': '3', 'stroke-linecap': 'round', opacity: '0.45' }),
  );
  return svg;
}

/**
 * Pose la main sur la parcelle désignée (ou la cache) et éclaire cette parcelle.
 * Les positions sont en pourcentage de la grille : rien à recalculer quand l'écran change de taille.
 */
export function placerGuide(main: SVGSVGElement, cases: readonly HTMLElement[], g: Guidage | null): void {
  cases.forEach((c, i) => c.classList.toggle('guide-cible', g?.parcelle === i));
  main.classList.toggle('cache', !g);
  if (!g) return;
  const x = g.parcelle % COTE_GRILLE;
  const y = Math.floor(g.parcelle / COTE_GRILLE);
  main.style.setProperty('--gx', String((x + 0.5) / COTE_GRILLE));
  main.style.setProperty('--gy', String((y + 0.5) / COTE_GRILLE));
}
