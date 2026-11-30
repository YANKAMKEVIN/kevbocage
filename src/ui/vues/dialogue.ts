import { villageois } from '../../core/content/villageois';
import type { App } from '../app';
import { img } from '../assets';
import { h } from '../dom';
import { ouvrirCalque } from '../focus';

/**
 * Bulle de dialogue avec portrait et texte qui s'écrit.
 * Une touche termine la ligne, la suivante passe à la ligne d'après.
 */
export function dialogue(app: App, portrait: string, nom: string, lignes: string[], fin?: () => void): void {
  const texte = h('p', { class: 'dialogue-texte' });
  const suite = h('span', { class: 'dialogue-suite', text: '▼' });
  const boite = h(
    'div',
    { class: 'dialogue', role: 'dialog', 'aria-modal': 'true', 'aria-label': nom, 'data-test': 'dialogue' },
    img(portrait, 'dialogue-portrait'),
    h('div', { class: 'dialogue-bulle panneau' }, h('strong', { class: 'dialogue-nom', text: nom }), texte, suite),
  );
  const fond = h('div', { class: 'modale-fond dialogue-fond' }, boite);
  app.calqueModale.append(fond);
  let index = 0;
  let car = 0;
  let minuteur: number | null = null;
  const vitesse = app.sauvegarde.reglages.vitesseTexte === 2 ? 8 : 22;
  const ligne = (): string => lignes[index] ?? '';
  const ecrire = (): void => {
    car = 0;
    texte.textContent = '';
    suite.classList.remove('visible');
    const pas = (): void => {
      car += 2;
      texte.textContent = ligne().slice(0, car);
      if (car < ligne().length) minuteur = window.setTimeout(pas, vitesse);
      else {
        minuteur = null;
        suite.classList.add('visible');
      }
    };
    pas();
  };
  const avancer = (): void => {
    if (minuteur !== null) {
      window.clearTimeout(minuteur);
      minuteur = null;
      texte.textContent = ligne();
      suite.classList.add('visible');
      return;
    }
    index++;
    if (index >= lignes.length) {
      liberer();
      fond.classList.add('sortie');
      window.setTimeout(() => fond.remove(), 200);
      fin?.();
      return;
    }
    ecrire();
  };
  fond.addEventListener('click', avancer);
  // Clavier : Entrée, Espace ou Échap font avancer le dialogue (une touche maintenue ne saute pas tout).
  boite.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    e.preventDefault();
    if (!e.repeat) avancer();
  });
  const liberer = ouvrirCalque(boite, avancer);
  ecrire();
}

export function sceneVillageois(app: App, id: string, palier: number, fin?: () => void): void {
  const v = villageois(id);
  const s = v.scenes[palier];
  if (!s) return;
  dialogue(app, v.image, `${v.nom} · ${palier} cœurs`, s.texte, fin);
}
