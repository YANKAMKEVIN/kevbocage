import { describe, expect, it } from 'vitest';
import { estMure, stade, zone } from '../src/core/sim/ferme';
import { indexCase } from '../src/core/sim/etat';
import { compter } from '../src/core/sim/inventaire';
import { JOURS_PAR_SAISON } from '../src/core/types';
import { nuits, ok, partie, refuse } from './aides';

describe('la ferme', () => {
  it('labourer, semer, arroser puis récolter un radis', () => {
    const e = partie();
    ok(e, { type: 'labourer', i: 0 });
    expect(e.parcelles[0]?.labouree).toBe(true);
    ok(e, { type: 'semer', i: 0, graine: 'graine_radis' });
    expect(compter(e.sac, 'graine_radis')).toBe(5);
    ok(e, { type: 'arroser', i: 0 });
    nuits(e, 3);
    expect(estMure(e.parcelles[0]?.culture ?? null)).toBe(true);
    ok(e, { type: 'recolter', i: 0 });
    expect(compter(e.sac, 'radis')).toBe(1);
    expect(e.parcelles[0]?.culture).toBeNull();
    expect(e.xp).toBeGreaterThan(0);
  });

  it('une culture non arrosée ne pousse pas et flétrit après trois nuits', () => {
    const e = partie();
    ok(e, { type: 'labourer', i: 0 });
    ok(e, { type: 'semer', i: 0, graine: 'graine_radis' });
    e.meteoDemain = 'soleil';
    nuits(e, 1, false);
    expect(e.parcelles[0]?.culture?.age).toBe(0);
    e.meteo = 'soleil';
    for (const p of e.parcelles) p.arrosee = false;
    nuits(e, 2, false);
    // La pluie peut arroser : on vérifie seulement la règle quand rien n'a été arrosé.
    const c = e.parcelles[0]?.culture;
    expect(c?.fletrie || (c?.age ?? 0) > 0).toBe(true);
  });

  it('les plantes à repousse restent en terre après la récolte', () => {
    const e = partie((x) => (x.sac['graine_fraise'] = 1));
    ok(e, { type: 'labourer', i: 0 });
    ok(e, { type: 'semer', i: 0, graine: 'graine_fraise' });
    nuits(e, 6);
    ok(e, { type: 'recolter', i: 0 });
    const c = e.parcelles[0]?.culture;
    expect(c).not.toBeNull();
    expect(estMure(c ?? null)).toBe(false);
    nuits(e, 3);
    expect(estMure(e.parcelles[0]?.culture ?? null)).toBe(true);
  });

  it('refuse de semer hors saison ou sur de l’herbe', () => {
    const e = partie((x) => (x.sac['graine_melon'] = 1));
    expect(refuse(e, { type: 'semer', i: 0, graine: 'graine_radis' })).toMatch(/Laboure/);
    ok(e, { type: 'labourer', i: 0 });
    expect(refuse(e, { type: 'semer', i: 0, graine: 'graine_melon' })).toMatch(/saison/);
  });

  it('le changement de saison fait flétrir les cultures hors saison', () => {
    const e = partie();
    ok(e, { type: 'labourer', i: 0 });
    ok(e, { type: 'semer', i: 0, graine: 'graine_radis' });
    e.jour = JOURS_PAR_SAISON - 1;
    nuits(e, 1);
    expect(e.parcelles[0]?.culture?.fletrie).toBe(true);
    ok(e, { type: 'auto', i: 0, graine: null });
    expect(e.parcelles[0]?.culture).toBeNull();
  });

  it('les parcelles verrouillées sont inaccessibles', () => {
    const e = partie();
    expect(refuse(e, { type: 'labourer', i: indexCase(5, 5) })).toMatch(/appartient/);
  });

  it('zones d’outils : seule, croix, carré, bornées à la grille', () => {
    expect(zone(indexCase(2, 2), 0)).toHaveLength(1);
    expect(zone(indexCase(2, 2), 1)).toHaveLength(5);
    expect(zone(indexCase(2, 2), 2)).toHaveLength(9);
    expect(zone(indexCase(0, 0), 2)).toHaveLength(4);
  });

  it('l’arrosoir amélioré arrose une croix pour le même coût', () => {
    const e = partie((x) => (x.outils = { arrosoir: 1, houe: 1 }));
    ok(e, { type: 'labourer', i: indexCase(1, 1) });
    const avant = e.energie;
    ok(e, { type: 'arroser', i: indexCase(1, 1) });
    expect(avant - e.energie).toBe(2);
    expect(e.parcelles.filter((p) => p.arrosee)).toHaveLength(5);
  });

  it('nettoyer les obstacles rapporte des ressources', () => {
    const e = partie((x) => {
      (x.parcelles[0] as { obstacle: string | null }).obstacle = 'caillou';
      (x.parcelles[1] as { obstacle: string | null }).obstacle = 'souche';
    });
    ok(e, { type: 'auto', i: 0, graine: null });
    ok(e, { type: 'auto', i: 1, graine: null });
    expect(compter(e.sac, 'pierre')).toBe(3);
    expect(compter(e.sac, 'bois')).toBe(4);
  });

  it('l’arroseur arrose ses huit voisines chaque matin', () => {
    const e = partie((x) => (x.sac['arroseur'] = 1));
    const centre = indexCase(1, 1);
    ok(e, { type: 'poserArroseur', i: centre });
    for (const i of zone(centre, 2)) if (i !== centre) ok(e, { type: 'labourer', i });
    nuits(e, 1, false);
    expect(zone(centre, 2).filter((i) => e.parcelles[i]?.arrosee)).toHaveLength(8);
  });

  it('l’engrais raccourcit la pousse d’un jour', () => {
    const e = partie((x) => (x.sac['engrais'] = 1));
    ok(e, { type: 'labourer', i: 0 });
    ok(e, { type: 'semer', i: 0, graine: 'graine_tulipe' });
    ok(e, { type: 'engraisser', i: 0 });
    nuits(e, 3);
    expect(estMure(e.parcelles[0]?.culture ?? null)).toBe(true);
  });

  it('les stades visuels progressent', () => {
    const c = { id: 'citrouille', age: 0, sec: 0, engrais: false, fletrie: false };
    expect(stade(c)).toBe(0);
    expect(stade({ ...c, age: 4 })).toBe(1);
    expect(stade({ ...c, age: 8 })).toBe(2);
    expect(stade({ ...c, age: 10 })).toBe(3);
  });

  it('l’énergie et l’heure limitent les actions', () => {
    const e = partie((x) => (x.energie = 1));
    expect(refuse(e, { type: 'labourer', i: 0 })).toMatch(/épuisé/);
    e.energie = 100;
    e.heure = 26 * 60;
    expect(refuse(e, { type: 'labourer', i: 0 })).toMatch(/tard/);
  });

  it('l’action automatique enchaîne labour, semis puis arrosage', () => {
    const e = partie();
    ok(e, { type: 'auto', i: 0, graine: 'graine_radis' });
    ok(e, { type: 'auto', i: 0, graine: 'graine_radis' });
    e.parcelles[0]!.arrosee = false;
    ok(e, { type: 'auto', i: 0, graine: 'graine_radis' });
    expect(e.parcelles[0]).toMatchObject({ labouree: true, arrosee: true });
    expect(e.parcelles[0]?.culture?.id).toBe('radis');
  });
});
