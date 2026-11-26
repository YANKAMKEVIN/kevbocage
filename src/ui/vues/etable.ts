import { ANIMAUX } from '../../core/content/commerce';
import { objet } from '../../core/content/objets';
import { compter } from '../../core/sim/inventaire';
import type { App } from '../app';
import { img, url } from '../assets';
import { h } from '../dom';
import { centreScene } from '../position';
import { afficherEvenements } from '../toasts';
import type { Vue } from './vue';

export function vueEtable(app: App, allerBoutique: () => void): Vue {
  const decor = h('div', { class: 'decor', style: `background-image:url(${url('etable')})` });
  const liste = h('div', { class: 'animaux' });
  const infos = h('p', { class: 'bandeau panneau' });
  const tout = h('button', { class: 'btn primaire', type: 'button', text: 'Soigner tout le monde', 'data-test': 'soins' });
  tout.addEventListener('click', () => afficherEvenements(app, app.agir({ type: 'soins' }).evenements, centreScene(app, tout)));
  const el = h('div', { class: 'vue vue-etable' }, decor, infos, liste, h('div', { class: 'rangee-boutons bas' }, tout));
  return {
    el,
    maj() {
      const e = app.etat;
      infos.textContent = `Foin en réserve : ${compter(e.sac, 'foin')}. Nourris et caresse tes animaux chaque jour : un animal heureux donne de meilleurs produits.`;
      tout.toggleAttribute('disabled', e.animaux.length === 0);
      if (e.animaux.length === 0) {
        const b = h('button', { class: 'btn primaire', type: 'button', text: 'Aller acheter une poule' });
        b.addEventListener('click', allerBoutique);
        liste.replaceChildren(h('div', { class: 'vide panneau' }, h('p', { text: 'L’étable est bien calme… La graineterie du village vend des poules.' }), b));
        return;
      }
      liste.replaceChildren(
        ...e.animaux.map((a) => {
          const def = ANIMAUX[a.type];
          const image = img(a.type, `animal-img ${a.produitPret ? 'pret' : ''}`, a.nom);
          const bouton = (texte: string, fait: boolean, fn: () => void, test: string): HTMLButtonElement => {
            const b = h('button', { class: `btn petit ${fait ? 'fait' : ''}`, type: 'button', text: texte, 'data-test': test });
            b.addEventListener('click', fn);
            return b;
          };
          return h(
            'div',
            { class: 'animal panneau-mini', 'data-animal': String(a.id) },
            image,
            h('div', { class: 'animal-texte' },
              h('strong', { text: a.nom }),
              h('small', { text: `${def.nom} · bonheur ${a.affection}/100` }),
              h('div', { class: 'jauge' }, h('div', { class: 'jauge-rempli', style: `--ratio:${a.affection / 100}` })),
            ),
            h('div', { class: 'animal-actions' },
              bouton(a.nourri ? 'Nourri ✓' : 'Nourrir', a.nourri, () => afficherEvenements(app, app.agir({ type: 'nourrir', animal: a.id }).evenements), 'nourrir'),
              bouton(a.caresse ? 'Câliné ✓' : 'Caresser', a.caresse, () => afficherEvenements(app, app.agir({ type: 'caresser', animal: a.id }).evenements), 'caresser'),
              a.produitPret
                ? bouton(`Ramasser ${objet(def.produit).nom.toLowerCase()}`, false, () => afficherEvenements(app, app.agir({ type: 'ramasser', animal: a.id }).evenements, centreScene(app, image)), 'ramasser')
                : null,
            ),
          );
        }),
      );
    },
  };
}
