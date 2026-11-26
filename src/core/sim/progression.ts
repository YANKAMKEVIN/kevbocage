import { OBJECTIFS } from '../content/objectifs';
import type { EtatJeu, Evenement } from '../types';
import { ajouter } from './inventaire';
import { gagnerPieces } from './commun';
import { niveauDe } from './regles';

export type Signal = 'labour' | 'semis' | 'arrosage' | 'dormir' | 'recolte' | 'caisse' | 'parler' | 'bois' | 'moulin' | 'etat';

/** Combien de signaux il faut pour valider chaque objectif comptable. */
const CIBLES: Record<string, { signal: Signal; n: number }> = {
  labourer: { signal: 'labour', n: 4 },
  semer: { signal: 'semis', n: 6 },
  arroser: { signal: 'arrosage', n: 1 },
  dormir: { signal: 'dormir', n: 1 },
  recolter: { signal: 'recolte', n: 1 },
  vendre: { signal: 'caisse', n: 1 },
  village: { signal: 'parler', n: 3 },
  bois: { signal: 'bois', n: 10 },
  moulin: { signal: 'moulin', n: 1 },
};

/** Objectifs validés par l'état du jeu plutôt que par un compteur. */
function atteint(etat: EtatJeu, id: string): boolean {
  switch (id) {
    case 'fondations':
      return etat.chantiers['fondations']?.fini ?? false;
    case 'poule':
      return etat.animaux.some((a) => a.type === 'poule');
    case 'machine':
      return etat.machines.length > 0;
    case 'moulin_fini':
      return Object.values(etat.chantiers).every((c) => c.fini);
    default:
      return false;
  }
}

/** Fait avancer l'objectif courant ; peut en valider plusieurs à la suite. */
export function signaler(etat: EtatJeu, signal: Signal, ev: Evenement[], n = 1): void {
  for (let garde = 0; garde < OBJECTIFS.length; garde++) {
    const obj = OBJECTIFS[etat.objectif];
    if (!obj) return;
    const cible = CIBLES[obj.id];
    let fini = false;
    if (cible) {
      if (cible.signal === signal) {
        etat.compteurObjectif += n;
        n = 0;
      }
      fini = etat.compteurObjectif >= cible.n;
    } else {
      fini = atteint(etat, obj.id);
    }
    if (!fini) return;
    const r = obj.recompense;
    if (r.pieces) gagnerPieces(etat, r.pieces, ev);
    if (r.objet) {
      ajouter(etat.sac, r.objet, r.quantite ?? 1);
      ev.push({ type: 'gain', objet: r.objet, quantite: r.quantite ?? 1 });
    }
    ev.push({ type: 'objectif', index: etat.objectif });
    etat.objectif++;
    etat.compteurObjectif = 0;
  }
}

export function gagnerXp(etat: EtatJeu, xp: number, ev: Evenement[]): void {
  const avant = niveauDe(etat.xp);
  etat.xp += xp;
  const apres = niveauDe(etat.xp);
  if (apres > avant) ev.push({ type: 'niveau', niveau: apres }, { type: 'son', nom: 'fanfare' });
}
