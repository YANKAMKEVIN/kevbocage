/** Suite d'objectifs guidés : sert de tutoriel puis de fil conducteur. */

export interface DefObjectif {
  id: string;
  texte: string;
  recompense: { pieces?: number; objet?: string; quantite?: number };
}

export const OBJECTIFS: readonly DefObjectif[] = [
  { id: 'labourer', texte: 'Laboure 4 parcelles avec la houe.', recompense: { objet: 'graine_radis', quantite: 4 } },
  { id: 'semer', texte: 'Sème 6 graines.', recompense: { pieces: 100 } },
  { id: 'arroser', texte: 'Arrose tes semis.', recompense: { objet: 'engrais', quantite: 2 } },
  { id: 'dormir', texte: 'Va te coucher dans la maison pour passer au lendemain.', recompense: { pieces: 50 } },
  { id: 'recolter', texte: 'Récolte ta première culture.', recompense: { pieces: 150 } },
  { id: 'vendre', texte: 'Dépose des récoltes dans la caisse d’expédition.', recompense: { objet: 'graine_fraise', quantite: 3 } },
  { id: 'village', texte: 'Parle à 3 villageois sur la place du village.', recompense: { pieces: 200 } },
  { id: 'bois', texte: 'Ramasse 10 bois au Bois des Murmures.', recompense: { objet: 'foin', quantite: 6 } },
  { id: 'moulin', texte: 'Visite le vieux moulin sur la colline.', recompense: { pieces: 300 } },
  { id: 'fondations', texte: 'Termine le chantier des fondations.', recompense: { pieces: 500 } },
  { id: 'poule', texte: 'Achète ta première poule à la graineterie.', recompense: { objet: 'foin', quantite: 10 } },
  { id: 'machine', texte: 'Fabrique ta première machine à l’atelier.', recompense: { pieces: 400 } },
  { id: 'moulin_fini', texte: 'Restaure entièrement le Moulin des Quatre Vents.', recompense: { pieces: 5000 } },
];
