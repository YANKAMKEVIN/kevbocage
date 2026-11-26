/** Constantes d'équilibrage (énergie, temps, progression). */

export const COUT_ENERGIE = {
  labourer: 3,
  arroser: 2,
  herbes: 2,
  caillou: 4,
  souche: 6,
  bois: 8,
  pierre: 8,
  cueillette: 4,
  faucher: 6,
  nourrir: 1,
} as const;

export const DUREE = {
  ferme: 5,
  foret: 30,
  voyage: 20,
  parler: 10,
  cadeau: 5,
  atelier: 10,
  animal: 5,
} as const;

export const MAX_CUEILLETTES = 4;
export const NUITS_AVANT_FLETRIR = 3;
export const MAX_COMMANDES = 3;

export const AMITIE = { parler: 20, aime: 80, apprecie: 45, neutre: 20, deteste: -40, anniversaire: 3, max: 1000, commande: 60 } as const;

/** Seuils d'expérience pour chaque niveau de fermier (niveau 1 à 10). */
export const SEUILS_NIVEAU = [0, 100, 250, 450, 700, 1000, 1400, 1900, 2500, 3200] as const;

export function niveauDe(xp: number): number {
  let n = 1;
  for (let i = 0; i < SEUILS_NIVEAU.length; i++) if (xp >= (SEUILS_NIVEAU[i] ?? Infinity)) n = i + 1;
  return n;
}

export function chancesQualite(niveau: number, engrais: boolean): { or: number; argent: number } {
  return { or: 0.03 + 0.02 * niveau + (engrais ? 0.12 : 0), argent: 0.15 + 0.03 * niveau + (engrais ? 0.2 : 0) };
}

export const PROBA_METEO = {
  printemps: { soleil: 0.6, pluie: 0.35, orage: 0.05, neige: 0 },
  ete: { soleil: 0.7, pluie: 0.15, orage: 0.15, neige: 0 },
  automne: { soleil: 0.55, pluie: 0.4, orage: 0.05, neige: 0 },
  hiver: { soleil: 0.55, pluie: 0.1, orage: 0, neige: 0.35 },
} as const;
