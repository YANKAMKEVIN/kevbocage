import { nouvellePartie } from '../src/core/sim/etat';
import { jouer, type Action } from '../src/core/sim/actions';
import type { EtatJeu } from '../src/core/types';

/** Partie de test sans obstacles, à 9 h (boutiques ouvertes). */
export function partie(modif: (e: EtatJeu) => void = () => {}): EtatJeu {
  const e = nouvellePartie(7);
  for (const p of e.parcelles) p.obstacle = null;
  e.heure = 9 * 60;
  modif(e);
  return e;
}

export function ok(e: EtatJeu, a: Action): void {
  const r = jouer(e, a);
  if (!r.ok) throw new Error(`Action refusée ${JSON.stringify(a)} : ${JSON.stringify(r.evenements)}`);
}

export function refuse(e: EtatJeu, a: Action): string {
  const r = jouer(e, a);
  if (r.ok) throw new Error(`Action acceptée à tort ${JSON.stringify(a)}`);
  const m = r.evenements.find((x) => x.type === 'message');
  return m && m.type === 'message' ? m.texte : '';
}

export function nuits(e: EtatJeu, n: number, arroser = true): void {
  for (let k = 0; k < n; k++) {
    if (arroser) for (const p of e.parcelles) if (p.labouree) p.arrosee = true;
    jouer(e, { type: 'dormir' });
    e.heure = 9 * 60;
  }
}
