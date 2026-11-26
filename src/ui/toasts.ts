import { objet } from '../core/content/objets';
import type { Evenement } from '../core/types';
import type { App } from './app';
import { img } from './assets';
import { h } from './dom';

const ETOILES = ['', '★', '★★'];

/** Bulle de message éphémère en haut de l'écran. */
export function toast(app: App, texte: string, classe = ''): void {
  const el = h('div', { class: `toast ${classe}`, text: texte });
  app.calqueToasts.append(el);
  while (app.calqueToasts.children.length > 3) app.calqueToasts.firstElementChild?.remove();
  window.setTimeout(() => el.classList.add('fin'), Math.max(2200, texte.length * 55));
  window.setTimeout(() => el.remove(), Math.max(2600, texte.length * 55 + 400));
}

/** Petit « +3 🪵 » qui s'envole depuis un point de la scène. */
export function envol(app: App, x: number, y: number, image: string, texte: string): void {
  const el = h('div', { class: 'envol', style: `left:${x}px;top:${y}px` }, img(image, 'envol-img'), h('span', { text: texte }));
  app.scene.append(el);
  window.setTimeout(() => el.remove(), 1100);
}

/** Affiche les événements textuels courants (messages, gains, niveaux). */
export function afficherEvenements(app: App, ev: Evenement[], origine?: { x: number; y: number }): void {
  let decalage = 0;
  for (const e of ev) {
    if (e.type === 'message') toast(app, e.texte);
    else if (e.type === 'gain' && e.objet !== 'pieces') {
      const nom = objet(e.objet).image;
      const q = e.qualite ? ` ${ETOILES[e.qualite]}` : '';
      if (origine) envol(app, origine.x, origine.y - decalage, nom, `+${e.quantite}${q}`);
      else toast(app, `+${e.quantite} ${objet(e.objet).nom}${q}`, 'gain');
      decalage += 36;
    } else if (e.type === 'pieces') {
      if (origine) envol(app, origine.x, origine.y - decalage, 'piece', `+${e.montant}`);
      decalage += 36;
    } else if (e.type === 'niveau') toast(app, `Niveau de fermier ${e.niveau} ! Tes récoltes seront plus belles.`, 'fete');
  }
}
