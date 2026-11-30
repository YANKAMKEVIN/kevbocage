import { objet } from '../../core/content/objets';
import { VILLAGEOIS } from '../../core/content/villageois';
import { decoder } from '../../core/sim/inventaire';
import { coeurs, estAnniversaire, villageOuvert } from '../../core/sim/village';
import type { App } from '../app';
import { img, url } from '../assets';
import { Cache, h } from '../dom';
import { conserverFocus } from '../focus';
import { ouvrirModale } from '../modale';
import { afficherEvenements } from '../toasts';
import { ouvrirSac } from './sac';
import type { Vue } from './vue';

export function rangCoeurs(amitie: number): HTMLElement {
  const n = coeurs(amitie);
  return h('div', { class: 'coeurs', 'aria-label': `${n} cœurs sur 10` }, ...Array.from({ length: 10 }, (_, i) => img(i < n ? 'coeur' : 'coeur_vide', 'coeur-img')));
}

export function vueVillage(app: App, allerBoutique: () => void): Vue {
  const cache = new Cache();
  const decor = h('div', { class: 'decor', style: `background-image:url(${url('village')})` });
  const groupe = h('div', { class: 'villageois-groupe' });
  const fermeture = h('div', { class: 'bandeau panneau cache', text: 'La nuit est tombée, tout le monde est rentré se coucher. Reviens demain !' });
  const commandesN = h('span', { class: 'pastille' });

  const cartes = VILLAGEOIS.map((v) => {
    const coeursEl = h('div', {});
    const etat = h('span', { class: 'villageois-etat' });
    const carte = h(
      'button',
      { class: 'villageois-carte', type: 'button', 'data-villageois': v.id },
      img(v.image, 'villageois-portrait', v.nom),
      h('div', { class: 'villageois-plaque' }, h('strong', { text: v.nom }), h('small', { text: v.metier }), coeursEl),
      etat,
    );
    carte.addEventListener('click', () => ouvrirVillageois(v.id));
    groupe.append(carte);
    return { v, carte, coeursEl, etat };
  });

  function ouvrirVillageois(id: string): void {
    const v = VILLAGEOIS.find((x) => x.id === id);
    if (!v) return;
    const m = ouvrirModale(app, { classe: 'fiche-villageois' });
    const rendre = (): void => {
      const r = app.etat.relations[id];
      if (!r) return;
      const parler = h('button', { class: 'btn primaire', type: 'button', text: r.parleAujourdhui ? 'Bavarder encore' : 'Parler', 'data-test': 'parler' });
      const offrir = h('button', { class: 'btn', type: 'button', text: r.cadeauAujourdhui ? 'Cadeau offert ✓' : 'Offrir un cadeau', 'data-test': 'offrir' });
      offrir.toggleAttribute('disabled', r.cadeauAujourdhui);
      const bulle = h('p', { class: 'fiche-bulle', text: estAnniversaire(app.etat, id) ? 'C’est son anniversaire aujourd’hui ! Un cadeau compte triple.' : `« ${v.repliques[0]} »` });
      parler.addEventListener('click', () => {
        const res = app.agir({ type: 'parler', villageois: id });
        const msg = res.evenements.find((e) => e.type === 'message');
        if (msg && msg.type === 'message') bulle.textContent = msg.texte.replace(`${v.nom} : `, '');
        afficherEvenements(app, res.evenements.filter((e) => e.type !== 'message'));
        majFiche();
      });
      offrir.addEventListener('click', () => {
        ouvrirSac(app, {
          titre: `Offrir à ${v.nom}`,
          filtre: (o) => !['machine', 'outil'].includes(objet(o).categorie),
          surChoix: (cle, sac) => {
            sac.fermer();
            const res = app.agir({ type: 'offrir', villageois: id, cle });
            const msg = res.evenements.find((e) => e.type === 'message');
            if (msg && msg.type === 'message') bulle.textContent = msg.texte.replace(`${v.nom} : `, '');
            afficherEvenements(app, res.evenements.filter((e) => e.type !== 'message'));
            majFiche();
          },
        });
      });
      const connus = [...v.aime, ...v.apprecie].filter((o) => o !== 'herbes');
      const coeurNode = h('div', { class: 'fiche-coeurs' });
      const majFiche = (): void => {
        const rr = app.etat.relations[id];
        coeurNode.replaceChildren(rangCoeurs(rr?.amitie ?? 0));
        parler.textContent = rr?.parleAujourdhui ? 'Bavarder encore' : 'Parler';
        offrir.textContent = rr?.cadeauAujourdhui ? 'Cadeau offert ✓' : 'Offrir un cadeau';
        offrir.toggleAttribute('disabled', !!rr?.cadeauAujourdhui);
      };
      majFiche();
      m.corps.replaceChildren(
        h('div', { class: 'fiche-entete' }, img(v.image, 'fiche-portrait'), h('div', {}, h('h2', { class: 'modale-titre', text: v.nom }), h('p', { class: 'fiche-metier', text: v.metier }), coeurNode)),
        bulle,
        h('div', { class: 'rangee-boutons' }, parler, offrir),
        h('p', { class: 'fiche-gouts' }, h('strong', { text: 'Aime : ' }), ...connus.slice(0, 5).map((o) => img(objet(o).image, 'mini-ico', objet(o).nom))),
      );
    };
    rendre();
  }

  function ouvrirCommandes(): void {
    const m = ouvrirModale(app, { titre: 'Tableau des commandes', classe: 'grande' });
    const rendre = (): void => conserverFocus(m.el, remplir);
    const remplir = (): void => {
      const cmd = app.etat.commandes;
      m.corps.replaceChildren(
        h('p', { class: 'aide', text: 'Les villageois épinglent ici leurs demandes. Livre-les avant la date pour gagner des pièces et leur amitié.' }),
        ...(cmd.length === 0
          ? [h('p', { class: 'vide', text: 'Aucune commande pour l’instant. Repasse demain !' })]
          : cmd.map((c) => {
              const v = VILLAGEOIS.find((x) => x.id === c.villageois);
              const livrer = h('button', { class: 'btn primaire petit', type: 'button', text: 'Livrer', 'data-test': 'livrer-commande' });
              livrer.addEventListener('click', () => {
                afficherEvenements(app, app.agir({ type: 'livrerCommande', id: c.id }).evenements);
                rendre();
              });
              const dispo = Object.entries(app.etat.sac).filter(([k]) => decoder(k).id === c.objet).reduce((t, [, n]) => t + n, 0);
              return h(
                'div',
                { class: 'commande panneau-mini' },
                img(v?.image ?? 'biscotte', 'commande-portrait'),
                h('div', { class: 'commande-texte' }, h('strong', { text: v?.nom ?? '' }), h('span', { text: `voudrait ${c.quantite} × ${objet(c.objet).nom} (tu en as ${dispo})` }), h('small', { text: `Jusqu’au jour ${(c.expire % 12) + 1} · ${c.recompense} pièces` })),
                img(objet(c.objet).image, 'commande-objet'),
                livrer,
              );
            })),
      );
    };
    rendre();
  }

  const bBoutique = h('button', { class: 'lieu-bouton', type: 'button', 'data-test': 'aller-boutique' }, img('graines', 'lieu-bouton-img'), h('span', { text: 'Boutiques' }));
  bBoutique.addEventListener('click', allerBoutique);
  const bCommandes = h('button', { class: 'lieu-bouton', type: 'button', 'data-test': 'commandes' }, img('panier', 'lieu-bouton-img'), h('span', { text: 'Commandes' }), commandesN);
  bCommandes.addEventListener('click', ouvrirCommandes);

  const el = h('div', { class: 'vue vue-village' }, decor, h('div', { class: 'lieu-actions' }, bBoutique, bCommandes), groupe, fermeture);
  return {
    el,
    maj() {
      const e = app.etat;
      const ouvert = villageOuvert(e);
      cache.classe(groupe, 'cache', !ouvert);
      cache.classe(fermeture, 'cache', ouvert);
      cache.texte(commandesN, e.commandes.length ? String(e.commandes.length) : '');
      for (const c of cartes) {
        const r = e.relations[c.v.id];
        if (!r) continue;
        const n = coeurs(r.amitie);
        if (c.coeursEl.dataset['n'] !== String(n)) {
          c.coeursEl.dataset['n'] = String(n);
          c.coeursEl.replaceChildren(rangCoeurs(r.amitie));
        }
        cache.texte(c.etat, estAnniversaire(e, c.v.id) ? '★' : !r.parleAujourdhui ? '…' : '');
      }
    },
  };
}
