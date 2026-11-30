import { objet } from '../../core/content/objets';
import { decoder } from '../../core/sim/inventaire';
import type { App } from '../app';
import { img } from '../assets';
import { h } from '../dom';
import { conserverFocus } from '../focus';
import { ouvrirModale, type Modale } from '../modale';
import { afficherEvenements } from '../toasts';

const ORDRE = ['culture', 'fleur', 'cueillette', 'animal', 'artisanat', 'graine', 'ressource', 'outil', 'machine'];
const NOMS_CATEGORIES: Record<string, string> = {
  culture: 'Récoltes', fleur: 'Fleurs', cueillette: 'Cueillette', animal: 'Produits animaux', artisanat: 'Artisanat',
  graine: 'Graines', ressource: 'Ressources', outil: 'Outils', machine: 'Machines',
};

export function etoiles(q: number): string {
  return q === 2 ? '★★' : q === 1 ? '★' : '';
}

/** Case d'objet réutilisable : image, quantité, qualité. */
export function caseObjet(cle: string, n: number, surTouche?: () => void): HTMLElement {
  const { id, qualite } = decoder(cle);
  const o = objet(id);
  const el = h(
    'button',
    { class: `case-objet q${qualite}`, type: 'button', title: o.nom, 'data-objet': cle },
    img(o.image, 'case-objet-img', o.nom),
    h('span', { class: 'case-objet-n', text: String(n) }),
    qualite ? h('span', { class: 'case-objet-q', text: etoiles(qualite) }) : null,
    o.categorie === 'graine' ? h('span', { class: 'case-objet-graine', text: o.nom.replace('Graines de ', '') }) : null,
  );
  if (surTouche) el.addEventListener('click', surTouche);
  return el;
}

export interface OptionsSac {
  titre?: string;
  filtre?: (id: string) => boolean;
  surChoix?: (cle: string, m: Modale) => void;
  vide?: string;
}

/** Ouvre le sac. Sans surChoix : consultation (et repas). Avec : sélection d'un objet. */
export function ouvrirSac(app: App, o: OptionsSac = {}): Modale {
  const m = ouvrirModale(app, { titre: o.titre ?? 'Mon sac', classe: 'grande' });
  const detail = h('div', { class: 'sac-detail' });
  const rendre = (): void => conserverFocus(m.el, remplir);
  const remplir = (): void => {
    m.corps.replaceChildren();
    const entrees = Object.entries(app.etat.sac).filter(([k]) => !o.filtre || o.filtre(decoder(k).id));
    if (entrees.length === 0) {
      m.corps.append(h('p', { class: 'vide', text: o.vide ?? 'Ton sac est vide.' }));
      return;
    }
    const groupes = new Map<string, [string, number][]>();
    for (const e of entrees) {
      const cat = objet(decoder(e[0]).id).categorie;
      groupes.set(cat, [...(groupes.get(cat) ?? []), e]);
    }
    for (const cat of ORDRE) {
      const liste = groupes.get(cat);
      if (!liste) continue;
      liste.sort(([a], [b]) => a.localeCompare(b));
      m.corps.append(
        h('h3', { class: 'sac-categorie', text: NOMS_CATEGORIES[cat] ?? cat }),
        h('div', { class: 'grille-objets' }, ...liste.map(([k, n]) => caseObjet(k, n, () => (o.surChoix ? o.surChoix(k, m) : montrer(k))))),
      );
    }
    if (!o.surChoix) m.corps.append(detail);
  };
  const montrer = (k: string): void => {
    const { id, qualite } = decoder(k);
    const def = objet(id);
    const lignes: (HTMLElement | null)[] = [
      img(def.image, 'sac-detail-img'),
      h('div', {}, h('strong', { text: `${def.nom} ${etoiles(qualite)}` }), h('p', { text: def.description ?? (def.prix > 0 ? `Se vend ${Math.round(def.prix * (1 + 0.25 * qualite))} pièces.` : '') })),
    ];
    if (def.energie) {
      const b = h('button', { class: 'btn primaire petit', type: 'button', text: `Manger (+${def.energie} énergie)` });
      b.addEventListener('click', () => {
        afficherEvenements(app, app.agir({ type: 'manger', cle: k }).evenements);
        rendre();
      });
      lignes.push(b);
    }
    detail.replaceChildren(...lignes.filter((x): x is HTMLElement => !!x));
    detail.classList.add('visible');
  };
  rendre();
  return m;
}
