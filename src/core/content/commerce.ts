import type { TypeAnimal } from '../types';

export const PRIX_FOIN = 25;
export const PRIX_ENGRAIS = 60;

export const ANIMAUX: Record<TypeAnimal, { nom: string; prix: number; produit: string; max: number; noms: string[] }> = {
  poule: { nom: 'Poule', prix: 500, produit: 'oeuf', max: 4, noms: ['Cocotte', 'Praline', 'Noisette', 'Paprika', 'Biscuit', 'Plume'] },
  vache: { nom: 'Vache', prix: 1500, produit: 'lait', max: 2, noms: ['Marguerite', 'Caramel', 'Pâquerette', 'Brioche'] },
};

/** Améliorations d'outils à la forge de Théo (niveau visé → coût). */
export const FORGE = {
  arrosoir: [
    { niveau: 1, nom: 'Arrosoir de cuivre', pieces: 800, pierre: 15, effet: 'Arrose une croix de 5 parcelles.' },
    { niveau: 2, nom: 'Arrosoir d’argent', pieces: 2500, pierre: 30, effet: 'Arrose un carré de 9 parcelles.' },
  ],
  houe: [{ niveau: 1, nom: 'Houe de cuivre', pieces: 700, pierre: 15, effet: 'Laboure une croix de 5 parcelles.' }],
} as const;

/** Extensions de la ferme vendues par la mairie. */
export const EXTENSIONS = [
  { nom: 'Le pré de l’est', pieces: 1000, bois: 20, requis: null },
  { nom: 'Le champ du sud', pieces: 3000, bois: 40, requis: 'fondations' },
] as const;

/** Heures d'ouverture (minutes). */
export const OUVERTURE = { boutique: [8 * 60, 19 * 60], village: [6 * 60, 22 * 60] } as const;
