import { formatHeure, jourDansSaison, NOM_SAISON, saisonDu, anneeDu } from '../core/sim/calendrier';
import { niveauDe } from '../core/sim/regles';
import { ENERGIE_MAX } from '../core/types';
import type { App } from './app';
import { img } from './assets';
import { creerCompteur } from './compteur';
import { Cache, h } from './dom';

export interface Hud {
  el: HTMLElement;
  maj(): void;
}

export function creerHud(app: App, actions: { sac(): void; journal(): void; reglages(): void }): Hud {
  const cache = new Cache();
  const saison = h('span', { class: 'hud-saison' });
  const jour = h('span', { class: 'hud-jour' });
  const meteo = img('soleil', 'hud-meteo', 'Météo');
  const heure = h('span', { class: 'hud-heure' });
  const pieces = h('span', { class: 'hud-pieces-n', 'data-test': 'pieces' });
  const energieBarre = h('div', { class: 'hud-energie-barre' });
  const energieN = h('span', { class: 'hud-energie-n' });
  const niveau = h('span', { class: 'hud-niveau' });
  const compteur = creerCompteur(pieces);

  const bouton = (cle: string, label: string, fn: () => void, test: string): HTMLButtonElement => {
    const b = h('button', { class: 'hud-bouton', type: 'button', 'aria-label': label, 'data-test': test }, img(cle, 'hud-bouton-img'), h('span', { text: label }));
    b.addEventListener('click', fn);
    return b;
  };

  const el = h(
    'header',
    { class: 'hud' },
    h('div', { class: 'hud-date panneau-mini' }, h('div', { class: 'hud-ligne' }, saison, jour), h('div', { class: 'hud-ligne' }, meteo, heure, niveau)),
    h(
      'div',
      { class: 'hud-ressources' },
      h('div', { class: 'hud-pieces panneau-mini' }, img('piece', 'hud-ico'), pieces),
      h('div', { class: 'hud-energie panneau-mini', title: 'Énergie' }, img('energie', 'hud-ico'), h('div', { class: 'hud-energie-fond' }, energieBarre), energieN),
    ),
    h('div', { class: 'hud-boutons' }, bouton('panier', 'Sac', actions.sac, 'sac'), bouton('coeur', 'Journal', actions.journal, 'journal'), bouton('gant', 'Options', actions.reglages, 'options')),
  );

  return {
    el,
    maj() {
      const e = app.etat;
      const s = saisonDu(e.jour);
      cache.texte(saison, NOM_SAISON[s]);
      cache.texte(jour, `Jour ${jourDansSaison(e.jour)} · An ${anneeDu(e.jour)}`);
      cache.attr(meteo, 'src', img(e.meteo).src);
      cache.texte(heure, formatHeure(e.heure));
      cache.texte(niveau, `Niv. ${niveauDe(e.xp)}`);
      compteur.viser(e.pieces);
      cache.style(energieBarre, '--ratio', String(e.energie / ENERGIE_MAX));
      cache.texte(energieN, String(e.energie));
      cache.classe(el, 'fatigue', e.energie < 20);
      cache.classe(el, 'tard', e.heure >= 23 * 60);
    },
  };
}
