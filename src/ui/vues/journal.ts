import { CULTURES } from '../../core/content/cultures';
import { LETTRE_ENTIERE } from '../../core/content/lettre';
import { CHANTIERS } from '../../core/content/moulin';
import { OBJECTIFS } from '../../core/content/objectifs';
import { objet } from '../../core/content/objets';
import { VILLAGEOIS } from '../../core/content/villageois';
import { jourDansSaison, NOM_SAISON, saisonDu } from '../../core/sim/calendrier';
import { niveauDe, SEUILS_NIVEAU } from '../../core/sim/regles';
import { coeurs } from '../../core/sim/village';
import { SAISONS, JOURS_PAR_SAISON } from '../../core/types';
import type { App } from '../app';
import { img } from '../assets';
import { h } from '../dom';
import { conserverFocus } from '../focus';
import { ouvrirModale } from '../modale';
import { rangCoeurs } from './village';

type Onglet = 'objectifs' | 'amis' | 'calendrier' | 'ferme';

export function ouvrirJournal(app: App, depart: Onglet = 'objectifs'): void {
  const m = ouvrirModale(app, { titre: 'Journal de la ferme', classe: 'grande' });
  const onglets = h('div', { class: 'onglets' });
  const contenu = h('div', { class: 'journal-contenu' });
  let courant: Onglet = depart;
  const noms: [Onglet, string][] = [['objectifs', 'Objectifs'], ['amis', 'Amis'], ['calendrier', 'Calendrier'], ['ferme', 'Ferme']];
  for (const [o, nom] of noms) {
    const b = h('button', { class: 'onglet', type: 'button', text: nom, 'data-onglet': o });
    b.addEventListener('click', () => {
      courant = o;
      rendre();
    });
    onglets.append(b);
  }
  m.corps.append(onglets, contenu);

  function rendre(): void {
    conserverFocus(m.el, remplir);
  }

  function remplir(): void {
    for (const b of onglets.children) b.classList.toggle('actif', (b as HTMLElement).dataset['onglet'] === courant);
    const e = app.etat;
    if (courant === 'objectifs') {
      contenu.replaceChildren(
        ...OBJECTIFS.map((o, i) => h('div', { class: `ligne-objectif ${i < e.objectif ? 'fait' : i === e.objectif ? 'courant' : 'futur'}` },
          h('span', { class: 'puce', text: i < e.objectif ? '✓' : String(i + 1) }), h('span', { text: i <= e.objectif + 1 ? o.texte : '…' }))),
        h('h3', { class: 'sac-categorie', text: 'Le moulin' }),
        ...CHANTIERS.map((c) => h('div', { class: `ligne-objectif ${e.chantiers[c.id]?.fini ? 'fait' : ''}` }, h('span', { class: 'puce', text: e.chantiers[c.id]?.fini ? '✓' : '·' }), h('span', { text: `${c.nom} : ${c.description}` }))),
      );
    } else if (courant === 'amis') {
      contenu.replaceChildren(
        ...VILLAGEOIS.map((v) => {
          const r = e.relations[v.id];
          const a = v.anniversaire;
          return h('div', { class: 'ami panneau-mini' }, img(v.image, 'ami-portrait'),
            h('div', {}, h('strong', { text: `${v.nom} · ${coeurs(r?.amitie ?? 0)} cœurs` }), rangCoeurs(r?.amitie ?? 0),
              h('small', { text: `Anniversaire : ${NOM_SAISON[a.saison].toLowerCase()} ${a.jour}` }),
              h('div', { class: 'ami-gouts' }, h('small', { text: 'Adore : ' }), ...v.aime.map((o) => img(objet(o).image, 'mini-ico', objet(o).nom)))));
        }),
      );
    } else if (courant === 'calendrier') {
      const s = saisonDu(e.jour);
      const grille = h('div', { class: 'calendrier' });
      for (let j = 1; j <= JOURS_PAR_SAISON; j++) {
        const anniv = VILLAGEOIS.find((v) => v.anniversaire.saison === s && v.anniversaire.jour === j);
        grille.append(h('div', { class: `jour-cal ${j === jourDansSaison(e.jour) ? 'aujourdhui' : ''} ${j < jourDansSaison(e.jour) ? 'passe' : ''}` }, h('span', { text: String(j) }), anniv ? img(anniv.image, 'cal-portrait', anniv.nom) : null));
      }
      contenu.replaceChildren(
        h('h3', { class: 'sac-categorie', text: NOM_SAISON[s] }),
        grille,
        h('h3', { class: 'sac-categorie', text: 'Cultures par saison' }),
        ...SAISONS.map((x) => h('div', { class: 'cal-saison' }, h('strong', { text: NOM_SAISON[x] }), ...CULTURES.filter((c) => c.saison === x).map((c) => img(objet(c.id).image, 'mini-ico grand', c.nom)))),
      );
    } else {
      const n = niveauDe(e.xp);
      const suivant = SEUILS_NIVEAU[n] ?? e.xp;
      contenu.replaceChildren(
        h('p', { text: `Niveau de fermier : ${n} (${e.xp}/${suivant} XP)` }),
        h('p', { text: `Récoltes : ${e.stats.recoltes} · Pièces gagnées : ${e.stats.piecesGagnees.toLocaleString('fr-FR')}` }),
        h('p', { text: `Cadeaux offerts : ${e.stats.cadeaux} · Commandes livrées : ${e.stats.commandes} · Objets fabriqués : ${e.stats.objetsFabriques}` }),
        h('p', { text: `Animaux : ${e.animaux.map((a) => a.nom).join(', ') || 'aucun pour l’instant'}` }),
        h('h3', { class: 'sac-categorie', text: 'La lettre de tante Odile' }),
        h('div', { class: 'journal-lettre' }, ...LETTRE_ENTIERE.map((p) => h('p', { text: p }))),
      );
    }
  }
  rendre();
}
