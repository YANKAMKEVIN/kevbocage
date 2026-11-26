import type { App, Ecran } from '../app';
import { audio } from '../audio';
import { img, url } from '../assets';
import { h } from '../dom';
import { formatDate } from '../../core/sim/calendrier';
import { VILLAGEOIS } from '../../core/content/villageois';

export function ecranFin(app: App): Ecran {
  const e = app.etat;
  const continuer = h('button', { class: 'btn primaire grand', type: 'button', text: 'Continuer à cultiver', 'data-test': 'continuer-apres-fin' });
  continuer.addEventListener('click', () => app.aller({ ecran: 'jeu', lieu: 'ferme' }));
  audio.jouer('fanfare');
  audio.lancerMusique('titre');
  const el = h(
    'div',
    { class: 'ecran-fin', style: `background-image:url(${url('fin')})` },
    h('div', { class: 'fin-carte panneau' },
      h('h1', { text: 'La fête des moissons' }),
      h('p', { text: 'Les ailes neuves du Moulin des Quatre Vents tournent sous les étoiles. Tout Tilleul-les-Prés danse autour des lanternes, et quelque part, le vent semble rire.' }),
      h('p', { text: 'Tante Odile serait si fière de toi.' }),
      h('div', { class: 'fin-portraits' }, ...VILLAGEOIS.map((v) => img(v.image, 'fin-portrait', v.nom)), img('biscotte', 'fin-portrait')),
      h('p', { class: 'fin-stats', text: `Moulin restauré le ${formatDate(e.jour)} · ${e.stats.recoltes} récoltes · ${e.stats.piecesGagnees.toLocaleString('fr-FR')} pièces gagnées · ${e.stats.cadeaux} cadeaux offerts` }),
      continuer,
    ),
  );
  return { el };
}
