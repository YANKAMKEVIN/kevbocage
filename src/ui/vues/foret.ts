import { objet } from '../../core/content/objets';
import { saisonDu } from '../../core/sim/calendrier';
import type { ActionForet } from '../../core/sim/foret';
import { COUT_ENERGIE, MAX_CUEILLETTES } from '../../core/sim/regles';
import { cueilletteDe } from '../../core/sim/temps';
import type { App } from '../app';
import { img, url } from '../assets';
import { Cache, h } from '../dom';
import { centreScene } from '../position';
import { afficherEvenements } from '../toasts';
import type { Vue } from './vue';

export function vueForet(app: App): Vue {
  const cache = new Cache();
  const decor = h('div', { class: 'decor', style: `background-image:url(${url('foret')})` });
  const cartes = new Map<ActionForet, { el: HTMLButtonElement; image: HTMLImageElement; detail: HTMLElement }>();
  const defs: [ActionForet, string, string][] = [
    ['bois', 'Ramasser du bois', 'bois'],
    ['pierre', 'Casser des pierres', 'pierre'],
    ['cueillette', 'Cueillette', 'morille'],
    ['faucher', 'Faucher l’herbe', 'foin'],
  ];
  const grille = h('div', { class: 'foret-actions' });
  for (const [a, nom, image] of defs) {
    const im = img(image, 'foret-img');
    const detail = h('small', {});
    const b = h('button', { class: 'foret-carte panneau', type: 'button', 'data-foret': a }, im, h('strong', { text: nom }), detail);
    b.addEventListener('click', () => {
      const r = app.agir({ type: 'foret', action: a });
      afficherEvenements(app, r.evenements, r.ok ? centreScene(app, im) : undefined);
    });
    cartes.set(a, { el: b, image: im, detail });
    grille.append(b);
  }
  const el = h('div', { class: 'vue vue-foret' }, decor, h('p', { class: 'bandeau panneau', text: 'Le Bois des Murmures : bois, pierres, herbes folles et trésors de saison. Chaque sortie prend une demi-heure.' }), grille);
  return {
    el,
    maj() {
      const e = app.etat;
      const s = saisonDu(e.jour);
      const c = cueilletteDe(s);
      const carte = cartes.get('cueillette');
      if (carte) {
        cache.attr(carte.image, 'src', url(objet(c).image));
        cache.texte(carte.detail, `${objet(c).nom} · ${MAX_CUEILLETTES - e.cueillettesDuJour} restantes · ${COUT_ENERGIE.cueillette} énergie`);
      }
      const f = cartes.get('faucher');
      if (f) {
        cache.texte(f.detail, s === 'hiver' ? 'L’herbe dort sous la neige' : `Foin pour les animaux · ${COUT_ENERGIE.faucher} énergie`);
        cache.classe(f.el, 'grise', s === 'hiver');
      }
      const b = cartes.get('bois');
      if (b) cache.texte(b.detail, `3 à 5 bûches · ${COUT_ENERGIE.bois} énergie`);
      const p = cartes.get('pierre');
      if (p) cache.texte(p.detail, `3 à 4 pierres · ${COUT_ENERGIE.pierre} énergie`);
    },
  };
}
