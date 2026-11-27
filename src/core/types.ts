/** Types partagés du cœur de Clos-Fleuri (aucune dépendance au DOM). */

export const SAISONS = ['printemps', 'ete', 'automne', 'hiver'] as const;
export type Saison = (typeof SAISONS)[number];
export type Meteo = 'soleil' | 'pluie' | 'orage' | 'neige';
export type Qualite = 0 | 1 | 2;

export const JOURS_PAR_SAISON = 12;
export const COTE_GRILLE = 6;
export const ENERGIE_MAX = 100;
/** Heure en minutes depuis minuit. */
export const HEURE_REVEIL = 6 * 60;
export const HEURE_LIMITE = 26 * 60;

export type CategorieObjet = 'culture' | 'fleur' | 'cueillette' | 'ressource' | 'animal' | 'artisanat' | 'graine' | 'outil' | 'machine';

export interface DefObjet {
  id: string;
  nom: string;
  categorie: CategorieObjet;
  prix: number; // prix de vente de base (0 = invendable)
  image: string;
  energie?: number; // comestible : énergie rendue
  fruit?: boolean; // accepté par le bocal
  description?: string;
}

export interface DefCulture {
  id: string; // = id de l'objet récolté
  nom: string;
  saison: Saison;
  jours: number;
  repousse?: number;
  prixGraine: number;
  image: string; // image du plant mûr
}

export type Obstacle = 'herbes' | 'caillou' | 'souche';

export interface Culture {
  id: string;
  age: number;
  sec: number; // nuits consécutives sans eau
  engrais: boolean;
  fletrie: boolean;
}

export interface Parcelle {
  debloquee: boolean;
  labouree: boolean;
  arrosee: boolean;
  obstacle: Obstacle | null;
  culture: Culture | null;
  arroseur: boolean;
}

export type TypeMachine = 'bocal' | 'tonneau' | 'presse' | 'ruche';

export interface Machine {
  type: TypeMachine;
  entree: string | null;
  sortie: string | null;
  jours: number; // jours restants avant que la sortie soit prête
}

export type TypeAnimal = 'poule' | 'vache';

export interface Animal {
  id: number;
  type: TypeAnimal;
  nom: string;
  affection: number; // 0..100
  nourri: boolean;
  caresse: boolean;
  produitPret: boolean;
}

export interface Relation {
  amitie: number; // 0..1000, 100 par cœur
  parleAujourdhui: boolean;
  cadeauAujourdhui: boolean;
  scenesVues: number[]; // paliers de cœurs déjà joués
}

export interface Commande {
  id: number;
  villageois: string;
  objet: string;
  quantite: number;
  recompense: number;
  expire: number; // jour absolu limite (inclus)
}

export interface Chantier {
  livre: Record<string, number>;
  fini: boolean;
}

export interface Stats {
  recoltes: number;
  piecesGagnees: number;
  cadeaux: number;
  commandes: number;
  objetsFabriques: number;
}

export interface EtatJeu {
  graine: number; // état du générateur pseudo-aléatoire
  jour: number; // jour absolu, 0 = printemps 1 an 1
  heure: number;
  energie: number;
  pieces: number;
  meteo: Meteo;
  meteoDemain: Meteo;
  parcelles: Parcelle[];
  sac: Record<string, number>; // clé : id ou id#qualité
  caisse: Record<string, number>;
  outils: { arrosoir: number; houe: number };
  extensions: number;
  machines: Machine[];
  animaux: Animal[];
  prochainAnimal: number;
  relations: Record<string, Relation>;
  commandes: Commande[];
  prochaineCommande: number;
  chantiers: Record<string, Chantier>;
  recettes: string[];
  xp: number;
  objectif: number; // index dans la suite d’objectifs guidés
  compteurObjectif: number;
  cueillettesDuJour: number;
  festinVu: boolean;
  stats: Stats;
}

/** Événements renvoyés par la simulation pour l'interface (sons, effets, messages). */
export type Evenement =
  | { type: 'message'; texte: string }
  | { type: 'gain'; objet: string; quantite: number; qualite?: Qualite }
  | { type: 'perte'; objet: string; quantite: number }
  | { type: 'pieces'; montant: number }
  | { type: 'son'; nom: NomSon }
  | { type: 'niveau'; niveau: number }
  | { type: 'objectif'; index: number }
  | { type: 'scene'; villageois: string; palier: number }
  | { type: 'chantier'; id: string }
  | { type: 'festin' };

export type NomSon = 'labour' | 'eau' | 'plante' | 'recolte' | 'pieces' | 'erreur' | 'clic' | 'cadeau' | 'fabrique' | 'animal' | 'bois' | 'pierre' | 'dodo' | 'fanfare';

export interface Resultat {
  ok: boolean;
  evenements: Evenement[];
}
