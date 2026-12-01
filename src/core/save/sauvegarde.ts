/**
 * Sauvegarde versionnée et robuste.
 * - Schéma versionné avec migrations successives (v1 → v2 → v3 → v4).
 * - Enveloppe avec somme de contrôle : une écriture tronquée ou modifiée est détectée.
 * - Copie de secours tournante : si la principale est illisible, on repart de la précédente.
 * - Validation stricte champ par champ (validation.ts).
 * - Export / import d'un code texte pour changer d'appareil.
 */
import type { EtatJeu } from '../types';
import { booleen, entier, estObjet, validerPartie, type Brut } from './validation';

export const VERSION_SAUVEGARDE = 4;
export const CLE_PRINCIPALE = 'kevbocage.sauvegarde';
export const CLE_SECOURS = 'kevbocage.sauvegarde.secours';
/** Une principale illisible (version future, corruption) est mise de côté ici au lieu d'être écrasée. */
export const CLE_QUARANTAINE = 'kevbocage.sauvegarde.illisible';

export interface Reglages {
  musique: boolean;
  sons: boolean;
  vibrations: boolean;
  vitesseTexte: number; // 1 normal, 2 rapide
}

export interface Sauvegarde {
  version: typeof VERSION_SAUVEGARDE;
  partie: EtatJeu | null;
  reglages: Reglages;
  introVue: boolean;
  /** Le premier geste guidé (main fantôme sur une parcelle) a été fait : la main ne revient plus. */
  guideFait: boolean;
  creeLe: number;
  majLe: number;
}

export interface Stockage {
  getItem(cle: string): string | null;
  setItem(cle: string, valeur: string): void;
  removeItem(cle: string): void;
}

export function sauvegardeNeuve(maintenant = Date.now()): Sauvegarde {
  return {
    version: VERSION_SAUVEGARDE,
    partie: null,
    reglages: { musique: true, sons: true, vibrations: true, vitesseTexte: 1 },
    introVue: false,
    guideFait: false,
    creeLe: maintenant,
    majLe: maintenant,
  };
}

/** Hachage FNV-1a 32 bits. */
export function somme(t: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < t.length; i++) {
    h ^= t.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

/**
 * Historique du schéma :
 * v1 (prototype) : { v: 1, argent, jour, champs: [{ etat: 'herbe'|'terre'|'eau', plante?, age? }], sac }
 * v2 : renommage argent → pieces, champs → parcelles (objets complets), réglages séparés.
 * v3 : partie imbriquée dans une enveloppe { partie, reglages, introVue } (animaux, machines, relations…).
 * v4 : drapeau guideFait (premier geste guidé). Un joueur déjà arrivé à la ferme (introVue) ne revoit pas la main.
 */
const MIGRATIONS: Record<number, (d: Brut) => Brut> = {
  1: (d) => {
    const champs = Array.isArray(d['champs']) ? d['champs'] : [];
    return {
      version: 2,
      pieces: d['argent'],
      jour: d['jour'],
      sac: d['sac'],
      musique: d['musique'],
      parcelles: champs.map((c: unknown) => {
        const o = estObjet(c) ? c : {};
        const plante = typeof o['plante'] === 'string' ? o['plante'] : null;
        return {
          debloquee: true,
          labouree: o['etat'] === 'terre' || o['etat'] === 'eau',
          arrosee: o['etat'] === 'eau',
          obstacle: null,
          culture: plante ? { id: plante, age: o['age'] ?? 0, sec: 0, engrais: false, fletrie: false } : null,
          arroseur: false,
        };
      }),
    };
  },
  2: (d) => {
    const { musique, version: _v, ...partie } = d;
    return { version: 3, partie, reglages: { musique: booleen(musique, true) }, introVue: true, creeLe: Date.now(), majLe: Date.now() };
  },
  3: (d) => ({ ...d, version: 4, guideFait: booleen(d['introVue'], false) }),
};

export function migrer(d: Brut): Brut {
  let courant = d;
  let version = entier(courant['version'] ?? courant['v'], 0);
  if (version > VERSION_SAUVEGARDE) throw new Error(`Sauvegarde d’une version future (${version})`);
  if (version < 1) throw new Error('Sauvegarde sans version');
  while (version < VERSION_SAUVEGARDE) {
    const m = MIGRATIONS[version];
    if (!m) throw new Error(`Aucune migration depuis la version ${version}`);
    courant = m(courant);
    version++;
  }
  return courant;
}

export function valider(d: Brut, maintenant = Date.now()): Sauvegarde {
  const neuve = sauvegardeNeuve(maintenant);
  const r = estObjet(d['reglages']) ? d['reglages'] : {};
  return {
    version: VERSION_SAUVEGARDE,
    partie: estObjet(d['partie']) ? validerPartie(d['partie']) : null,
    reglages: {
      musique: booleen(r['musique'], neuve.reglages.musique),
      sons: booleen(r['sons'], neuve.reglages.sons),
      vibrations: booleen(r['vibrations'], neuve.reglages.vibrations),
      vitesseTexte: entier(r['vitesseTexte'], 1, 1, 2),
    },
    introVue: booleen(d['introVue'], false),
    guideFait: booleen(d['guideFait'], false),
    creeLe: entier(d['creeLe'], maintenant, 0, Number.MAX_SAFE_INTEGER),
    majLe: entier(d['majLe'], maintenant, 0, Number.MAX_SAFE_INTEGER),
  };
}

export function serialiser(s: Sauvegarde): string {
  const donnees = JSON.stringify(s);
  return JSON.stringify({ format: 'kevbocage', somme: somme(donnees), donnees });
}

export function deserialiser(t: string | null, maintenant = Date.now()): Sauvegarde | null {
  if (!t) return null;
  try {
    const env: unknown = JSON.parse(t);
    let brut: unknown;
    if (estObjet(env) && typeof env['donnees'] === 'string') {
      if (env['somme'] !== somme(env['donnees'])) return null;
      brut = JSON.parse(env['donnees']);
    } else {
      brut = env; // anciens formats sans enveloppe
    }
    if (!estObjet(brut)) return null;
    return valider(migrer(brut), maintenant);
  } catch {
    return null;
  }
}

export type SourceChargement = 'principale' | 'secours' | 'neuve';

export function charger(st: Stockage, maintenant = Date.now()): { sauvegarde: Sauvegarde; source: SourceChargement } {
  const lire = (k: string): string | null => {
    try {
      return st.getItem(k);
    } catch {
      return null;
    }
  };
  const p = deserialiser(lire(CLE_PRINCIPALE), maintenant);
  if (p) return { sauvegarde: p, source: 'principale' };
  const s = deserialiser(lire(CLE_SECOURS), maintenant);
  if (s) return { sauvegarde: s, source: 'secours' };
  return { sauvegarde: sauvegardeNeuve(maintenant), source: 'neuve' };
}

/** Écrit ; l'ancienne principale (si valide) devient la copie de secours. */
export function ecrire(st: Stockage, s: Sauvegarde, maintenant = Date.now()): boolean {
  try {
    const actuelle = st.getItem(CLE_PRINCIPALE);
    if (actuelle && deserialiser(actuelle)) st.setItem(CLE_SECOURS, actuelle);
    else if (actuelle && st.getItem(CLE_QUARANTAINE) === null) st.setItem(CLE_QUARANTAINE, actuelle);
    st.setItem(CLE_PRINCIPALE, serialiser({ ...s, majLe: maintenant }));
    return true;
  } catch {
    return false;
  }
}

/** Code d'export : l'enveloppe encodée en base64 (UTF-8 sûr). */
export function exporter(s: Sauvegarde): string {
  const octets = new TextEncoder().encode(serialiser(s));
  let bin = '';
  for (const o of octets) bin += String.fromCharCode(o);
  return btoa(bin);
}

export function importer(code: string, maintenant = Date.now()): Sauvegarde | null {
  try {
    const bin = atob(code.trim());
    const octets = Uint8Array.from(bin, (c) => c.charCodeAt(0));
    return deserialiser(new TextDecoder().decode(octets), maintenant);
  } catch {
    return null;
  }
}

export function stockageMemoire(): Stockage & { donnees: Map<string, string> } {
  const donnees = new Map<string, string>();
  return {
    donnees,
    getItem: (c) => donnees.get(c) ?? null,
    setItem: (c, v) => void donnees.set(c, v),
    removeItem: (c) => void donnees.delete(c),
  };
}
