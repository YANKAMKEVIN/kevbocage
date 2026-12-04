import { h } from '../dom';

/**
 * Mouvement signature : une pousse sort de l'étiquette plantée et se balance doucement au repos
 * (transform seulement ; arrêtée sous prefers-reduced-motion, voir habillage/pousse.css). Décor pur :
 * cachée aux lecteurs d'écran, elle ne prend aucun toucher.
 */
const SVG = `<svg viewBox="0 0 64 68" width="64" height="68" focusable="false">
<path d="M32 68 C32 54 33 42 32 28" fill="none" stroke="#3a2a18" stroke-width="7" stroke-linecap="round"/>
<path d="M32 68 C32 54 33 42 32 28" fill="none" stroke="#5e8f3e" stroke-width="3.5" stroke-linecap="round"/>
<path d="M32 40 C19 41 8 33 5 19 C19 18 30 25 32 40 Z" fill="#5e8f3e" stroke="#3a2a18" stroke-width="2.5" stroke-linejoin="round"/>
<path d="M32 32 C43 28 54 17 59 5 C45 6 34 15 32 32 Z" fill="#78ad52" stroke="#3a2a18" stroke-width="2.5" stroke-linejoin="round"/>
<path d="M12 23 C19 27 25 31 31 38 M53 10 C46 16 40 22 33 30" fill="none" stroke="#3a2a18" stroke-width="1.2" opacity="0.5"/>
<circle cx="32" cy="25" r="5.5" fill="#e58fa6" stroke="#3a2a18" stroke-width="2.2"/>
</svg>`;

export function creerPousse(): HTMLElement {
  return h('span', { class: 'pousse', 'aria-hidden': 'true', html: SVG });
}

/** Plante une pousse sur une étiquette (bouton principal) et la renvoie. */
export function planter<T extends HTMLElement>(etiquette: T): T {
  etiquette.classList.add('plantee');
  etiquette.append(creerPousse());
  return etiquette;
}
