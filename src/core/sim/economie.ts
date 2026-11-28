import { PLANS } from '../content/atelier';
import { ANIMAUX, EXTENSIONS, FORGE, OUVERTURE, PRIX_ENGRAIS, PRIX_FOIN } from '../content/commerce';
import { culture, cultureDeGraine } from '../content/cultures';
import { existe, objet } from '../content/objets';
import { ENERGIE_MAX, type EtatJeu, type Evenement, type Resultat, type TypeAnimal } from '../types';
import { saisonDu } from './calendrier';
import { echec, payer, reussite } from './commun';
import { dansZone, semerObstacles } from './etat';
import { ajouter, compter, decoder, estCleCanonique, quantiteValide, retirer, retirerCle } from './inventaire';
import { signaler } from './progression';

export function boutiqueOuverte(etat: EtatJeu): boolean {
  return etat.heure >= OUVERTURE.boutique[0] && etat.heure < OUVERTURE.boutique[1];
}

export function acheter(etat: EtatJeu, id: string, n = 1): Resultat {
  if (!boutiqueOuverte(etat)) return echec('La graineterie est fermée (8 h – 19 h).');
  if (!quantiteValide(n) || !existe(id)) return echec('Article inconnu.');
  let prix: number;
  const c = cultureDeGraine(id);
  if (c) {
    const def = culture(c);
    if (def.saison !== saisonDu(etat.jour)) return echec('Ces graines ne sont pas de saison.');
    prix = def.prixGraine;
  } else if (id === 'foin') prix = PRIX_FOIN;
  else if (id === 'engrais') prix = PRIX_ENGRAIS;
  else return echec('Cet article n’est pas en vente.');
  if (!payer(etat, prix * n)) return echec('Pas assez de pièces.');
  ajouter(etat.sac, id, n);
  return reussite([{ type: 'perte', objet: 'pieces', quantite: prix * n }, { type: 'gain', objet: id, quantite: n }], 'pieces');
}

export function acheterPlan(etat: EtatJeu, recette: string): Resultat {
  const prix = PLANS[recette];
  if (prix === undefined) return echec('Plan inconnu.');
  if (etat.recettes.includes(recette)) return echec('Tu connais déjà ce plan.');
  if (recette === 'presse' && !etat.chantiers['meule']?.fini) return echec('Ce plan arrivera après le chantier de la meule.');
  if (!boutiqueOuverte(etat)) return echec('La graineterie est fermée (8 h – 19 h).');
  if (!payer(etat, prix)) return echec('Pas assez de pièces.');
  etat.recettes.push(recette);
  return reussite([{ type: 'message', texte: `Nouveau plan : ${objet(recette).nom} !` }], 'fanfare');
}

export function animalDisponible(etat: EtatJeu, type: TypeAnimal): boolean {
  return type === 'poule' || (etat.chantiers['meule']?.fini ?? false);
}

export function acheterAnimal(etat: EtatJeu, type: TypeAnimal): Resultat {
  const def = ANIMAUX[type];
  if (!boutiqueOuverte(etat)) return echec('La graineterie est fermée (8 h – 19 h).');
  if (!animalDisponible(etat, type)) return echec('Les vaches arriveront quand la meule du moulin tournera.');
  const deja = etat.animaux.filter((a) => a.type === type);
  if (deja.length >= def.max) return echec('L’étable est pleine pour cet animal.');
  if (!payer(etat, def.prix)) return echec('Pas assez de pièces.');
  const nom = def.noms[deja.length % def.noms.length] ?? def.nom;
  etat.animaux.push({ id: etat.prochainAnimal++, type, nom, affection: 20, nourri: false, caresse: false, produitPret: false });
  const ev: Evenement[] = [{ type: 'message', texte: `${nom} rejoint ta ferme !` }];
  signaler(etat, 'etat', ev);
  return reussite(ev, 'animal');
}

export function ameliorerOutil(etat: EtatJeu, outil: 'arrosoir' | 'houe'): Resultat {
  const palier = FORGE[outil].find((p) => p.niveau === etat.outils[outil] + 1);
  if (!palier) return echec('Cet outil est déjà au meilleur niveau.');
  if (compter(etat.sac, 'pierre') < palier.pierre) return echec(`Il faut ${palier.pierre} pierres.`);
  if (etat.pieces < palier.pieces) return echec('Pas assez de pièces.');
  etat.pieces -= palier.pieces;
  retirer(etat.sac, 'pierre', palier.pierre);
  etat.outils[outil] = palier.niveau;
  return reussite([{ type: 'message', texte: `${palier.nom} ! ${palier.effet}` }], 'fanfare');
}

export function acheterExtension(etat: EtatJeu): Resultat {
  const ext = EXTENSIONS[etat.extensions];
  if (!ext) return echec('Toutes les parcelles sont déjà à toi.');
  if (ext.requis && !etat.chantiers[ext.requis]?.fini) return echec('La mairie attend que les fondations du moulin soient terminées.');
  if (compter(etat.sac, 'bois') < ext.bois) return echec(`Il faut ${ext.bois} bois pour les clôtures.`);
  if (etat.pieces < ext.pieces) return echec('Pas assez de pièces.');
  etat.pieces -= ext.pieces;
  retirer(etat.sac, 'bois', ext.bois);
  etat.extensions++;
  etat.parcelles.forEach((p, i) => {
    if (dansZone(i, etat.extensions)) p.debloquee = true;
  });
  semerObstacles(etat, etat.extensions, 4);
  return reussite([{ type: 'message', texte: `${ext.nom} fait maintenant partie de ta ferme !` }], 'fanfare');
}

/** Dépose une clé précise du sac dans la caisse d'expédition. */
export function deposer(etat: EtatJeu, k: string, n = 1): Resultat {
  const { id } = decoder(k);
  if (!quantiteValide(n)) return echec('Quantité invalide.');
  if (!estCleCanonique(k) || !existe(id) || objet(id).prix <= 0) return echec('Cet objet ne se vend pas.');
  if (!retirerCle(etat.sac, k, n)) return echec('Tu n’en as pas assez.');
  etat.caisse[k] = (etat.caisse[k] ?? 0) + n;
  const ev: Evenement[] = [];
  signaler(etat, 'caisse', ev);
  return reussite(ev, 'pieces');
}

export function reprendre(etat: EtatJeu, k: string): Resultat {
  const n = etat.caisse[k] ?? 0;
  if (n <= 0) return echec('Rien à reprendre.');
  delete etat.caisse[k];
  etat.sac[k] = (etat.sac[k] ?? 0) + n;
  return reussite([], 'clic');
}

export function manger(etat: EtatJeu, k: string): Resultat {
  const { id } = decoder(k);
  const e = existe(id) ? objet(id).energie : undefined;
  if (!e) return echec('Ça ne se mange pas.');
  if (etat.energie >= ENERGIE_MAX) return echec('Tu n’as plus faim.');
  if (!retirerCle(etat.sac, k, 1)) return echec('Tu n’en as plus.');
  const { qualite } = decoder(k);
  etat.energie = Math.min(ENERGIE_MAX, etat.energie + Math.round(e * (1 + 0.25 * qualite)));
  return reussite([{ type: 'message', texte: `Miam ! ${objet(id).nom} te redonne des forces.` }], 'recolte');
}
