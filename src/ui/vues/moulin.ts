import { CHANTIERS } from '../../core/content/moulin';
import { objet } from '../../core/content/objets';
import { compter } from '../../core/sim/inventaire';
import { besoinsRestants, chantierOuvert } from '../../core/sim/moulin';
import type { App } from '../app';
import { img, url } from '../assets';
import { Cache, h } from '../dom';
import { afficherEvenements } from '../toasts';
import type { Vue } from './vue';

export function vueMoulin(app: App): Vue {
  const cache = new Cache();
  const decor = h('div', { class: 'decor' });
  const liste = h('div', { class: 'chantiers' });
  const progres = h('div', { class: 'moulin-progres' });
  const el = h('div', { class: 'vue vue-moulin' }, decor, progres, liste);
  return {
    el,
    maj() {
      const e = app.etat;
      const finis = CHANTIERS.filter((c) => e.chantiers[c.id]?.fini).length;
      cache.style(decor, 'background-image', `url(${url(finis === CHANTIERS.length ? 'moulin_restaure' : 'moulin_ruine')})`);
      progres.replaceChildren(
        h('strong', { text: finis === CHANTIERS.length ? 'Le Moulin des Quatre Vents tourne à nouveau !' : `Moulin des Quatre Vents · ${finis}/4 chantiers` }),
        h('div', { class: 'jauge' }, h('div', { class: 'jauge-rempli', style: `--ratio:${finis / 4}` })),
      );
      liste.replaceChildren(
        ...CHANTIERS.map((c) => {
          const ch = e.chantiers[c.id];
          const ouvert = chantierOuvert(e, c.id);
          const besoins = besoinsRestants(e, c.id);
          const b = h('button', { class: 'btn primaire petit', type: 'button', text: 'Livrer', 'data-test': `livrer-${c.id}` });
          b.addEventListener('click', () => afficherEvenements(app, app.agir({ type: 'livrerChantier', chantier: c.id }).evenements));
          b.toggleAttribute('disabled', !ouvert || !!ch?.fini);
          return h(
            'div',
            { class: `chantier panneau ${ch?.fini ? 'fini' : ''} ${ouvert ? '' : 'ferme'}`, 'data-chantier': c.id },
            h('div', { class: 'chantier-entete' }, h('strong', { text: c.nom }), ch?.fini ? h('span', { class: 'tampon', text: 'Terminé' }) : b),
            h('small', { text: ouvert ? c.description : 'S’ouvrira quand les trois autres chantiers seront terminés.' }),
            h('div', { class: 'besoins' }, ...besoins.map((x) => {
              const dispo = x.id === 'pieces' ? e.pieces : compter(e.sac, x.id);
              const livre = x.total - x.reste;
              return h('span', { class: `besoin ${x.reste === 0 ? 'ok' : dispo >= x.reste ? 'pret' : ''}`, title: x.nom },
                img(x.id === 'pieces' ? 'piece' : objet(x.id).image, 'besoin-img'), `${livre}/${x.total}`);
            })),
            h('small', { class: 'chantier-recompense', text: `Récompense : ${c.recompense}` }),
          );
        }),
      );
    },
  };
}
