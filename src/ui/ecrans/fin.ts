import type { App, Ecran } from '../app';
import { audio } from '../audio';
import { img, url } from '../assets';
import { h } from '../dom';
import { lignesDeFete } from '../../core/guide/praise';
import { VILLAGEOIS } from '../../core/content/villageois';

export function ecranFin(app: App): Ecran {
  const e = app.etat;
  const continuer = h('button', { class: 'btn primaire principal', type: 'button', text: 'Continuer à cultiver', 'data-test': 'continuer-apres-fin' });
  continuer.addEventListener('click', () => app.aller({ ecran: 'jeu', lieu: 'ferme' }));
  audio.jouer('fanfare');
  audio.lancerMusique('titre');
  const el = h(
    'div',
    { class: 'ecran-fin', style: `background-image:url(${url('fin')})` },
    // Les éléments arrivent en file (un toutes les 300 ms) ; le bouton est là tout de suite.
    h('div', { class: 'fin-carte panneau' },
      h('h1', { text: 'La fête des moissons' }),
      h('p', { class: 'file', style: '--i:1', text: 'Les ailes neuves du Moulin des Quatre Vents tournent sous les étoiles. Tout Tilleul-les-Prés danse autour des lanternes.' }),
      h('div', { class: 'fin-portraits file', style: '--i:2' }, ...VILLAGEOIS.map((v) => img(v.image, 'fin-portrait', v.nom)), img('biscotte', 'fin-portrait')),
      h('p', { class: 'file', style: '--i:3', text: 'Tante Odile serait si fière de toi.' }),
      ...lignesDeFete(e).map((l, i) => h('p', { class: `fin-stats file fin-${l.genre}`, style: `--i:${4 + i}`, text: l.texte })),
      continuer,
    ),
  );
  return { el };
}
