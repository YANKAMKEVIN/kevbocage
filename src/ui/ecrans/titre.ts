import type { App, Ecran } from '../app';
import { audio } from '../audio';
import { url } from '../assets';
import { h } from '../dom';
import { confirmer } from '../modale';
import { toast } from '../toasts';
import { formatDate } from '../../core/sim/calendrier';
import { ouvrirReglages } from './reglages';
import { VERSION } from '../../native/version';
import { planter } from '../habillage/pousse';
import { creerSachet } from '../habillage/sachet';
import { legendeReprise, MENU_TITRE } from '../habillage/vocabulaire';

/**
 * Accueil : l'illustration, un sachet de graines de l'almanach qui porte le nom du jardin, et une seule
 * étiquette plantée sous le pouce (centrée vers 75 % de la hauteur) : « Bêcher », avec la date de la
 * partie en cours s'il y en a une. Le reste (nouvelle partie, options) passe en étiquettes discrètes.
 * Téléphone couché : l'illustration devient une planche posée sur la nappe en vichy, à gauche.
 */
export function ecranTitre(app: App): Ecran {
  const partie = app.sauvegarde.partie;
  const nouvelle = (): void => {
    audio.deverrouiller();
    const go = (): void => {
      app.nouvellePartie();
      // Droit à la ferme : la main fantôme désigne la première parcelle. La lettre d'Odile se lit au journal.
      app.aller({ ecran: 'jeu', lieu: 'ferme' });
      toast(app, 'Tante Odile t’a laissé sa ferme. Sa lettre t’attend dans le journal.');
    };
    if (partie) confirmer(app, 'Recommencer ?', 'Ta ferme actuelle sera effacée de cet appareil.', 'Recommencer', go);
    else go();
  };
  const principal = planter(partie
    ? h('button', { class: 'btn primaire principal', type: 'button', 'data-test': 'continuer' }, h('span', { text: MENU_TITRE.reprendre }), h('small', { text: legendeReprise(formatDate(partie.jour)) }))
    : h('button', { class: 'btn primaire principal', type: 'button', 'data-test': 'nouvelle-partie' }, h('span', { text: MENU_TITRE.nouvelle })));
  principal.addEventListener('click', partie ? () => {
    audio.deverrouiller();
    app.aller({ ecran: 'jeu', lieu: 'ferme' });
  } : nouvelle);
  const recommencer = partie ? h('button', { class: 'btn discret', type: 'button', text: MENU_TITRE.recommencer, 'data-test': 'nouvelle-partie' }) : null;
  recommencer?.addEventListener('click', nouvelle);
  const options = h('button', { class: 'btn discret', type: 'button', text: MENU_TITRE.options, 'data-test': 'options-titre' });
  options.addEventListener('click', () => ouvrirReglages(app));
  const el = h(
    'div',
    { class: 'ecran-titre' },
    h('div', { class: 'titre-planche', style: `background-image:url(${url('titre')})` }),
    creerSachet('Clos-Fleuri', 'la ferme des Quatre Vents'),
    h('div', { class: 'titre-boutons pouce' }, principal, h('div', { class: 'titre-discrets' }, recommencer, options)),
    h('p', { class: 'titre-pied', text: `Un jeu Kevin Creations · v${VERSION}` }),
  );
  audio.lancerMusique('titre');
  return { el };
}
