/**
 * Premier geste guidé : la première parcelle sert de tutoriel.
 * Module pur : il dit quoi désigner selon l'état de la partie ; l'interface pose la main fantôme dessus.
 * Le guidage s'arrête au premier geste réussi sur une parcelle et ne revient plus (drapeau `guideFait` de la sauvegarde).
 */
import type { Action } from '../sim/actions';
import { coords } from '../sim/etat';
import type { EtatJeu, Parcelle, Resultat } from '../types';

export type GesteGuide = 'labourer' | 'degager';

export interface Guidage {
  /** Indice de la parcelle à désigner dans la grille. */
  parcelle: number;
  geste: GesteGuide;
  /** Une seule règle, dite en une ligne. */
  consigne: string;
}

const CONSIGNES: Record<GesteGuide, string> = {
  labourer: 'Touche la parcelle éclairée pour la labourer.',
  degager: 'Touche la parcelle éclairée pour la dégager.',
};

/** Conseil de Biscotte, une fois le premier geste fait (sans bloquer la main). */
export const CONSEIL_APRES_GESTE = 'Miaou, bien joué ! Touche-la encore pour semer, puis pour arroser. Tu peux aussi glisser le doigt sur plusieurs parcelles.';

const libre = (p: Parcelle): boolean => p.debloquee && !p.labouree && !p.culture && !p.arroseur;

/** Distance au centre des parcelles ouvertes : la main vise le milieu du champ, sous le pouce. */
function ecartAuCentre(i: number, centre: { x: number; y: number }): number {
  const c = coords(i);
  return Math.abs(c.x - centre.x) + Math.abs(c.y - centre.y);
}

/**
 * Ce que la main doit désigner, ou `null` s'il n'y a rien à guider (guidage déjà fait, ferme déjà entamée, aucune herbe libre).
 * On préfère une parcelle d'herbe sans obstacle : un seul toucher la laboure, et le niveau 1 est gagné en un geste.
 */
export function guidage(fait: boolean, etat: EtatJeu): Guidage | null {
  if (fait) return null;
  const ouvertes = etat.parcelles.map((p, i) => ({ p, i })).filter(({ p }) => p.debloquee);
  if (ouvertes.length === 0) return null;
  // Une ferme déjà travaillée (partie importée, reprise) n'a plus besoin de main.
  if (ouvertes.some(({ p }) => p.labouree || p.culture)) return null;
  const centre = ouvertes.reduce((s, { i }) => ({ x: s.x + coords(i).x / ouvertes.length, y: s.y + coords(i).y / ouvertes.length }), { x: 0, y: 0 });
  const candidates = ouvertes.filter(({ p }) => libre(p));
  if (candidates.length === 0) return null;
  const rang = ({ p, i }: { p: Parcelle; i: number }): number => (p.obstacle ? 100 : 0) + ecartAuCentre(i, centre) + i / 1000;
  const cible = candidates.reduce((a, b) => (rang(b) < rang(a) ? b : a));
  const geste: GesteGuide = cible.p.obstacle ? 'degager' : 'labourer';
  return { parcelle: cible.i, geste, consigne: CONSIGNES[geste] };
}

const GESTES_DE_FERME: ReadonlySet<Action['type']> = new Set(['auto', 'labourer', 'semer', 'arroser', 'recolter', 'engraisser', 'poserArroseur']);

/** Le premier geste est fait dès qu'une action sur une parcelle réussit, sur la case désignée ou sur une autre. */
export function premierGesteFait(action: Action, resultat: Resultat): boolean {
  return resultat.ok && GESTES_DE_FERME.has(action.type);
}
