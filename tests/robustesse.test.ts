import { describe, expect, it } from 'vitest';
import { jouer } from '../src/core/sim/actions';
import { violations } from '../src/core/sim/invariants';
import { partie, refuse } from './aides';

/** Régressions : entrées absurdes qui créaient des objets fantômes ou faisaient planter la simulation. */
describe('entrées invalides', () => {
  it('déposer une quantité non entière ou NaN est refusé (plus de 1,5 tomate ni de NaN dans le sac)', () => {
    for (const n of [NaN, 1.5, -1, 0, Infinity]) {
      const e = partie((x) => (x.sac = { tomate: 3 }));
      refuse(e, { type: 'deposer', cle: 'tomate', n });
      expect(e.sac).toEqual({ tomate: 3 });
      expect(e.caisse).toEqual({});
    }
  });

  it('déposer une clé non canonique (« tomate#9 ») est refusé', () => {
    const e = partie((x) => (x.sac = { tomate: 3 }));
    refuse(e, { type: 'deposer', cle: 'tomate#9', n: 1 });
    expect(violations(e)).toEqual([]);
  });

  it('acheter NaN ou 2,5 graines ne rend pas la bourse NaN ou fractionnaire', () => {
    for (const n of [NaN, 2.5, Infinity]) {
      const e = partie();
      refuse(e, { type: 'acheter', id: 'graine_radis', n });
      expect(e.pieces).toBe(500);
    }
  });

  it('objets, chantiers ou personnes inconnus : refus propre au lieu d’une exception', () => {
    const e = partie((x) => x.machines.push({ type: 'bocal', entree: null, sortie: null, jours: 0 }));
    expect(() => jouer(e, { type: 'offrir', villageois: 'lea', cle: 'inconnu' })).not.toThrow();
    expect(jouer(e, { type: 'offrir', villageois: 'lea', cle: 'inconnu' }).ok).toBe(false);
    expect(jouer(e, { type: 'charger', machine: 0, entree: 'inconnu' }).ok).toBe(false);
    expect(jouer(e, { type: 'livrerChantier', chantier: 'inconnu' }).ok).toBe(false);
    expect(violations(e)).toEqual([]);
  });
});
