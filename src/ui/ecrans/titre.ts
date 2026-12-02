import type { App, Ecran } from '../app';
import { audio } from '../audio';
import { url } from '../assets';
import { h } from '../dom';
import { confirmer } from '../modale';
import { toast } from '../toasts';
import { formatDate } from '../../core/sim/calendrier';
import { ouvrirReglages } from './reglages';
import { VERSION } from '../../native/version';

/**
 * Accueil à un seul gros bouton, sous le pouce (centré vers 75 % de la hauteur) : « Jouer » pour un nouveau joueur,
 * « Continuer » pour une partie en cours. Le reste (nouvelle partie, options) passe en boutons discrets.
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
  const principal = partie
    ? h('button', { class: 'btn primaire principal', type: 'button', 'data-test': 'continuer' }, h('span', { text: 'Continuer' }), h('small', { text: formatDate(partie.jour) }))
    : h('button', { class: 'btn primaire principal', type: 'button', text: 'Jouer', 'data-test': 'nouvelle-partie' });
  principal.addEventListener('click', partie ? () => {
    audio.deverrouiller();
    app.aller({ ecran: 'jeu', lieu: 'ferme' });
  } : nouvelle);
  const recommencer = partie ? h('button', { class: 'btn discret', type: 'button', text: 'Nouvelle partie', 'data-test': 'nouvelle-partie' }) : null;
  recommencer?.addEventListener('click', nouvelle);
  const options = h('button', { class: 'btn discret', type: 'button', text: 'Options', 'data-test': 'options-titre' });
  options.addEventListener('click', () => ouvrirReglages(app));
  const el = h(
    'div',
    { class: 'ecran-titre', style: `background-image:url(${url('titre')})` },
    h('div', { class: 'logo' }, h('h1', { text: 'Clos-Fleuri' }), h('p', { text: 'la ferme des Quatre Vents' })),
    h('div', { class: 'titre-boutons pouce' }, principal, h('div', { class: 'titre-discrets' }, recommencer, options)),
    h('p', { class: 'titre-pied', text: `Un jeu Kevin Creations · v${VERSION}` }),
  );
  audio.lancerMusique('titre');
  return { el };
}
