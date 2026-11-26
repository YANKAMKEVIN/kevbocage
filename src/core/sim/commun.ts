import type { EtatJeu, Evenement, NomSon, Resultat } from '../types';
import { HEURE_LIMITE } from '../types';

export function echec(texte: string): Resultat {
  return { ok: false, evenements: [{ type: 'message', texte }, { type: 'son', nom: 'erreur' }] };
}

export function reussite(evenements: Evenement[], son?: NomSon): Resultat {
  return { ok: true, evenements: son ? [{ type: 'son', nom: son }, ...evenements] : evenements };
}

/** Vérifie qu'il reste assez d'énergie et de temps, puis les consomme. */
export function effort(etat: EtatJeu, energie: number, minutes: number): string | null {
  if (etat.heure >= HEURE_LIMITE) return 'Il est bien trop tard… va te coucher.';
  if (etat.energie < energie) return 'Tu es épuisé·e. Mange quelque chose ou va dormir.';
  etat.energie -= energie;
  etat.heure = Math.min(HEURE_LIMITE, etat.heure + minutes);
  return null;
}

export function gagnerPieces(etat: EtatJeu, montant: number, ev: Evenement[]): void {
  if (montant <= 0) return;
  etat.pieces += montant;
  etat.stats.piecesGagnees += montant;
  ev.push({ type: 'pieces', montant });
}

export function payer(etat: EtatJeu, montant: number): boolean {
  if (etat.pieces < montant) return false;
  etat.pieces -= montant;
  return true;
}
