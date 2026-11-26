import type { TypeMachine } from '../types';

export interface Recette {
  id: string; // objet produit
  quantite: number;
  ingredients: Record<string, number>;
  /** Recette connue dès le départ ; sinon offerte par un villageois. */
  depart: boolean;
}

export const RECETTES: readonly Recette[] = [
  { id: 'engrais', quantite: 2, ingredients: { foin: 2, pierre: 1 }, depart: true },
  { id: 'bocal', quantite: 1, ingredients: { bois: 10, pierre: 4 }, depart: true },
  { id: 'arroseur', quantite: 1, ingredients: { pierre: 6, bois: 3 }, depart: false },
  { id: 'ruche', quantite: 1, ingredients: { bois: 14, pierre: 2 }, depart: false },
  { id: 'presse', quantite: 1, ingredients: { bois: 8, pierre: 8 }, depart: false },
  { id: 'tonneau', quantite: 1, ingredients: { bois: 16 }, depart: false },
];

export function recette(id: string): Recette {
  const r = RECETTES.find((x) => x.id === id);
  if (!r) throw new Error(`Recette inconnue : ${id}`);
  return r;
}

export const RECETTES_DEPART = RECETTES.filter((r) => r.depart).map((r) => r.id);

export const MAX_MACHINES = 8;

export interface DefMachine {
  type: TypeMachine;
  /** Produit selon l'entrée ; null = entrée refusée. Ruche : pas d'entrée. */
  produit: (entree: string) => string | null;
  duree: number;
}

export const MACHINES: Record<TypeMachine, DefMachine> = {
  bocal: { type: 'bocal', produit: (e) => (['fraise', 'melon', 'raisin', 'mure', 'baie_givre'].includes(e) ? 'confiture' : null), duree: 2 },
  tonneau: { type: 'tonneau', produit: (e) => (['raisin', 'baie_givre'].includes(e) ? 'jus' : null), duree: 3 },
  presse: { type: 'presse', produit: (e) => (e === 'lait' ? 'fromage' : null), duree: 1 },
  ruche: { type: 'ruche', produit: () => 'miel', duree: 3 },
};

/** Plans vendus à la graineterie (alternative aux cœurs des villageois). */
export const PLANS: Record<string, number> = { arroseur: 600, tonneau: 1500, ruche: 1200, presse: 1000 };
