import { describe, expect, it } from 'vitest';
import { compter } from '../src/core/sim/inventaire';
import { nuits, ok, partie, refuse } from './aides';

describe('l’atelier', () => {
  it('fabrique de l’engrais avec la recette de départ', () => {
    const e = partie((x) => (x.sac = { foin: 2, pierre: 1 }));
    ok(e, { type: 'fabriquer', id: 'engrais' });
    expect(compter(e.sac, 'engrais')).toBe(2);
    expect(refuse(e, { type: 'fabriquer', id: 'engrais' })).toMatch(/ingrédients/);
  });

  it('refuse un plan inconnu', () => {
    const e = partie((x) => (x.sac = { bois: 99 }));
    expect(refuse(e, { type: 'fabriquer', id: 'tonneau' })).toMatch(/plan/);
  });

  it('la conserverie transforme un fruit en confiture en deux jours', () => {
    const e = partie((x) => (x.sac = { bois: 10, pierre: 4, fraise: 1, radis: 1 }));
    ok(e, { type: 'fabriquer', id: 'bocal' });
    expect(e.machines).toHaveLength(1);
    expect(refuse(e, { type: 'charger', machine: 0, entree: 'radis' })).toMatch(/convient/);
    ok(e, { type: 'charger', machine: 0, entree: 'fraise' });
    expect(refuse(e, { type: 'charger', machine: 0, entree: 'fraise' })).toMatch(/occupée/);
    nuits(e, 1);
    expect(refuse(e, { type: 'recuperer', machine: 0 })).toBeTruthy();
    nuits(e, 1);
    ok(e, { type: 'recuperer', machine: 0 });
    expect(compter(e.sac, 'confiture')).toBe(1);
  });

  it('la ruche produit tous les trois jours, mais pas en hiver', () => {
    const e = partie((x) => {
      x.recettes.push('ruche');
      x.sac = { bois: 14, pierre: 2 };
    });
    ok(e, { type: 'fabriquer', id: 'ruche' });
    nuits(e, 3);
    ok(e, { type: 'recuperer', machine: 0 });
    e.jour = 36; // hiver
    nuits(e, 6);
    expect(e.machines[0]?.sortie).toBeNull();
  });

  it('l’atelier a une capacité limitée', () => {
    const e = partie((x) => (x.sac = { bois: 999, pierre: 999 }));
    for (let k = 0; k < 8; k++) ok(e, { type: 'fabriquer', id: 'bocal' });
    expect(refuse(e, { type: 'fabriquer', id: 'bocal' })).toMatch(/plein/);
  });
});
