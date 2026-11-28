import { MACHINES, MAX_MACHINES, recette } from '../content/atelier';
import { existe, objet } from '../content/objets';
import type { EtatJeu, Evenement, Resultat, TypeMachine } from '../types';
import { echec, effort, reussite } from './commun';
import { a, ajouter, retirer, retirerTout } from './inventaire';
import { signaler } from './progression';
import { DUREE } from './regles';

const TYPES_MACHINE: readonly string[] = ['bocal', 'tonneau', 'presse', 'ruche'];

/** Fabrique un objet ; une machine est installée directement dans l'atelier. */
export function fabriquer(etat: EtatJeu, id: string): Resultat {
  if (!etat.recettes.includes(id)) return echec('Tu ne connais pas encore ce plan.');
  const r = recette(id);
  const machine = TYPES_MACHINE.includes(id);
  if (machine && etat.machines.length >= MAX_MACHINES) return echec('L’atelier est plein.');
  if (!a(etat.sac, r.ingredients)) return echec('Il te manque des ingrédients.');
  const err = effort(etat, 0, DUREE.atelier);
  if (err) return echec(err);
  retirerTout(etat.sac, r.ingredients);
  etat.stats.objetsFabriques++;
  const ev: Evenement[] = [];
  if (machine) {
    const type = id as TypeMachine;
    etat.machines.push({ type, entree: null, sortie: null, jours: type === 'ruche' ? MACHINES.ruche.duree : 0 });
    ev.push({ type: 'message', texte: `${objet(id).nom} installée dans l’atelier.` });
  } else {
    ajouter(etat.sac, id, r.quantite);
    ev.push({ type: 'gain', objet: id, quantite: r.quantite });
  }
  signaler(etat, 'etat', ev);
  return reussite(ev, 'fabrique');
}

export function charger(etat: EtatJeu, index: number, entree: string): Resultat {
  const m = etat.machines[index];
  if (!m) return echec('Machine introuvable.');
  if (m.type === 'ruche') return echec('La ruche travaille toute seule.');
  if (m.entree || m.sortie) return echec('Cette machine est occupée.');
  const produit = MACHINES[m.type].produit(entree);
  if (!produit) return echec(`${existe(entree) ? objet(entree).nom : 'Cet objet'} ne convient pas à cette machine.`);
  if (!retirer(etat.sac, entree, 1)) return echec('Tu n’en as pas.');
  m.entree = entree;
  m.jours = MACHINES[m.type].duree;
  return reussite([{ type: 'perte', objet: entree, quantite: 1 }], 'fabrique');
}

export function recuperer(etat: EtatJeu, index: number): Resultat {
  const m = etat.machines[index];
  if (!m?.sortie) return echec('Rien à récupérer pour l’instant.');
  const id = m.sortie;
  ajouter(etat.sac, id, 1);
  m.sortie = null;
  return reussite([{ type: 'gain', objet: id, quantite: 1 }], 'recolte');
}
