import { ANIMAUX } from '../content/commerce';
import type { EtatJeu, Evenement, Qualite, Resultat } from '../types';
import { echec, effort, reussite } from './commun';
import { ajouter, retirer } from './inventaire';
import { COUT_ENERGIE, DUREE } from './regles';

export function nourrir(etat: EtatJeu, id: number): Resultat {
  const a = etat.animaux.find((x) => x.id === id);
  if (!a) return echec('Animal introuvable.');
  if (a.nourri) return echec(`${a.nom} a déjà mangé.`);
  if (!retirer(etat.sac, 'foin', 1)) return echec('Il te faut du foin (graineterie ou fauchage au bois).');
  const err = effort(etat, COUT_ENERGIE.nourrir, DUREE.animal);
  if (err) {
    ajouter(etat.sac, 'foin', 1);
    return echec(err);
  }
  a.nourri = true;
  return reussite([], 'animal');
}

export function caresser(etat: EtatJeu, id: number): Resultat {
  const a = etat.animaux.find((x) => x.id === id);
  if (!a) return echec('Animal introuvable.');
  if (a.caresse) return echec(`${a.nom} ronronne déjà de bonheur.`);
  a.caresse = true;
  a.affection = Math.min(100, a.affection + 6);
  return reussite([{ type: 'message', texte: `${a.nom} a l’air ravi·e !` }], 'animal');
}

export function ramasser(etat: EtatJeu, id: number): Resultat {
  const a = etat.animaux.find((x) => x.id === id);
  if (!a?.produitPret) return echec('Rien à ramasser pour l’instant.');
  const produit = ANIMAUX[a.type].produit;
  const qualite: Qualite = a.affection >= 80 ? 2 : a.affection >= 50 ? 1 : 0;
  a.produitPret = false;
  ajouter(etat.sac, produit, 1, qualite);
  const ev: Evenement[] = [{ type: 'gain', objet: produit, quantite: 1, qualite }];
  return reussite(ev, 'recolte');
}

/** Pratique : nourrit, caresse et ramasse tout ce qui peut l'être. */
export function soinsGeneraux(etat: EtatJeu): Resultat {
  const ev: Evenement[] = [];
  let fait = false;
  for (const a of etat.animaux) {
    if (a.produitPret) {
      const r = ramasser(etat, a.id);
      if (r.ok) ev.push(...r.evenements.filter((e) => e.type === 'gain'));
      fait ||= r.ok;
    }
    if (!a.caresse) fait = caresser(etat, a.id).ok || fait;
    if (!a.nourri) fait = nourrir(etat, a.id).ok || fait;
  }
  return fait ? reussite(ev, 'animal') : echec('Tout le monde est déjà choyé.');
}
