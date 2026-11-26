import { RECETTES_DEPART } from '../content/atelier';
import { CHANTIERS } from '../content/moulin';
import { VILLAGEOIS } from '../content/villageois';
import { aleatoire } from '../rng';
import { COTE_GRILLE, ENERGIE_MAX, HEURE_REVEIL, type EtatJeu, type Obstacle, type Parcelle } from '../types';

export function indexCase(x: number, y: number): number {
  return y * COTE_GRILLE + x;
}

export function coords(i: number): { x: number; y: number } {
  return { x: i % COTE_GRILLE, y: Math.floor(i / COTE_GRILLE) };
}

/** Zone débloquée par chaque palier d'extension (0 = ferme de départ). */
export function dansZone(i: number, palier: number): boolean {
  const { x, y } = coords(i);
  if (palier === 0) return x < 4 && y < 4;
  if (palier === 1) return x >= 4 && y < 4;
  return y >= 4;
}

function parcelleVide(debloquee: boolean): Parcelle {
  return { debloquee, labouree: false, arrosee: false, obstacle: null, culture: null, arroseur: false };
}

/** Pose quelques obstacles dans une zone (mauvaises herbes, cailloux, souches). */
export function semerObstacles(etat: EtatJeu, palier: number, nombre: number): void {
  const libres = etat.parcelles.map((_, i) => i).filter((i) => dansZone(i, palier));
  const types: Obstacle[] = ['herbes', 'herbes', 'caillou', 'souche'];
  for (let k = 0; k < nombre && libres.length > 0; k++) {
    const j = Math.floor(aleatoire(etat) * libres.length);
    const i = libres.splice(j, 1)[0] as number;
    const p = etat.parcelles[i];
    if (p) p.obstacle = types[Math.floor(aleatoire(etat) * types.length)] ?? 'herbes';
  }
}

export function nouvellePartie(graine = 20261126): EtatJeu {
  const etat: EtatJeu = {
    graine: graine | 0,
    jour: 0,
    heure: HEURE_REVEIL,
    energie: ENERGIE_MAX,
    pieces: 500,
    meteo: 'soleil',
    meteoDemain: 'soleil',
    parcelles: Array.from({ length: COTE_GRILLE * COTE_GRILLE }, (_, i) => parcelleVide(dansZone(i, 0))),
    sac: { graine_radis: 6, graine_tulipe: 2 },
    caisse: {},
    outils: { arrosoir: 0, houe: 0 },
    extensions: 0,
    machines: [],
    animaux: [],
    prochainAnimal: 1,
    relations: Object.fromEntries(VILLAGEOIS.map((v) => [v.id, { amitie: 0, parleAujourdhui: false, cadeauAujourdhui: false, scenesVues: [] }])),
    commandes: [],
    prochaineCommande: 1,
    chantiers: Object.fromEntries(CHANTIERS.map((c) => [c.id, { livre: {}, fini: false }])),
    recettes: [...RECETTES_DEPART],
    xp: 0,
    objectif: 0,
    compteurObjectif: 0,
    cueillettesDuJour: 0,
    festinVu: false,
    stats: { recoltes: 0, piecesGagnees: 0, cadeaux: 0, commandes: 0, objetsFabriques: 0 },
  };
  semerObstacles(etat, 0, 5);
  return etat;
}

export function cloner(etat: EtatJeu): EtatJeu {
  return structuredClone(etat);
}
