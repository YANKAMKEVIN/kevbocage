import { describe, expect, it } from 'vitest';
import { COTE_GRILLE } from '../src/core/types';
import { DEPLACEMENTS, decrireParcelle, parcelleVoisine } from '../src/ui/vues/parcelle';
import { ok, partie } from './aides';

const dir = (k: string): readonly [number, number] => {
  const d = DEPLACEMENTS[k];
  if (!d) throw new Error(k);
  return d;
};

describe('grille au clavier', () => {
  const toutes = (): boolean => true;

  it('les quatre flèches déplacent d’une case', () => {
    const centre = 2 * COTE_GRILLE + 2;
    expect(parcelleVoisine(centre, dir('ArrowRight'), toutes)).toBe(centre + 1);
    expect(parcelleVoisine(centre, dir('ArrowLeft'), toutes)).toBe(centre - 1);
    expect(parcelleVoisine(centre, dir('ArrowDown'), toutes)).toBe(centre + COTE_GRILLE);
    expect(parcelleVoisine(centre, dir('ArrowUp'), toutes)).toBe(centre - COTE_GRILLE);
  });

  it('au bord, on reste sur place (pas de saut à la ligne suivante)', () => {
    expect(parcelleVoisine(0, dir('ArrowLeft'), toutes)).toBe(0);
    expect(parcelleVoisine(0, dir('ArrowUp'), toutes)).toBe(0);
    expect(parcelleVoisine(COTE_GRILLE - 1, dir('ArrowRight'), toutes)).toBe(COTE_GRILLE - 1);
    const dernier = COTE_GRILLE * COTE_GRILLE - 1;
    expect(parcelleVoisine(dernier, dir('ArrowDown'), toutes)).toBe(dernier);
  });

  it('les parcelles verrouillées sont sautées, et si rien n’est ouvert plus loin on ne bouge pas', () => {
    const ouvertes = new Set([0, 3]);
    expect(parcelleVoisine(0, dir('ArrowRight'), (i) => ouvertes.has(i))).toBe(3);
    expect(parcelleVoisine(3, dir('ArrowRight'), (i) => ouvertes.has(i))).toBe(3);
    expect(parcelleVoisine(0, dir('ArrowDown'), (i) => ouvertes.has(i))).toBe(0);
  });

  it('sur une vraie partie, aucune flèche ne mène jamais à une parcelle verrouillée', () => {
    const e = partie();
    const ouverte = (i: number): boolean => !!e.parcelles[i]?.debloquee;
    for (let i = 0; i < e.parcelles.length; i++) {
      if (!ouverte(i)) continue;
      for (const k of Object.keys(DEPLACEMENTS)) expect(ouverte(parcelleVoisine(i, dir(k), ouverte))).toBe(true);
    }
  });
});

describe('description des parcelles (lecteur d’écran)', () => {
  it('suit le cycle labour → semis → arrosage → maturité', () => {
    const e = partie();
    const p = (): NonNullable<(typeof e.parcelles)[number]> => {
      const x = e.parcelles[0];
      if (!x) throw new Error('parcelle');
      return x;
    };
    p().obstacle = null;
    expect(decrireParcelle(p(), 0)).toBe('Parcelle rangée 1, colonne 1 : herbe');
    ok(e, { type: 'labourer', i: 0 });
    expect(decrireParcelle(p(), 0)).toContain('terre sèche');
    ok(e, { type: 'semer', i: 0, graine: 'graine_radis' });
    ok(e, { type: 'arroser', i: 0 });
    expect(decrireParcelle(p(), 0)).toBe('Parcelle rangée 1, colonne 1 : terre arrosée, Radis');
    const c = p().culture;
    if (!c) throw new Error('culture');
    c.age = 99;
    expect(decrireParcelle(p(), 0)).toContain('Radis prête à récolter');
    c.fletrie = true;
    expect(decrireParcelle(p(), 0)).toContain('Radis flétrie');
  });

  it('nomme les obstacles, l’arroseur et les parcelles verrouillées', () => {
    const e = partie();
    const verrouillee = e.parcelles.findIndex((x) => !x.debloquee);
    const pv = e.parcelles[verrouillee];
    if (!pv) throw new Error('aucune parcelle verrouillée au départ');
    expect(decrireParcelle(pv, verrouillee)).toMatch(/verrouillée$/);
    const p = e.parcelles[1];
    if (!p) throw new Error('parcelle');
    for (const [o, mot] of [['herbes', 'herbes folles'], ['caillou', 'caillou'], ['souche', 'souche']] as const) {
      p.obstacle = o;
      expect(decrireParcelle(p, 1)).toContain(mot);
    }
    p.obstacle = null;
    p.arroseur = true;
    expect(decrireParcelle(p, 1)).toContain('arroseur');
  });
});
