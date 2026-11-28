import type { Qualite } from '../types';

/** Clés du sac : « tomate » (qualité normale), « tomate#1 » (argent), « tomate#2 » (or). */
export function cle(id: string, qualite: Qualite = 0): string {
  return qualite === 0 ? id : `${id}#${qualite}`;
}

export function decoder(c: string): { id: string; qualite: Qualite } {
  const [id = '', q] = c.split('#');
  const n = Number(q ?? 0);
  return { id, qualite: (n === 1 || n === 2 ? n : 0) as Qualite };
}

/** Une clé est canonique si elle se réécrit à l'identique (« tomate#0 » ou « tomate#9 » ne le sont pas). */
export function estCleCanonique(k: string): boolean {
  const { id, qualite } = decoder(k);
  return id !== '' && cle(id, qualite) === k;
}

/** Quantité saisie valide : entier strictement positif. */
export const quantiteValide = (n: number): boolean => Number.isInteger(n) && n >= 1;

export type Sac = Record<string, number>;

export function ajouter(sac: Sac, id: string, n = 1, qualite: Qualite = 0): void {
  if (!Number.isInteger(n) || n <= 0) return;
  const k = cle(id, qualite);
  sac[k] = (sac[k] ?? 0) + n;
}

/** Nombre total d'un objet, toutes qualités confondues. */
export function compter(sac: Sac, id: string): number {
  return (sac[id] ?? 0) + (sac[`${id}#1`] ?? 0) + (sac[`${id}#2`] ?? 0);
}

export function a(sac: Sac, besoins: Record<string, number>): boolean {
  return Object.entries(besoins).every(([id, n]) => compter(sac, id) >= n);
}

/** Retire n exemplaires en commençant par la plus basse qualité. Renvoie false sans rien toucher si insuffisant. */
export function retirer(sac: Sac, id: string, n = 1): boolean {
  if (!Number.isInteger(n) || n < 0 || compter(sac, id) < n) return false;
  let reste = n;
  for (const k of [id, `${id}#1`, `${id}#2`]) {
    const dispo = sac[k] ?? 0;
    const pris = Math.min(dispo, reste);
    if (pris > 0) {
      const r = dispo - pris;
      if (r === 0) delete sac[k];
      else sac[k] = r;
      reste -= pris;
    }
    if (reste === 0) break;
  }
  return true;
}

/** Retire une clé exacte (qualité précise). */
export function retirerCle(sac: Sac, k: string, n = 1): boolean {
  const dispo = sac[k] ?? 0;
  if (!Number.isInteger(n) || n <= 0 || dispo < n) return false;
  if (dispo === n) delete sac[k];
  else sac[k] = dispo - n;
  return true;
}

export function retirerTout(sac: Sac, besoins: Record<string, number>): boolean {
  if (!a(sac, besoins)) return false;
  for (const [id, n] of Object.entries(besoins)) retirer(sac, id, n);
  return true;
}
