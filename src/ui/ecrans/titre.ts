import type { App, Ecran } from '../app';
import { audio } from '../audio';
import { url } from '../assets';
import { h } from '../dom';
import { confirmer } from '../modale';
import { formatDate } from '../../core/sim/calendrier';
import { ouvrirReglages } from './reglages';
import { VERSION } from '../../native/version';

export function ecranTitre(app: App): Ecran {
  const partie = app.sauvegarde.partie;
  const continuer = h('button', { class: 'btn primaire grand', type: 'button', 'data-test': 'continuer' }, h('span', { text: 'Continuer' }), partie ? h('small', { text: formatDate(partie.jour) }) : null);
  const nouvelle = h('button', { class: `btn grand ${partie ? '' : 'primaire'}`, type: 'button', text: 'Nouvelle partie', 'data-test': 'nouvelle-partie' });
  const options = h('button', { class: 'btn', type: 'button', text: 'Options' });
  continuer.addEventListener('click', () => {
    audio.deverrouiller();
    app.aller({ ecran: 'jeu', lieu: 'ferme' });
  });
  nouvelle.addEventListener('click', () => {
    audio.deverrouiller();
    const go = (): void => {
      app.nouvellePartie();
      app.aller({ ecran: 'intro' });
    };
    if (partie) confirmer(app, 'Recommencer ?', 'Ta ferme actuelle sera effacée de cet appareil.', 'Recommencer', go);
    else go();
  });
  options.addEventListener('click', () => ouvrirReglages(app));
  const el = h(
    'div',
    { class: 'ecran-titre', style: `background-image:url(${url('titre')})` },
    h('div', { class: 'logo' }, h('h1', { text: 'Clos-Fleuri' }), h('p', { text: 'la ferme des Quatre Vents' })),
    h('div', { class: 'titre-boutons' }, partie ? continuer : null, nouvelle, options),
    h('p', { class: 'titre-pied', text: `Un jeu Kevin Creations · v${VERSION}` }),
  );
  audio.lancerMusique('titre');
  return { el };
}
