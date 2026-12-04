import { h } from '../dom';

/** Les quatre saisons imprimées au dos du sachet, comme le calendrier de semis d'un almanach. */
export const SAISONS_SACHET = ['Printemps', 'Été', 'Automne', 'Hiver'] as const;

/**
 * Le menu est un sachet de graines de l'almanach : bord dentelé, bandeau en vichy, nom du jardin
 * en Gloock, calendrier des saisons, et la signature de Tante Odile à la plume.
 */
export function creerSachet(titre: string, sousTitre: string): HTMLElement {
  return h(
    'div',
    { class: 'sachet logo' },
    h('div', { class: 'sachet-tete' }, h('span', { class: 'sachet-marque', text: 'Almanach du bocage' }), h('span', { class: 'sachet-numero', text: 'Graines de Tilleul-les-Prés' })),
    h('h1', { class: 'sachet-titre', text: titre }),
    h('p', { class: 'sachet-sous', text: sousTitre }),
    h('ol', { class: 'sachet-saisons', 'aria-label': 'Quatre saisons de douze jours' }, ...SAISONS_SACHET.map((s) => h('li', { text: s }))),
    h('p', { class: 'sachet-signature', text: 'de la part de Tante Odile' }),
  );
}
