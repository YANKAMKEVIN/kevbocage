import { describe, expect, it } from 'vitest';
import { compter } from '../src/core/sim/inventaire';
import { valeurCaisse } from '../src/core/sim/temps';
import { nuits, ok, partie, refuse } from './aides';

describe('commerce et caisse', () => {
  it('acheter des graines de saison, refuser hors saison et la nuit', () => {
    const e = partie();
    ok(e, { type: 'acheter', id: 'graine_fraise', n: 2 });
    expect(e.pieces).toBe(500 - 160);
    expect(refuse(e, { type: 'acheter', id: 'graine_melon', n: 1 })).toMatch(/saison/);
    e.heure = 20 * 60;
    expect(refuse(e, { type: 'acheter', id: 'graine_radis', n: 1 })).toMatch(/fermée/);
  });

  it('refuse un achat sans assez de pièces', () => {
    const e = partie((x) => (x.pieces = 10));
    expect(refuse(e, { type: 'acheter', id: 'graine_radis', n: 1 })).toMatch(/pièces/);
    expect(e.pieces).toBe(10);
  });

  it('la caisse est payée pendant la nuit, qualité comprise', () => {
    const e = partie((x) => {
      x.sac = { radis: 2, 'radis#2': 1 };
    });
    ok(e, { type: 'deposer', cle: 'radis', n: 2 });
    ok(e, { type: 'deposer', cle: 'radis#2', n: 1 });
    expect(valeurCaisse(e.caisse)).toBe(35 * 2 + Math.round(35 * 1.5));
    const avant = e.pieces;
    nuits(e, 1);
    expect(e.pieces - avant).toBe(35 * 2 + 53);
    expect(e.caisse).toEqual({});
  });

  it('on peut reprendre un objet de la caisse', () => {
    const e = partie((x) => (x.sac = { tulipe: 1 }));
    ok(e, { type: 'deposer', cle: 'tulipe', n: 1 });
    ok(e, { type: 'reprendre', cle: 'tulipe' });
    expect(compter(e.sac, 'tulipe')).toBe(1);
  });

  it('les graines et ressources ne se vendent pas toutes : refus des machines', () => {
    const e = partie((x) => (x.sac = { bocal: 1 }));
    expect(refuse(e, { type: 'deposer', cle: 'bocal', n: 1 })).toMatch(/vend/);
  });

  it('manger rend de l’énergie', () => {
    const e = partie((x) => {
      x.energie = 50;
      x.sac = { melon: 1, pierre: 1 };
    });
    ok(e, { type: 'manger', cle: 'melon' });
    expect(e.energie).toBe(90);
    expect(refuse(e, { type: 'manger', cle: 'pierre' })).toMatch(/mange/);
  });

  it('forge : améliorer l’arrosoir contre pièces et pierres', () => {
    const e = partie((x) => {
      x.pieces = 900;
      x.sac = { pierre: 20 };
    });
    ok(e, { type: 'ameliorer', outil: 'arrosoir' });
    expect(e.outils.arrosoir).toBe(1);
    expect(e.pieces).toBe(100);
    expect(compter(e.sac, 'pierre')).toBe(5);
    expect(refuse(e, { type: 'ameliorer', outil: 'arrosoir' })).toBeTruthy();
  });

  it('mairie : la seconde extension exige les fondations', () => {
    const e = partie((x) => {
      x.pieces = 10000;
      x.sac = { bois: 100 };
    });
    ok(e, { type: 'extension' });
    expect(e.parcelles.filter((p) => p.debloquee)).toHaveLength(24);
    expect(refuse(e, { type: 'extension' })).toMatch(/fondations/);
    e.chantiers['fondations']!.fini = true;
    ok(e, { type: 'extension' });
    expect(e.parcelles.filter((p) => p.debloquee)).toHaveLength(36);
  });

  it('animaux : poules dès le départ, vaches après la meule, étable limitée', () => {
    const e = partie((x) => (x.pieces = 20000));
    for (let k = 0; k < 4; k++) ok(e, { type: 'acheterAnimal', animal: 'poule' });
    expect(refuse(e, { type: 'acheterAnimal', animal: 'poule' })).toMatch(/pleine/);
    expect(refuse(e, { type: 'acheterAnimal', animal: 'vache' })).toMatch(/meule/);
    e.chantiers['meule']!.fini = true;
    ok(e, { type: 'acheterAnimal', animal: 'vache' });
    expect(new Set(e.animaux.map((a) => a.id)).size).toBe(5);
  });

  it('animaux nourris : produit le lendemain, qualité selon l’affection', () => {
    const e = partie((x) => {
      x.pieces = 2000;
      x.sac = { foin: 5 };
    });
    ok(e, { type: 'acheterAnimal', animal: 'poule' });
    const id = e.animaux[0]!.id;
    expect(refuse(e, { type: 'ramasser', animal: id })).toBeTruthy();
    ok(e, { type: 'nourrir', animal: id });
    ok(e, { type: 'caresser', animal: id });
    nuits(e, 1);
    ok(e, { type: 'ramasser', animal: id });
    expect(compter(e.sac, 'oeuf')).toBe(1);
    nuits(e, 1);
    expect(e.animaux[0]!.produitPret).toBe(false);
    expect(e.animaux[0]!.affection).toBeLessThan(26);
  });

  it('les plans s’achètent une seule fois', () => {
    const e = partie((x) => (x.pieces = 5000));
    ok(e, { type: 'acheterPlan', recette: 'tonneau' });
    expect(refuse(e, { type: 'acheterPlan', recette: 'tonneau' })).toMatch(/déjà/);
    expect(refuse(e, { type: 'acheterPlan', recette: 'presse' })).toMatch(/meule/);
  });
});
