/** Les quatre chantiers du Moulin des Quatre Vents : le fil rouge du jeu. */

export interface DefChantier {
  id: string;
  nom: string;
  description: string;
  besoins: Record<string, number>; // 'pieces' = pièces d'or
  recompense: string;
}

export const CHANTIERS: readonly DefChantier[] = [
  {
    id: 'fondations', nom: 'Les fondations', description: 'Consolider la base de pierre et le plancher.',
    besoins: { bois: 30, pierre: 25, radis: 5, tulipe: 3 },
    recompense: 'Plans de l’arroseur offerts, et une nouvelle extension à la mairie.',
  },
  {
    id: 'meule', nom: 'La meule', description: 'Remettre en place la grande meule de granit.',
    besoins: { pierre: 40, tomate: 5, melon: 2, tournesol: 3, oeuf: 5 },
    recompense: 'Plans de la presse à fromage offerts, et des vaches à la graineterie.',
  },
  {
    id: 'ailes', nom: 'Les ailes', description: 'Tendre des toiles neuves sur des ailes de chêne.',
    besoins: { bois: 50, citrouille: 2, raisin: 5, confiture: 2, fromage: 1 },
    recompense: 'Le vent revient sur le bocage : les cultures poussent mieux.',
  },
  {
    id: 'festin', nom: 'Le grand festin', description: 'Préparer la fête qui célébrera le moulin.',
    besoins: { chou_frise: 3, baie_givre: 3, jus: 1, miel: 2, pieces: 3000 },
    recompense: 'La fête des moissons !',
  },
];

export function chantier(id: string): DefChantier {
  const c = CHANTIERS.find((x) => x.id === id);
  if (!c) throw new Error(`Chantier inconnu : ${id}`);
  return c;
}
