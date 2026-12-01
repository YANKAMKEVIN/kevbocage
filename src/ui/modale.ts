import type { App } from './app';
import { audio } from './audio';
import { h } from './dom';
import { ouvrirCalque } from './focus';

let compteur = 0;

export interface Modale {
  el: HTMLElement;
  corps: HTMLElement;
  fermer(): void;
}

export interface OptionsModale {
  titre?: string;
  classe?: string;
  fermable?: boolean;
  surFermeture?: () => void;
}

/** Panneau modal (papier crème), fermeture au clic hors panneau ou sur la croix. */
export function ouvrirModale(app: App, o: OptionsModale = {}): Modale {
  const corps = h('div', { class: 'modale-corps' });
  const idTitre = `modale-titre-${++compteur}`;
  const panneau = h('div', { class: `modale panneau ${o.classe ?? ''}`, role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': o.titre ? idTitre : undefined });
  if (o.titre) panneau.append(h('h2', { class: 'modale-titre', text: o.titre, id: idTitre }));
  panneau.append(corps);
  const fond = h('div', { class: 'modale-fond' }, panneau);
  let fermee = false;
  let liberer = (): void => {};
  const fermer = (): void => {
    if (fermee) return;
    fermee = true;
    liberer();
    fond.classList.add('sortie');
    window.setTimeout(() => fond.remove(), 200);
    o.surFermeture?.();
  };
  if (o.fermable !== false) {
    const croix = h('button', { class: 'modale-croix', type: 'button', 'aria-label': 'Fermer', text: '✕' });
    // Une fenêtre s'ouvre dès l'appui (pointerdown) : si la croix apparaît sous le doigt, le clic du relâchement
    // ne doit pas la refermer aussitôt. La croix n'obéit qu'à un appui commencé sur elle (ou au clavier : detail 0).
    let appuyee = false;
    croix.addEventListener('pointerdown', () => {
      appuyee = true;
    });
    croix.addEventListener('click', (e) => {
      if (e.detail !== 0 && !appuyee) return;
      audio.jouer('clic');
      fermer();
    });
    panneau.append(croix);
    fond.addEventListener('pointerdown', (e) => {
      if (e.target === fond) fermer();
    });
  }
  app.calqueModale.append(fond);
  // Clavier : le focus entre dans la fenêtre, Tab y reste, Échap la ferme, puis le focus revient au bouton d'origine.
  liberer = ouvrirCalque(panneau, o.fermable !== false ? () => {
    audio.jouer('clic');
    fermer();
  } : null);
  return { el: panneau, corps, fermer };
}

/** Confirmation simple à deux boutons. */
export function confirmer(app: App, titre: string, texte: string, oui: string, surOui: () => void): void {
  const m = ouvrirModale(app, { titre, classe: 'petite' });
  const bOui = h('button', { class: 'btn primaire', type: 'button', text: oui });
  const bNon = h('button', { class: 'btn', type: 'button', text: 'Annuler' });
  bOui.addEventListener('click', () => {
    m.fermer();
    surOui();
  });
  bNon.addEventListener('click', () => m.fermer());
  m.corps.append(h('p', { text: texte }), h('div', { class: 'rangee-boutons' }, bNon, bOui));
  // Au clavier, le choix prudent est proposé d'abord.
  bNon.focus({ preventScroll: true });
}
