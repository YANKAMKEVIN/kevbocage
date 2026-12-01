import { describe, expect, it } from 'vitest';
import { CONSEIL_APRES_GESTE, guidage, premierGesteFait } from '../src/core/guide/guide';
import { deserialiser, migrer, sauvegardeNeuve, serialiser, VERSION_SAUVEGARDE } from '../src/core/save/sauvegarde';
import { jouer } from '../src/core/sim/actions';
import { coords, nouvellePartie } from '../src/core/sim/etat';
import { partie } from './aides';

describe('guide : premier geste', () => {
  it('désigne une parcelle d’herbe libre au milieu du champ de départ, à labourer', () => {
    const e = partie();
    const g = guidage(false, e);
    expect(g).not.toBeNull();
    const p = e.parcelles[g!.parcelle]!;
    expect(p.debloquee && !p.labouree && !p.obstacle).toBe(true);
    const { x, y } = coords(g!.parcelle);
    expect([1, 2]).toContain(x);
    expect([1, 2]).toContain(y);
    expect(g!.geste).toBe('labourer');
    expect(g!.consigne).toBe('Touche la parcelle éclairée pour la labourer.');
  });

  it('le niveau 1 se gagne en un geste : toucher la parcelle désignée la laboure', () => {
    for (let graine = 1; graine <= 60; graine++) {
      const e = nouvellePartie(graine);
      const g = guidage(false, e)!;
      expect(e.parcelles[g.parcelle]!.obstacle, `graine ${graine}`).toBeNull();
      const a = { type: 'auto', i: g.parcelle, graine: 'graine_radis' } as const;
      const r = jouer(e, a);
      expect(r.ok && e.parcelles[g.parcelle]!.labouree, `graine ${graine}`).toBe(true);
      expect(premierGesteFait(a, r)).toBe(true);
    }
  });

  it('évite les obstacles, et ne les désigne que s’il ne reste rien d’autre', () => {
    const e = partie();
    const centre = guidage(false, e)!.parcelle;
    e.parcelles[centre]!.obstacle = 'souche';
    const autre = guidage(false, e)!;
    expect(autre.parcelle).not.toBe(centre);
    expect(autre.geste).toBe('labourer');
    for (const p of e.parcelles) if (p.debloquee) p.obstacle = 'herbes';
    const encombre = guidage(false, e)!;
    expect(encombre.geste).toBe('degager');
    expect(encombre.consigne).toContain('dégager');
  });

  it('ne guide plus une fois le geste fait, ni sur une ferme déjà entamée', () => {
    const e = partie();
    expect(guidage(true, e)).toBeNull();
    jouer(e, { type: 'labourer', i: 0 });
    expect(guidage(false, e)).toBeNull();
  });

  it('ne guide pas sans parcelle libre', () => {
    const e = partie((x) => {
      for (const p of x.parcelles) p.debloquee = false;
    });
    expect(guidage(false, e)).toBeNull();
  });

  it('seul un geste réussi sur une parcelle termine le guidage', () => {
    const e = partie();
    const rate = jouer(e, { type: 'arroser', i: 0 });
    expect(rate.ok).toBe(false);
    expect(premierGesteFait({ type: 'arroser', i: 0 }, rate)).toBe(false);
    const voyage = jouer(e, { type: 'voyager', vers: 'village' });
    expect(premierGesteFait({ type: 'voyager', vers: 'village' }, voyage)).toBe(false);
    const labour = jouer(e, { type: 'labourer', i: 0 });
    expect(premierGesteFait({ type: 'labourer', i: 0 }, labour)).toBe(true);
  });

  it('le conseil d’après reste court (une bulle, pas un mur de texte)', () => {
    expect(CONSEIL_APRES_GESTE.length).toBeLessThanOrEqual(140);
  });
});

describe('guide : drapeau dans la sauvegarde versionnée (v4)', () => {
  it('une sauvegarde neuve n’a pas encore fait le premier geste', () => {
    expect(sauvegardeNeuve(1).guideFait).toBe(false);
    expect(VERSION_SAUVEGARDE).toBe(4);
  });

  it('le drapeau survit à un aller-retour', () => {
    const s = { ...sauvegardeNeuve(1), guideFait: true };
    expect(deserialiser(serialiser(s), 1)?.guideFait).toBe(true);
  });

  it('migration v3 → v4 : qui était déjà arrivé à la ferme ne revoit pas la main', () => {
    const v3 = (introVue: boolean) => ({ version: 3, partie: null, reglages: {}, introVue, creeLe: 1, majLe: 1 });
    expect(migrer(v3(true))['guideFait']).toBe(true);
    expect(migrer(v3(false))['guideFait']).toBe(false);
    expect(deserialiser(JSON.stringify(v3(true)), 1)?.guideFait).toBe(true);
    expect(deserialiser(JSON.stringify(v3(true)), 1)?.version).toBe(4);
  });

  it('les prototypes v1 et v2 migrent jusqu’à la v4 sans revoir la main', () => {
    const v1 = { v: 1, argent: 120, jour: 3, champs: [{ etat: 'terre' }], sac: {} };
    const s = deserialiser(JSON.stringify(v1), 1);
    expect(s?.version).toBe(4);
    expect(s?.guideFait).toBe(true);
  });

  it('un drapeau corrompu retombe sur « pas encore fait »', () => {
    const brut = { version: 4, partie: null, reglages: {}, introVue: true, guideFait: 'oui', creeLe: 1, majLe: 1 };
    expect(deserialiser(JSON.stringify(brut), 1)?.guideFait).toBe(false);
  });
});
