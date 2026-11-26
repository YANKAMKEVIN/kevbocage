import type { DefCulture, Saison } from '../types';

/** Les seize cultures, quatre par saison. Le prix de vente est dans objets.ts. */
export const CULTURES: readonly DefCulture[] = [
  { id: 'radis', nom: 'Radis', saison: 'printemps', jours: 3, prixGraine: 20, image: 'plant_radis' },
  { id: 'fraise', nom: 'Fraise', saison: 'printemps', jours: 6, repousse: 3, prixGraine: 80, image: 'plant_fraise' },
  { id: 'pois', nom: 'Petits pois', saison: 'printemps', jours: 5, prixGraine: 30, image: 'plant_pois' },
  { id: 'tulipe', nom: 'Tulipe', saison: 'printemps', jours: 4, prixGraine: 25, image: 'plant_tulipe' },
  { id: 'tomate', nom: 'Tomate', saison: 'ete', jours: 6, repousse: 3, prixGraine: 50, image: 'plant_tomate' },
  { id: 'mais', nom: 'Maïs', saison: 'ete', jours: 8, repousse: 4, prixGraine: 70, image: 'plant_mais' },
  { id: 'melon', nom: 'Melon', saison: 'ete', jours: 9, prixGraine: 90, image: 'plant_melon' },
  { id: 'tournesol', nom: 'Tournesol', saison: 'ete', jours: 6, prixGraine: 40, image: 'plant_tournesol' },
  { id: 'citrouille', nom: 'Citrouille', saison: 'automne', jours: 10, prixGraine: 110, image: 'plant_citrouille' },
  { id: 'raisin', nom: 'Raisin', saison: 'automne', jours: 7, repousse: 3, prixGraine: 70, image: 'plant_raisin' },
  { id: 'betterave', nom: 'Betterave', saison: 'automne', jours: 4, prixGraine: 25, image: 'plant_betterave' },
  { id: 'chou', nom: 'Chou', saison: 'automne', jours: 7, prixGraine: 60, image: 'plant_chou' },
  { id: 'chou_frise', nom: 'Chou frisé', saison: 'hiver', jours: 6, prixGraine: 50, image: 'plant_chou_frise' },
  { id: 'perce_neige', nom: 'Perce-neige', saison: 'hiver', jours: 4, prixGraine: 30, image: 'plant_perce_neige' },
  { id: 'navet', nom: 'Navet d’hiver', saison: 'hiver', jours: 3, prixGraine: 20, image: 'plant_navet' },
  { id: 'baie_givre', nom: 'Baie de givre', saison: 'hiver', jours: 7, repousse: 3, prixGraine: 100, image: 'plant_baie_givre' },
];

const PAR_ID = new Map(CULTURES.map((c) => [c.id, c]));

export function culture(id: string): DefCulture {
  const c = PAR_ID.get(id);
  if (!c) throw new Error(`Culture inconnue : ${id}`);
  return c;
}

export function estCulture(id: string): boolean {
  return PAR_ID.has(id);
}

export function culturesDeSaison(s: Saison): DefCulture[] {
  return CULTURES.filter((c) => c.saison === s);
}

export const idGraine = (culture: string): string => `graine_${culture}`;
export const cultureDeGraine = (graine: string): string | null => (graine.startsWith('graine_') ? graine.slice(7) : null);
