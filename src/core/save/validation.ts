/** Validation défensive d'une partie lue depuis le stockage : tout champ invalide reprend sa valeur par défaut. */
import { CHANTIERS } from '../content/moulin';
import { existe } from '../content/objets';
import { estCulture } from '../content/cultures';
import { VILLAGEOIS } from '../content/villageois';
import { nouvellePartie } from '../sim/etat';
import { decoder } from '../sim/inventaire';
import {
  COTE_GRILLE, ENERGIE_MAX, HEURE_LIMITE, HEURE_REVEIL,
  type Animal, type Commande, type Culture, type EtatJeu, type Machine, type Meteo, type Obstacle, type Parcelle,
} from '../types';

export type Brut = Record<string, unknown>;
export const estObjet = (v: unknown): v is Brut => typeof v === 'object' && v !== null && !Array.isArray(v);
const liste = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
export const entier = (v: unknown, def: number, min = 0, max = Number.MAX_SAFE_INTEGER): number =>
  typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, Math.floor(v))) : def;
export const booleen = (v: unknown, def: boolean): boolean => (typeof v === 'boolean' ? v : def);
const parmi = <T extends string>(v: unknown, options: readonly T[], def: T): T => (options.includes(v as T) ? (v as T) : def);
const texte = (v: unknown, def: string): string => (typeof v === 'string' && v.length < 200 ? v : def);

const METEOS: readonly Meteo[] = ['soleil', 'pluie', 'orage', 'neige'];
const OBSTACLES: readonly Obstacle[] = ['herbes', 'caillou', 'souche'];

function sac(v: unknown): Record<string, number> {
  const res: Record<string, number> = {};
  if (!estObjet(v)) return res;
  for (const [k, n] of Object.entries(v)) {
    const { id } = decoder(k);
    const q = entier(n, 0);
    if (existe(id) && q > 0) res[k] = q;
  }
  return res;
}

function culture(v: unknown): Culture | null {
  if (!estObjet(v) || typeof v['id'] !== 'string' || !estCulture(v['id'])) return null;
  return { id: v['id'], age: entier(v['age'], 0, 0, 99), sec: entier(v['sec'], 0, 0, 9), engrais: booleen(v['engrais'], false), fletrie: booleen(v['fletrie'], false) };
}

function parcelle(v: unknown, def: Parcelle): Parcelle {
  if (!estObjet(v)) return def;
  const ob = v['obstacle'];
  return {
    debloquee: booleen(v['debloquee'], def.debloquee),
    labouree: booleen(v['labouree'], false),
    arrosee: booleen(v['arrosee'], false),
    obstacle: OBSTACLES.includes(ob as Obstacle) ? (ob as Obstacle) : null,
    culture: culture(v['culture']),
    arroseur: booleen(v['arroseur'], false),
  };
}

function machine(v: unknown): Machine | null {
  if (!estObjet(v)) return null;
  const type = parmi(v['type'], ['bocal', 'tonneau', 'presse', 'ruche'] as const, 'bocal');
  if (v['type'] !== type) return null;
  const obj = (x: unknown): string | null => (typeof x === 'string' && existe(x) ? x : null);
  return { type, entree: obj(v['entree']), sortie: obj(v['sortie']), jours: entier(v['jours'], 0, 0, 9) };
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
  const animaux = liste(d['animaux']).map(animal).filter((a): a is Animal => !!a);
  return {
    graine,
    jour: entier(d['jour'], 0, 0, 99999),
    heure: entier(d['heure'], HEURE_REVEIL, HEURE_REVEIL, HEURE_LIMITE),
    energie: entier(d['energie'], ENERGIE_MAX, 0, ENERGIE_MAX),
    pieces: entier(d['pieces'], 0),
    meteo: parmi(d['meteo'], METEOS, 'soleil'),
    meteoDemain: parmi(d['meteoDemain'], METEOS, 'soleil'),
    parcelles: Array.from({ length: COTE_GRILLE * COTE_GRILLE }, (_, i) => parcelle(parcelles[i], neuve.parcelles[i] as Parcelle)),
    sac: sac(d['sac']),
    caisse: sac(d['caisse']),
    outils: { arrosoir: entier(outils['arrosoir'], 0, 0, 2), houe: entier(outils['houe'], 0, 0, 1) },
    extensions: entier(d['extensions'], 0, 0, 2),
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
          scenesVues: liste(r['scenesVues']).filter((p): p is number => p === 2 || p === 4 || p === 6 || p === 8),
        }];
      }),
    ),
    commandes: liste(d['commandes']).map(commande).filter((c): c is Commande => !!c).slice(0, 3),
    prochaineCommande: entier(d['prochaineCommande'], 1, 1),
    chantiers: Object.fromEntries(
      CHANTIERS.map((c) => {
        const ch = estObjet(chantiers[c.id]) ? (chantiers[c.id] as Brut) : {};
        const livre: Record<string, number> = {};
        if (estObjet(ch['livre'])) for (const [k, n] of Object.entries(ch['livre'])) if (k in c.besoins) livre[k] = entier(n, 0, 0, c.besoins[k]);
        return [c.id, { livre, fini: booleen(ch['fini'], false) }];
      }),
    ),
    recettes: [...new Set([...neuve.recettes, ...liste(d['recettes']).filter((r): r is string => typeof r === 'string' && existe(r))])],
    xp: entier(d['xp'], 0),
    objectif: entier(d['objectif'], 0, 0, 999),
    compteurObjectif: entier(d['compteurObjectif'], 0),
    cueillettesDuJour: entier(d['cueillettesDuJour'], 0, 0, 99),
    festinVu: booleen(d['festinVu'], false),
    stats: {
      recoltes: entier(stats['recoltes'], 0), piecesGagnees: entier(stats['piecesGagnees'], 0), cadeaux: entier(stats['cadeaux'], 0),
      commandes: entier(stats['commandes'], 0), objetsFabriques: entier(stats['objetsFabriques'], 0),
    },
  };
}
