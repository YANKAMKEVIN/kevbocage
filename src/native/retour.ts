/** Bouton retour d'Android (et glisser du bord gauche sur iOS) : ce qu'il fait selon l'écran (logique pure, testée). */
export type ActionRetour = 'quitter' | 'fermer' | 'rien' | 'titre';

export interface EtatRetour {
  /** Fenêtre au premier plan : 'fermable' (sa croix ou Échap la ferment), 'bloquee' (à finir), ou null. */
  fenetre: 'fermable' | 'bloquee' | null;
  /** Écran affiché : 'titre', 'intro', 'jeu' ou 'fin'. */
  ecran: string;
}

/**
 * Une fenêtre ouverte (sac, journal, options, boutique…) se ferme comme avec Échap ; une fenêtre
 * à finir (bilan du matin sans croix) ne bouge pas. Sur la ferme, l'intro ou la fin : retour à
 * l'écran titre (la partie est enregistrée). Seul l'écran titre ferme l'appli.
 */
export function actionRetour(e: EtatRetour): ActionRetour {
  if (e.fenetre === 'fermable') return 'fermer';
  if (e.fenetre === 'bloquee') return 'rien';
  return e.ecran === 'titre' ? 'quitter' : 'titre';
}
