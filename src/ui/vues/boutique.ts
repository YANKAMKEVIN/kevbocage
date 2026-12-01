import { PLANS } from '../../core/content/atelier';
import { ANIMAUX, EXTENSIONS, FORGE, PRIX_ENGRAIS, PRIX_FOIN } from '../../core/content/commerce';
import { culturesDeSaison, idGraine } from '../../core/content/cultures';
import { objet } from '../../core/content/objets';
import type { Action } from '../../core/sim/actions';
import { saisonDu } from '../../core/sim/calendrier';
import { boutiqueOuverte, animalDisponible } from '../../core/sim/economie';
import { compter } from '../../core/sim/inventaire';
import type { App } from '../app';
import { img, url } from '../assets';
import { h } from '../dom';
import { afficherEvenements } from '../toasts';
import type { Vue } from './vue';

type Onglet = 'graines' | 'forge' | 'mairie';

export function vueBoutique(app: App): Vue {
  let onglet: Onglet = 'graines';
  const decor = h('div', { class: 'decor', style: `background-image:url(${url('marche')})` });
  const contenu = h('div', { class: 'boutique-contenu' });
  const onglets = h('div', { class: 'onglets' });
  const vendeur = h('div', { class: 'vendeur' });

  const definitions: [Onglet, string, string][] = [
    ['graines', 'Graineterie', 'rosalie'],
    ['forge', 'Forge de Théo', 'theo'],
    ['mairie', 'Mairie', 'gaspard'],
  ];
  const boutons = definitions.map(([o, nom]) => {
    const b = h('button', { class: 'onglet', type: 'button', text: nom, 'data-onglet': o });
    b.addEventListener('click', () => {
      onglet = o;
      vue.maj();
    });
    onglets.append(b);
    return [o, b] as const;
  });

  const faire = (a: Action): void => {
    afficherEvenements(app, app.agir(a).evenements);
  };

  const article = (image: string, nom: string, detail: string, prix: string, action: Action | null, test?: string, desactive = false): HTMLElement => {
    const b = h('button', { class: 'btn primaire petit', type: 'button', text: prix, 'data-test': test });
    if (action) b.addEventListener('click', () => faire(action));
    if (!action || desactive) b.setAttribute('disabled', '');
    return h('div', { class: 'article panneau-mini' }, img(image, 'article-img'), h('div', { class: 'article-texte' }, h('strong', { text: nom }), h('small', { text: detail })), b);
  };

  function graines(): HTMLElement[] {
    const e = app.etat;
    const s = saisonDu(e.jour);
    const res: HTMLElement[] = [h('h3', { class: 'sac-categorie', text: 'Graines de saison' })];
    for (const c of culturesDeSaison(s)) {
      const detail = `${c.jours} jours${c.repousse ? `, repousse en ${c.repousse}` : ''} · se vend ${objet(c.id).prix}`;
      res.push(article(objet(c.id).image, c.nom, detail, `${c.prixGraine}`, { type: 'acheter', id: idGraine(c.id), n: 1 }, `acheter-${c.id}`));
    }
    res.push(h('h3', { class: 'sac-categorie', text: 'Fournitures' }));
    res.push(article('foin', 'Botte de foin', `Nourrit un animal pour la journée · tu en as ${compter(e.sac, 'foin')}`, `${PRIX_FOIN}`, { type: 'acheter', id: 'foin', n: 1 }, 'acheter-foin'));
    res.push(article('engrais', 'Engrais', 'Pousse plus rapide et meilleure qualité', `${PRIX_ENGRAIS}`, { type: 'acheter', id: 'engrais', n: 1 }));
    res.push(h('h3', { class: 'sac-categorie', text: 'Animaux' }));
    for (const type of ['poule', 'vache'] as const) {
      const def = ANIMAUX[type];
      const n = e.animaux.filter((a) => a.type === type).length;
      const dispo = animalDisponible(e, type);
      res.push(article(type, def.nom, dispo ? `${n}/${def.max} à l’étable · produit ${objet(def.produit).nom.toLowerCase()}` : 'Disponible après le chantier de la meule', `${def.prix}`, dispo ? { type: 'acheterAnimal', animal: type } : null, `acheter-${type}`));
    }
    res.push(h('h3', { class: 'sac-categorie', text: 'Plans d’atelier' }));
    for (const [id, prix] of Object.entries(PLANS)) {
      const connu = e.recettes.includes(id);
      res.push(article(objet(id).image, `Plan : ${objet(id).nom}`, connu ? 'Déjà connu' : objet(id).description ?? '', connu ? '✓' : `${prix}`, connu ? null : { type: 'acheterPlan', recette: id }));
    }
    return res;
  }

  function forge(): HTMLElement[] {
    const e = app.etat;
    const res: HTMLElement[] = [h('p', { class: 'aide', text: `Apporte des pierres et des pièces : Théo améliore tes outils. Tu as ${compter(e.sac, 'pierre')} pierres.` })];
    for (const outil of ['arrosoir', 'houe'] as const) {
      const palier = FORGE[outil].find((p) => p.niveau === e.outils[outil] + 1);
      if (!palier) res.push(article(outil, outil === 'houe' ? 'Houe' : 'Arrosoir', 'Déjà au meilleur niveau !', '✓', null));
      else res.push(article(outil, palier.nom, `${palier.effet} · ${palier.pierre} pierres`, `${palier.pieces}`, { type: 'ameliorer', outil }, `forge-${outil}`));
    }
    return res;
  }

  function mairie(): HTMLElement[] {
    const e = app.etat;
    const ext = EXTENSIONS[e.extensions];
    const res: HTMLElement[] = [h('p', { class: 'aide', text: 'Monsieur Gaspard peut te céder les terres voisines de la ferme. Il faut aussi du bois pour les clôtures.' })];
    if (!ext) res.push(h('p', { class: 'vide panneau-mini', text: 'Toutes les terres sont à toi. Félicitations !' }));
    else res.push(article('tuile_herbe', ext.nom, `${ext.bois} bois · tu en as ${compter(e.sac, 'bois')}${ext.requis ? ' · après les fondations du moulin' : ''}`, `${ext.pieces}`, { type: 'extension' }, 'extension'));
    return res;
  }

  const el = h('div', { class: 'vue vue-boutique' }, decor, vendeur, onglets, contenu);
  const vue: Vue = {
    el,
    maj() {
      for (const [o, b] of boutons) b.classList.toggle('actif', o === onglet);
      const def = definitions.find((d) => d[0] === onglet);
      vendeur.replaceChildren(img(def?.[2] ?? 'rosalie', 'vendeur-portrait'));
      const defile = contenu.scrollTop;
      if (!boutiqueOuverte(app.etat) && onglet === 'graines') {
        contenu.replaceChildren(h('p', { class: 'vide panneau', text: 'La graineterie est fermée. Elle ouvre de 8 h à 19 h.' }));
        return;
      }
      contenu.replaceChildren(...(onglet === 'graines' ? graines() : onglet === 'forge' ? forge() : mairie()));
      contenu.scrollTop = defile;
    },
  };
  return vue;
}
