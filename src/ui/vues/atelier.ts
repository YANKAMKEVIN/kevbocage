import { MACHINES, MAX_MACHINES, RECETTES } from '../../core/content/atelier';
import { objet } from '../../core/content/objets';
import { a as possede, compter } from '../../core/sim/inventaire';
import type { App } from '../app';
import { img, url } from '../assets';
import { h } from '../dom';
import { centreScene } from '../position';
import { afficherEvenements } from '../toasts';
import { ouvrirSac } from './sac';
import type { Vue } from './vue';

export function vueAtelier(app: App): Vue {
  const decor = h('div', { class: 'decor', style: `background-image:url(${url('atelier')})` });
  const machines = h('div', { class: 'machines' });
  const recettes = h('div', { class: 'recettes' });
  const el = h('div', { class: 'vue vue-atelier' }, decor, h('div', { class: 'atelier-defile' }, h('h3', { class: 'titre-section', text: 'Machines' }), machines, h('h3', { class: 'titre-section', text: 'Établi' }), recettes));

  const rendreMachines = (): void => {
    const e = app.etat;
    if (e.machines.length === 0) {
      machines.replaceChildren(h('p', { class: 'vide panneau-mini', text: 'Aucune machine pour l’instant. Fabrique une conserverie sur l’établi !' }));
      return;
    }
    machines.replaceChildren(
      ...e.machines.map((m, i) => {
        const etat = m.sortie ? `${objet(m.sortie).nom} prêt !` : m.type === 'ruche' ? `Miel dans ${m.jours} j` : m.entree ? `${objet(m.entree).nom} · ${m.jours} j` : 'Vide : touche pour remplir';
        const b = h('button', { class: `machine panneau-mini ${m.sortie ? 'prete' : ''} ${m.entree ? 'occupee' : ''}`, type: 'button', 'data-machine': String(i) }, img(m.type, 'machine-img'), h('small', { text: etat }), m.sortie ? img(m.sortie, 'machine-sortie') : null);
        b.addEventListener('click', () => {
          if (m.sortie) {
            afficherEvenements(app, app.agir({ type: 'recuperer', machine: i }).evenements, centreScene(app, b));
          } else if (!m.entree && m.type !== 'ruche') {
            const def = MACHINES[m.type];
            ouvrirSac(app, {
              titre: `Remplir : ${objet(m.type).nom}`,
              filtre: (id) => def.produit(id) !== null,
              vide: objet(m.type).description ?? 'Rien ne convient.',
              surChoix: (cle, sac) => {
                sac.fermer();
                afficherEvenements(app, app.agir({ type: 'charger', machine: i, entree: cle.split('#')[0] ?? cle }).evenements);
              },
            });
          }
        });
        return b;
      }),
    );
  };

  const rendreRecettes = (): void => {
    const e = app.etat;
    recettes.replaceChildren(
      h('p', { class: 'aide', text: `Machines installées : ${e.machines.length}/${MAX_MACHINES}` }),
      ...RECETTES.map((r) => {
        const connue = e.recettes.includes(r.id);
        const ok = connue && possede(e.sac, r.ingredients);
        const b = h('button', { class: 'btn primaire petit', type: 'button', text: connue ? 'Fabriquer' : 'Plan inconnu', 'data-test': `fabriquer-${r.id}` });
        b.toggleAttribute('disabled', !ok);
        b.addEventListener('click', () => afficherEvenements(app, app.agir({ type: 'fabriquer', id: r.id }).evenements, centreScene(app, b)));
        return h(
          'div',
          { class: `recette panneau-mini ${connue ? '' : 'inconnue'}` },
          img(r.id, 'recette-img'),
          h('div', { class: 'recette-texte' },
            h('strong', { text: `${objet(r.id).nom}${r.quantite > 1 ? ` ×${r.quantite}` : ''}` }),
            h('small', { text: objet(r.id).description ?? '' }),
            h('div', { class: 'ingredients' }, ...Object.entries(r.ingredients).map(([id, n]) => h('span', { class: `ingredient ${compter(e.sac, id) >= n ? 'ok' : ''}` }, img(objet(id).image, 'mini-ico'), `${compter(e.sac, id)}/${n}`))),
          ),
          b,
        );
      }),
    );
  };

  return {
    el,
    maj() {
      rendreMachines();
      rendreRecettes();
    },
  };
}
