/**
 * Vocabulaire du Clos-Fleuri : on ne « joue » pas, on bêche. Le verbe du jardin remplace « Jouer »
 * sur l'étiquette plantée de l'écran titre ; les autres entrées gardent leur nom.
 */
export const VERBE = 'Bêcher';

/** Entrées de l'écran titre, dans l'ordre où elles apparaissent. */
export const MENU_TITRE = {
  nouvelle: VERBE,
  reprendre: VERBE,
  recommencer: 'Nouvelle partie',
  options: 'Options',
} as const;

/** Petite ligne sous « Bêcher » quand une partie attend : où l'on en était. */
export function legendeReprise(date: string): string {
  return `reprendre : ${date}`;
}
