import { exporter, importer } from '../../core/save/sauvegarde';
import type { App } from '../app';
import { h } from '../dom';
import { confirmer, ouvrirModale } from '../modale';
import { toast } from '../toasts';

export function ouvrirReglages(app: App): void {
  const m = ouvrirModale(app, { titre: 'Options', classe: 'grande' });
  const bascule = (nom: string, cle: 'musique' | 'sons' | 'vibrations'): HTMLElement => {
    const b = h('button', { class: 'bascule', type: 'button', 'aria-pressed': String(app.sauvegarde.reglages[cle]), 'data-test': `reglage-${cle}` }, h('span', { text: nom }), h('i', {}));
    b.addEventListener('click', () => {
      app.modifierReglages({ [cle]: !app.sauvegarde.reglages[cle] });
      b.setAttribute('aria-pressed', String(app.sauvegarde.reglages[cle]));
    });
    return b;
  };
  const vitesse = h('button', { class: 'bascule', type: 'button', 'aria-pressed': String(app.sauvegarde.reglages.vitesseTexte === 2) }, h('span', { text: 'Texte rapide' }), h('i', {}));
  vitesse.addEventListener('click', () => {
    app.modifierReglages({ vitesseTexte: app.sauvegarde.reglages.vitesseTexte === 2 ? 1 : 2 });
    vitesse.setAttribute('aria-pressed', String(app.sauvegarde.reglages.vitesseTexte === 2));
  });
  const zone = h('textarea', { class: 'code-sauvegarde', rows: 3, placeholder: 'Colle ici un code de sauvegarde…', 'aria-label': 'Code de sauvegarde' });
  const bExport = h('button', { class: 'btn petit', type: 'button', text: 'Exporter ma partie' });
  bExport.addEventListener('click', () => {
    app.sauver();
    zone.value = exporter(app.sauvegarde);
    zone.select();
    void navigator.clipboard?.writeText(zone.value).then(() => toast(app, 'Code copié dans le presse-papiers.'), () => {});
  });
  const bImport = h('button', { class: 'btn petit', type: 'button', text: 'Importer' });
  bImport.addEventListener('click', () => {
    const s = importer(zone.value);
    if (!s) {
      toast(app, 'Ce code n’est pas valide.');
      return;
    }
    confirmer(app, 'Importer cette partie ?', 'La partie actuelle sera remplacée.', 'Importer', () => {
      app.remplacer(s);
      m.fermer();
      app.aller({ ecran: 'titre' });
    });
  });
  const bTitre = h('button', { class: 'btn', type: 'button', text: 'Retour à l’écran titre', 'data-test': 'retour-titre' });
  bTitre.addEventListener('click', () => {
    app.sauver();
    m.fermer();
    app.aller({ ecran: 'titre' });
  });
  m.corps.append(
    bascule('Musique', 'musique'),
    bascule('Sons', 'sons'),
    bascule('Vibrations', 'vibrations'),
    vitesse,
    h('h3', { class: 'sac-categorie', text: 'Sauvegarde' }),
    h('p', { class: 'aide', text: 'La partie est sauvegardée automatiquement sur cet appareil. Pour la transférer, exporte un code puis colle-le sur l’autre appareil.' }),
    zone,
    h('div', { class: 'rangee-boutons' }, bExport, bImport),
    h('div', { class: 'rangee-boutons' }, bTitre),
    h('p', { class: 'credits', text: 'Clos-Fleuri · un jeu original de Kevin Creations. Illustrations peintes générées pour le jeu, musique et sons synthétisés en direct.' }),
  );
}
