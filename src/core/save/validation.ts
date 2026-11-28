/** Validation défensive d'une partie lue depuis le stockage : tout champ invalide reprend sa valeur par défaut. */
import { CHANTIERS } from '../content/moulin';
import { OBJECTIFS } from '../content/objectifs';
import { existe } from '../content/objets';
import { estCulture } from '../content/cultures';
import { VILLAGEOIS } from '../content/villageois';
import { dansZone, nouvellePartie } from '../sim/etat';
import { cle, decoder } from '../sim/inventaire';
import { MACHINES, RECETTES } from '../content/atelier';
import { ANIMAUX } from '../content/commerce';
import {
  COTE_GRILLE, ENERGIE_MAX, HEURE_LIMITE, HEURE_REVEIL,
  type Animal, type Commande, type Culture, type EtatJeu, type Machine, type Meteo, type Obstacle, type Parcelle,
} from '../types';

export type Brut = Record<string, unknown>;
export const estObjet = (v: unknown): v is Brut => typeof v === 'object' && v !== null && !Array.isArray(v);
const liste = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
/** Plafond des compteurs relus (pièces, xp, identifiants) : loin de toute partie réelle, et loin de la limite des entiers sûrs. */
const PLAFOND = 1_000_000_000;
export const entier = (v: unknown, def: number, min = 0, max = PLAFOND): number =>
  typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, Math.floor(v))) : def;
export const booleen = (v: unknown, def: boolean): boolean => (typeof v === 'boolean' ? v : def);
const parmi = <T extends string>(v: unknown, options: readonly T[], def: T): T => (options.includes(v as T) ? (v as T) : def);
const texte = (v: unknown, def: string): string => (typeof v === 'string' && v.length < 200 ? v : def);

const METEOS: readonly Meteo[] = ['soleil', 'pluie', 'orage', 'neige'];
const OBSTACLES: readonly Obstacle[] = ['herbes', 'caillou', 'souche'];

/** Sac : objets inconnus écartés, clés réécrites sous leur forme canonique (« tomate#9 » → « tomate »), doublons fusionnés. */
function sac(v: unknown): Record<string, number> {
  const res: Record<string, number> = {};
  if (!estObjet(v)) return res;
  for (const [k, n] of Object.entries(v)) {
    const { id, qualite } = decoder(k);
    const q = entier(n, 0, 0, 999_999);
    if (!existe(id) || q <= 0) continue;
    const c = cle(id, qualite);
    res[c] = (res[c] ?? 0) + q;
  }
  return res;
}

function culture(v: unknown): Culture | null {
  if (!estObjet(v) || typeof v['id'] !== 'string' || !estCulture(v['id'])) return null;
  return { id: v['id'], age: entier(v['age'], 0, 0, 99), sec: entier(v['sec'], 0, 0, 9), engrais: booleen(v['engrais'], false), fletrie: booleen(v['fletrie'], false) };
}

/** Parcelle cohérente : le déverrouillage découle des extensions, une culture implique une terre labourée sans obstacle ni arroseur. */
function parcelle(v: unknown, def: Parcelle, debloquee: boolean): Parcelle {
  if (!estObjet(v) || !debloquee) return { ...def, debloquee, obstacle: debloquee ? def.obstacle : null };
  const ob = v['obstacle'];
  const c = culture(v['culture']);
  const arroseur = !c && booleen(v['arroseur'], false);
  const obstacle = c || arroseur ? null : OBSTACLES.includes(ob as Obstacle) ? (ob as Obstacle) : null;
  const labouree = !!c || (!arroseur && !obstacle && booleen(v['labouree'], false));
  return { debloquee, labouree, arrosee: labouree && booleen(v['arrosee'], false), obstacle, culture: c, arroseur };
}

/** Garde la première occurrence de chaque identifiant. */
function uniques<T extends { id: number }>(l: T[]): T[] {
  const vus = new Set<number>();
  return l.filter((x) => !vus.has(x.id) && vus.add(x.id));
}

function machine(v: unknown): Machine | null {
  if (!estObjet(v)) return null;
  const type = parmi(v['type'], ['bocal', 'tonneau', 'presse', 'ruche'] as const, 'bocal');
  if (v['type'] !== type) return null;
  const obj = (x: unknown): string | null => (typeof x === 'string' && existe(x) ? x : null);
  const sortie = obj(v['sortie']);
  // Une entrée que la machine ne sait pas transformer serait perdue la nuit : on l'écarte.
  let entree = obj(v['entree']);
  if (entree && (type === 'ruche' || sortie || !MACHINES[type].produit(entree))) entree = null;
  return { type, entree, sortie, jours: entier(v['jours'], 0, 0, 9) };
}

function animal(v: unknown): Animal | null {
  if (!estObjet(v)) return null;
  const type = v['type'] === 'vache' ? 'vache' : v['type'] === 'poule' ? 'poule' : null;
  if (!type) return null;
  return {
    id: entier(v['id'], 0), type, nom: texte(v['nom'], type === 'poule' ? 'Cocotte' : 'Marguerite'),
    affection: entier(v['affection'], 0, 0, 100), nourri: booleen(v['nourri'], false), caresse: booleen(v['caresse'], false),
    produitPret: booleen(v['produitPret'], false),
  };
}

function commande(v: unknown): Commande | null {
  if (!estObjet(v) || typeof v['objet'] !== 'string' || !existe(v['objet'])) return null;
  if (!VILLAGEOIS.some((x) => x.id === v['villageois'])) return null;
  return {
    id: entier(v['id'], 0), villageois: v['villageois'] as string, objet: v['objet'], quantite: entier(v['quantite'], 1, 1, 99),
    recompense: entier(v['recompense'], 0), expire: entier(v['expire'], 0),
  };
}

export function validerPartie(d: Brut): EtatJeu {
  const graine = entier(d['graine'], 1, -2147483648, 2147483647);
  const neuve = nouvellePartie(graine);
  const parcelles = liste(d['parcelles']);
  const relations = estObjet(d['relations']) ? d['relations'] : {};
  const chantiers = estObjet(d['chantiers']) ? d['chantiers'] : {};
  const outils = estObjet(d['outils']) ? d['outils'] : {};
  const stats = estObjet(d['stats']) ? d['stats'] : {};
  const animaux = uniques(liste(d['animaux']).map(animal).filter((a): a is Animal => !!a))
    .filter((a, i, l) => l.slice(0, i).filter((b) => b.type === a.type).length < ANIMAUX[a.type].max);
  const commandes = uniques(liste(d['commandes']).map(commande).filter((c): c is Commande => !!c)).slice(0, 3);
  const extensions = entier(d['extensions'], 0, 0, 2);
  return {
    graine,
    jour: entier(d['jour'], 0, 0, 99999),
    heure: entier(d['heure'], HEURE_REVEIL, HEURE_REVEIL, HEURE_LIMITE),
    energie: entier(d['energie'], ENERGIE_MAX, 0, ENERGIE_MAX),
    pieces: entier(d['pieces'], 0),
    meteo: parmi(d['meteo'], METEOS, 'soleil'),
    meteoDemain: parmi(d['meteoDemain'], METEOS, 'soleil'),
    parcelles: Array.from({ length: COTE_GRILLE * COTE_GRILLE }, (_, i) =>
      parcelle(parcelles[i], neuve.parcelles[i] as Parcelle, [0, 1, 2].some((p) => p <= extensions && dansZone(i, p)))),
    sac: sac(d['sac']),
    caisse: sac(d['caisse']),
    outils: { arrosoir: entier(outils['arrosoir'], 0, 0, 2), houe: entier(outils['houe'], 0, 0, 1) },
    extensions,
    machines: liste(d['machines']).map(machine).filter((m): m is Machine => !!m).slice(0, 8),
    animaux,
    prochainAnimal: Math.max(entier(d['prochainAnimal'], 1), ...animaux.map((a) => a.id + 1), 1),
    relations: Object.fromEntries(
      VILLAGEOIS.map((v) => {
        const r = estObjet(relations[v.id]) ? (relations[v.id] as Brut) : {};
        return [v.id, {
          amitie: entier(r['amitie'], 0, 0, 1000),
          parleAujourdhui: booleen(r['parleAujourdhui'], false),
          cadeauAujourdhui: booleen(r['cadeauAujourdhui'], false),
          scenesVues: [...new Set(liste(r['scenesVues']).filter((p): p is number => p === 2 || p === 4 || p === 6 || p === 8))],
        }];
      }),
    ),
    commandes,
    prochaineCommande: Math.max(entier(d['prochaineCommande'], 1, 1), ...commandes.map((c) => c.id + 1)),
    chantiers: Object.fromEntries(
      CHANTIERS.map((c) => {
        const ch = estObjet(chantiers[c.id]) ? (chantiers[c.id] as Brut) : {};
        const livre: Record<string, number> = {};
        if (estObjet(ch['livre'])) for (const [k, n] of Object.entries(ch['livre'])) if (k in c.besoins) livre[k] = entier(n, 0, 0, c.besoins[k]);
        // « fini » et les livraisons doivent concorder : un chantier fini est entièrement livré.
        const fini = booleen(ch['fini'], false) || Object.entries(c.besoins).every(([k, n]) => (livre[k] ?? 0) >= n);
        return [c.id, { livre: fini ? { ...c.besoins } : livre, fini }];
      }),
    ),
    recettes: [...new Set([...neuve.recettes, ...liste(d['recettes']).filter((r): r is string => typeof r === 'string' && RECETTES.some((x) => x.id === r))])],
    xp: entier(d['xp'], 0),
    objectif: entier(d['objectif'], 0, 0, OBJECTIFS.length),
    compteurObjectif: entier(d['compteurObjectif'], 0),
    cueillettesDuJour: entier(d['cueillettesDuJour'], 0, 0, 99),
    festinVu: booleen(d['festinVu'], false),
    stats: {
      recoltes: entier(stats['recoltes'], 0), piecesGagnees: entier(stats['piecesGagnees'], 0), cadeaux: entier(stats['cadeaux'], 0),
      commandes: entier(stats['commandes'], 0), objetsFabriques: entier(stats['objetsFabriques'], 0),
    },
  };
}
