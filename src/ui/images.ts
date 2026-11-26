/** Manifeste des images (WebP produites par outils/assets.py à partir des PNG Codex). Sans DOM : testable. */

export const DECORS = [
  'titre', 'ferme_printemps', 'ferme_ete', 'ferme_automne', 'ferme_hiver', 'village', 'foret', 'marche', 'atelier', 'etable', 'maison',
  'moulin_ruine', 'moulin_restaure', 'fin',
] as const;

export const IMAGES = [
  ...DECORS,
  'tuile_herbe', 'tuile_terre', 'tuile_terre_humide',
  'rosalie', 'theo', 'ninon', 'barnabe', 'lea', 'gaspard', 'biscotte', 'heros', 'poule', 'vache',
  // planche_plantes_a
  'plant_radis', 'plant_fraise', 'plant_pois', 'plant_tulipe', 'plant_tomate', 'plant_mais', 'plant_melon', 'plant_tournesol',
  'plant_citrouille', 'plant_raisin', 'plant_betterave', 'plant_chou',
  // planche_plantes_b
  'plant_chou_frise', 'plant_perce_neige', 'plant_navet', 'plant_baie_givre', 'stade_semis', 'stade_pousse', 'stade_jeune', 'stade_fletri',
  'obstacle_herbes', 'obstacle_caillou', 'obstacle_souche', 'fleurs_sauvages',
  // planche_recoltes_a
  'radis', 'fraise', 'pois', 'tulipe', 'tomate', 'mais', 'melon', 'tournesol', 'citrouille', 'raisin', 'betterave', 'chou',
  // planche_recoltes_b
  'chou_frise', 'perce_neige', 'navet', 'baie_givre', 'morille', 'mure', 'noisette', 'houx', 'bois', 'pierre', 'foin', 'oeuf',
  // planche_artisanat
  'lait', 'fromage', 'miel', 'confiture', 'jus', 'engrais', 'arroseur', 'bocal', 'ruche', 'tonneau', 'presse', 'graines',
  // planche_ui
  'piece', 'energie', 'coeur', 'coeur_vide', 'houe', 'arrosoir', 'gant', 'panier', 'soleil', 'pluie', 'orage', 'neige',
] as const;

export type CleImage = (typeof IMAGES)[number];

/** Découpe des planches : ordre de lecture = ordre des objets dans le prompt. */
export const PLANCHES: Record<string, readonly string[]> = {
  planche_plantes_a: IMAGES.slice(IMAGES.indexOf('plant_radis'), IMAGES.indexOf('plant_radis') + 12),
  planche_plantes_b: IMAGES.slice(IMAGES.indexOf('plant_chou_frise'), IMAGES.indexOf('plant_chou_frise') + 12),
  planche_recoltes_a: IMAGES.slice(IMAGES.indexOf('radis'), IMAGES.indexOf('radis') + 12),
  planche_recoltes_b: IMAGES.slice(IMAGES.indexOf('chou_frise'), IMAGES.indexOf('chou_frise') + 12),
  planche_artisanat: IMAGES.slice(IMAGES.indexOf('lait'), IMAGES.indexOf('lait') + 12),
  planche_ui: IMAGES.slice(IMAGES.indexOf('piece'), IMAGES.indexOf('piece') + 12),
};
