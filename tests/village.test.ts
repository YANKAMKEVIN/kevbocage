import { describe, expect, it } from 'vitest';
import { compter } from '../src/core/sim/inventaire';
import { coeurs, gout } from '../src/core/sim/village';
import { jouer } from '../src/core/sim/actions';
import { nuits, ok, partie, refuse } from './aides';

describe('le village', () => {
  it('parler une fois par jour fait monter l’amitié', () => {
    const e = partie();
    ok(e, { type: 'parler', villageois: 'theo' });
    ok(e, { type: 'parler', villageois: 'theo' });
    expect(e.relations['theo']?.amitie).toBe(20);
    nuits(e, 1);
    ok(e, { type: 'parler', villageois: 'theo' });
    expect(e.relations['theo']?.amitie).toBe(40);
  });

  it('les cadeaux suivent les goûts, un par jour', () => {
    const e = partie((x) => (x.sac = { tulipe: 2, 'fraise#2': 1 }));
    ok(e, { type: 'offrir', villageois: 'ninon', cle: 'tulipe' });
    expect(e.relations['ninon']?.amitie).toBe(80);
    expect(refuse(e, { type: 'offrir', villageois: 'ninon', cle: 'tulipe' })).toMatch(/déjà/);
    ok(e, { type: 'offrir', villageois: 'theo', cle: 'tulipe' });
    expect(e.relations['theo']?.amitie).toBe(0);
    ok(e, { type: 'offrir', villageois: 'rosalie', cle: 'fraise#2' });
    expect(e.relations['rosalie']?.amitie).toBe(100);
    expect(gout('gaspard', 'citrouille')).toBe('aime');
  });

  it('un anniversaire triple l’effet du cadeau', () => {
    const e = partie((x) => {
      x.jour = 6; // printemps 7 : Rosalie
      x.sac = { miel: 1 };
    });
    ok(e, { type: 'offrir', villageois: 'rosalie', cle: 'miel' });
    expect(e.relations['rosalie']?.amitie).toBe(240);
  });

  it('une scène de cœur se joue une fois et donne sa récompense', () => {
    const e = partie((x) => (x.relations['ninon']!.amitie = 390));
    const r = jouer(e, { type: 'parler', villageois: 'ninon' });
    expect(r.evenements.some((v) => v.type === 'scene' && v.palier === 2)).toBe(true);
    expect(compter(e.sac, 'graine_tulipe')).toBe(2 + 6);
    nuits(e, 1);
    const r2 = jouer(e, { type: 'parler', villageois: 'ninon' });
    expect(r2.evenements.some((v) => v.type === 'scene' && v.palier === 4)).toBe(true);
    expect(e.recettes).toContain('ruche');
    expect(coeurs(e.relations['ninon']!.amitie)).toBe(4);
  });

  it('commandes : générées la nuit, livrées contre récompense, expirent', () => {
    const e = partie();
    nuits(e, 1);
    expect(e.commandes.length).toBeGreaterThan(0);
    const c = e.commandes[0]!;
    e.sac[c.objet] = c.quantite;
    const avant = e.pieces;
    ok(e, { type: 'livrerCommande', id: c.id });
    expect(e.pieces - avant).toBe(c.recompense);
    expect(e.relations[c.villageois]?.amitie).toBeGreaterThanOrEqual(60);
    nuits(e, 6);
    for (const x of e.commandes) expect(x.expire).toBeGreaterThanOrEqual(e.jour);
  });

  it('le village dort la nuit', () => {
    const e = partie((x) => (x.heure = 23 * 60));
    expect(refuse(e, { type: 'parler', villageois: 'lea' })).toMatch(/dort/);
  });
});
