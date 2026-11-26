import type { DefObjet } from '../types';
import { CULTURES, idGraine } from './cultures';

const BASE: DefObjet[] = [
  // Récoltes du printemps
  { id: 'radis', nom: 'Radis', categorie: 'culture', prix: 35, image: 'radis', energie: 12 },
  { id: 'fraise', nom: 'Fraise', categorie: 'culture', prix: 55, image: 'fraise', energie: 18, fruit: true },
  { id: 'pois', nom: 'Petits pois', categorie: 'culture', prix: 50, image: 'pois', energie: 14 },
  { id: 'tulipe', nom: 'Tulipe', categorie: 'fleur', prix: 50, image: 'tulipe' },
  // Été
  { id: 'tomate', nom: 'Tomate', categorie: 'culture', prix: 50, image: 'tomate', energie: 16 },
  { id: 'mais', nom: 'Maïs', categorie: 'culture', prix: 70, image: 'mais', energie: 20 },
  { id: 'melon', nom: 'Melon', categorie: 'culture', prix: 230, image: 'melon', energie: 40, fruit: true },
  { id: 'tournesol', nom: 'Tournesol', categorie: 'fleur', prix: 85, image: 'tournesol' },
  // Automne
  { id: 'citrouille', nom: 'Citrouille', categorie: 'culture', prix: 320, image: 'citrouille', energie: 45 },
  { id: 'raisin', nom: 'Raisin', categorie: 'culture', prix: 70, image: 'raisin', energie: 18, fruit: true },
  { id: 'betterave', nom: 'Betterave', categorie: 'culture', prix: 60, image: 'betterave', energie: 16 },
  { id: 'chou', nom: 'Chou', categorie: 'culture', prix: 160, image: 'chou', energie: 30 },
  // Hiver
  { id: 'chou_frise', nom: 'Chou frisé', categorie: 'culture', prix: 120, image: 'chou_frise', energie: 26 },
  { id: 'perce_neige', nom: 'Perce-neige', categorie: 'fleur', prix: 65, image: 'perce_neige' },
  { id: 'navet', nom: 'Navet d’hiver', categorie: 'culture', prix: 45, image: 'navet', energie: 12 },
  { id: 'baie_givre', nom: 'Baie de givre', categorie: 'culture', prix: 85, image: 'baie_givre', energie: 22, fruit: true },
  // Cueillette du bois
  { id: 'morille', nom: 'Morille', categorie: 'cueillette', prix: 60, image: 'morille', energie: 15 },
  { id: 'mure', nom: 'Mûres sauvages', categorie: 'cueillette', prix: 40, image: 'mure', energie: 12, fruit: true },
  { id: 'noisette', nom: 'Noisettes', categorie: 'cueillette', prix: 45, image: 'noisette', energie: 12 },
  { id: 'houx', nom: 'Branche de houx', categorie: 'cueillette', prix: 50, image: 'houx' },
  // Ressources
  { id: 'bois', nom: 'Bois', categorie: 'ressource', prix: 4, image: 'bois' },
  { id: 'pierre', nom: 'Pierre', categorie: 'ressource', prix: 4, image: 'pierre' },
  { id: 'foin', nom: 'Foin', categorie: 'ressource', prix: 10, image: 'foin', description: 'Nourrit les animaux.' },
  // Animaux
  { id: 'oeuf', nom: 'Œuf', categorie: 'animal', prix: 50, image: 'oeuf', energie: 14 },
  { id: 'lait', nom: 'Lait', categorie: 'animal', prix: 110, image: 'lait', energie: 20 },
  // Artisanat
  { id: 'fromage', nom: 'Fromage', categorie: 'artisanat', prix: 260, image: 'fromage', energie: 40 },
  { id: 'miel', nom: 'Miel', categorie: 'artisanat', prix: 160, image: 'miel', energie: 30 },
  { id: 'confiture', nom: 'Confiture', categorie: 'artisanat', prix: 170, image: 'confiture', energie: 35 },
  { id: 'jus', nom: 'Jus de raisin', categorie: 'artisanat', prix: 240, image: 'jus', energie: 30 },
  { id: 'engrais', nom: 'Engrais', categorie: 'outil', prix: 20, image: 'engrais', description: 'Accélère la pousse d’un jour et améliore la qualité.' },
  { id: 'arroseur', nom: 'Arroseur', categorie: 'outil', prix: 60, image: 'arroseur', description: 'Arrose chaque matin les 8 parcelles voisines.' },
  // Machines (objets posables dans l'atelier)
  { id: 'bocal', nom: 'Conserverie', categorie: 'machine', prix: 0, image: 'bocal', description: 'Fruit → confiture en 2 jours.' },
  { id: 'tonneau', nom: 'Tonneau', categorie: 'machine', prix: 0, image: 'tonneau', description: 'Raisin ou baie → jus en 3 jours.' },
  { id: 'presse', nom: 'Presse à fromage', categorie: 'machine', prix: 0, image: 'presse', description: 'Lait → fromage en 1 jour.' },
  { id: 'ruche', nom: 'Ruche', categorie: 'machine', prix: 0, image: 'ruche', description: 'Donne du miel tous les 3 jours, sauf en hiver.' },
];

const GRAINES: DefObjet[] = CULTURES.map((c) => ({
  id: idGraine(c.id),
  nom: `Graines de ${c.nom.toLowerCase()}`,
  categorie: 'graine',
  prix: Math.floor(c.prixGraine / 2),
  image: 'graines',
}));

export const OBJETS: readonly DefObjet[] = [...BASE, ...GRAINES];
const PAR_ID = new Map(OBJETS.map((o) => [o.id, o]));

export function objet(id: string): DefObjet {
  const o = PAR_ID.get(id);
  if (!o) throw new Error(`Objet inconnu : ${id}`);
  return o;
}

export const existe = (id: string): boolean => PAR_ID.has(id);

/** Prix de vente d'un objet selon sa qualité (0 normale, 1 argent, 2 or). */
export function prixVente(id: string, qualite: number = 0): number {
  return Math.round(objet(id).prix * (1 + 0.25 * qualite));
}
