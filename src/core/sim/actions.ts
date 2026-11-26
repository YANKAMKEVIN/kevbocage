/**
 * Point d'entrée unique de la simulation : toute modification de l'état passe par jouer().
 * L'interface et le bot utilisent exactement la même API, ce qui rend le parcours automatisé fidèle.
 */
import type { EtatJeu, Resultat, TypeAnimal } from '../types';
import { caresser, nourrir, ramasser, soinsGeneraux } from './animaux';
import { charger, fabriquer, recuperer } from './atelier';
import { effort, reussite } from './commun';
import { acheter, acheterAnimal, acheterExtension, acheterPlan, ameliorerOutil, deposer, manger, reprendre } from './economie';
import { agirAuto, arroser, engraisser, labourer, poserArroseur, recolter, retirerArroseur, semer } from './ferme';
import { agirForet, type ActionForet } from './foret';
import { livrer } from './moulin';
import { signaler } from './progression';
import { DUREE } from './regles';
import { dormir } from './temps';
import { livrerCommande, offrir, parler } from './village';

export type Lieu = 'ferme' | 'etable' | 'atelier' | 'village' | 'boutique' | 'foret' | 'moulin' | 'maison';

export type Action =
  | { type: 'auto'; i: number; graine: string | null }
  | { type: 'labourer'; i: number }
  | { type: 'semer'; i: number; graine: string }
  | { type: 'arroser'; i: number }
  | { type: 'recolter'; i: number }
  | { type: 'engraisser'; i: number }
  | { type: 'poserArroseur'; i: number }
  | { type: 'retirerArroseur'; i: number }
  | { type: 'dormir' }
  | { type: 'voyager'; vers: Lieu }
  | { type: 'acheter'; id: string; n: number }
  | { type: 'acheterPlan'; recette: string }
  | { type: 'acheterAnimal'; animal: TypeAnimal }
  | { type: 'ameliorer'; outil: 'arrosoir' | 'houe' }
  | { type: 'extension' }
  | { type: 'deposer'; cle: string; n: number }
  | { type: 'reprendre'; cle: string }
  | { type: 'manger'; cle: string }
  | { type: 'parler'; villageois: string }
  | { type: 'offrir'; villageois: string; cle: string }
  | { type: 'livrerCommande'; id: number }
  | { type: 'fabriquer'; id: string }
  | { type: 'charger'; machine: number; entree: string }
  | { type: 'recuperer'; machine: number }
  | { type: 'nourrir'; animal: number }
  | { type: 'caresser'; animal: number }
  | { type: 'ramasser'; animal: number }
  | { type: 'soins' }
  | { type: 'foret'; action: ActionForet }
  | { type: 'livrerChantier'; chantier: string };

const LIEUX_LOINTAINS: readonly Lieu[] = ['village', 'boutique', 'foret', 'moulin'];

function voyager(etat: EtatJeu, vers: Lieu): Resultat {
  // Les trajets vers le village, le bois ou le moulin prennent du temps ; la cour de ferme est immédiate.
  if (LIEUX_LOINTAINS.includes(vers)) effort(etat, 0, DUREE.voyage);
  const ev: Resultat['evenements'] = [];
  if (vers === 'moulin') signaler(etat, 'moulin', ev);
  return reussite(ev);
}

export function jouer(etat: EtatJeu, a: Action): Resultat {
  switch (a.type) {
    case 'auto': return agirAuto(etat, a.i, a.graine);
    case 'labourer': return labourer(etat, a.i);
    case 'semer': return semer(etat, a.i, a.graine);
    case 'arroser': return arroser(etat, a.i);
    case 'recolter': return recolter(etat, a.i);
    case 'engraisser': return engraisser(etat, a.i);
    case 'poserArroseur': return poserArroseur(etat, a.i);
    case 'retirerArroseur': return retirerArroseur(etat, a.i);
    case 'dormir': return dormir(etat);
    case 'voyager': return voyager(etat, a.vers);
    case 'acheter': return acheter(etat, a.id, a.n);
    case 'acheterPlan': return acheterPlan(etat, a.recette);
    case 'acheterAnimal': return acheterAnimal(etat, a.animal);
    case 'ameliorer': return ameliorerOutil(etat, a.outil);
    case 'extension': return acheterExtension(etat);
    case 'deposer': return deposer(etat, a.cle, a.n);
    case 'reprendre': return reprendre(etat, a.cle);
    case 'manger': return manger(etat, a.cle);
    case 'parler': return parler(etat, a.villageois);
    case 'offrir': return offrir(etat, a.villageois, a.cle);
    case 'livrerCommande': return livrerCommande(etat, a.id);
    case 'fabriquer': return fabriquer(etat, a.id);
    case 'charger': return charger(etat, a.machine, a.entree);
    case 'recuperer': return recuperer(etat, a.machine);
    case 'nourrir': return nourrir(etat, a.animal);
    case 'caresser': return caresser(etat, a.animal);
    case 'ramasser': return ramasser(etat, a.animal);
    case 'soins': return soinsGeneraux(etat);
    case 'foret': return agirForet(etat, a.action);
    case 'livrerChantier': return livrer(etat, a.chantier);
  }
}
