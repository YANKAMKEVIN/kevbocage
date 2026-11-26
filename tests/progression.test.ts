import { describe, expect, it } from 'vitest';
import { OBJECTIFS } from '../src/core/content/objectifs';
import { niveauDe } from '../src/core/sim/regles';
import { compter } from '../src/core/sim/inventaire';
import { nuits, ok, partie } from './aides';

describe('objectifs guidés et niveaux', () => {
  it('le tutoriel s’enchaîne : labourer, semer, arroser, dormir, récolter, vendre', () => {
    const e = partie();
    for (let i = 0; i < 4; i++) ok(e, { type: 'labourer', i });
    expect(e.objectif).toBe(1);
    expect(compter(e.sac, 'graine_radis')).toBe(10);
    for (const i of [0, 1, 2, 3, 6, 7]) {
      if (i >= 4) ok(e, { type: 'labourer', i });
      ok(e, { type: 'semer', i, graine: 'graine_radis' });
    }
    expect(e.objectif).toBe(2);
    e.parcelles[0]!.arrosee = false;
    ok(e, { type: 'arroser', i: 0 });
    expect(e.objectif).toBe(3);
    nuits(e, 1);
    expect(e.objectif).toBe(4);
    nuits(e, 2);
    ok(e, { type: 'recolter', i: 0 });
    expect(e.objectif).toBe(5);
    ok(e, { type: 'deposer', cle: Object.keys(e.sac).find((k) => k.startsWith('radis'))!, n: 1 });
    expect(e.objectif).toBe(6);
    expect(OBJECTIFS[e.objectif]?.id).toBe('village');
  });

  it('les seuils de niveau sont croissants', () => {
    expect(niveauDe(0)).toBe(1);
    expect(niveauDe(100)).toBe(2);
    expect(niveauDe(99999)).toBe(10);
  });
});
