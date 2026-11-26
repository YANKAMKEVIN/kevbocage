import { describe, expect, it } from 'vitest';
import { a, ajouter, cle, compter, decoder, retirer, retirerCle, retirerTout } from '../src/core/sim/inventaire';
import { anneeDu, formatDate, formatHeure, jourDansSaison, saisonDu } from '../src/core/sim/calendrier';
import { aleatoire, choisir, entre, suivant } from '../src/core/rng';
import { tirerMeteo } from '../src/core/sim/temps';

describe('inventaire', () => {
  it('encode et décode les qualités', () => {
    expect(cle('tomate')).toBe('tomate');
    expect(cle('tomate', 2)).toBe('tomate#2');
    expect(decoder('tomate#1')).toEqual({ id: 'tomate', qualite: 1 });
    expect(decoder('tomate#9')).toEqual({ id: 'tomate', qualite: 0 });
  });

  it('retire d’abord la qualité la plus basse, et rien si insuffisant', () => {
    const sac: Record<string, number> = {};
    ajouter(sac, 'radis', 1);
    ajouter(sac, 'radis', 2, 2);
    expect(compter(sac, 'radis')).toBe(3);
    expect(retirer(sac, 'radis', 4)).toBe(false);
    expect(compter(sac, 'radis')).toBe(3);
    expect(retirer(sac, 'radis', 2)).toBe(true);
    expect(sac).toEqual({ 'radis#2': 1 });
  });

  it('retirerCle et retirerTout sont atomiques', () => {
    const sac: Record<string, number> = { bois: 5, pierre: 1 };
    expect(retirerCle(sac, 'bois', 0)).toBe(false);
    expect(retirerTout(sac, { bois: 2, pierre: 2 })).toBe(false);
    expect(sac).toEqual({ bois: 5, pierre: 1 });
    expect(a(sac, { bois: 5 })).toBe(true);
    expect(retirerTout(sac, { bois: 5, pierre: 1 })).toBe(true);
    expect(sac).toEqual({});
  });
});

describe('calendrier', () => {
  it('découpe l’année en quatre saisons de 12 jours', () => {
    expect(saisonDu(0)).toBe('printemps');
    expect(saisonDu(12)).toBe('ete');
    expect(saisonDu(47)).toBe('hiver');
    expect(saisonDu(48)).toBe('printemps');
    expect(jourDansSaison(13)).toBe(2);
    expect(anneeDu(48)).toBe(2);
  });

  it('formate heures et dates en français', () => {
    expect(formatHeure(6 * 60 + 5)).toBe('06:05');
    expect(formatHeure(25 * 60)).toBe('01:00');
    expect(formatDate(14)).toBe('Été · jour 3 · an 1');
  });
});

describe('hasard déterministe', () => {
  it('même graine, même suite', () => {
    const x = { graine: 42 };
    const y = { graine: 42 };
    const sx = Array.from({ length: 20 }, () => aleatoire(x));
    const sy = Array.from({ length: 20 }, () => aleatoire(y));
    expect(sx).toEqual(sy);
    for (const v of sx) expect(v).toBeGreaterThanOrEqual(0);
    for (const v of sx) expect(v).toBeLessThan(1);
    expect(suivant(1)[0]).not.toBe(1);
  });

  it('entre et choisir restent dans les bornes', () => {
    const p = { graine: 3 };
    for (let i = 0; i < 200; i++) {
      const n = entre(p, 2, 5);
      expect(n).toBeGreaterThanOrEqual(2);
      expect(n).toBeLessThanOrEqual(5);
    }
    expect(() => choisir(p, [])).toThrow();
  });

  it('pas de neige hors de l’hiver, et la météo est variée', () => {
    const p = { graine: 9 } as Parameters<typeof tirerMeteo>[0];
    const ete = new Set(Array.from({ length: 300 }, () => tirerMeteo(p, 'ete')));
    expect(ete.has('neige')).toBe(false);
    expect(ete.size).toBeGreaterThanOrEqual(3);
    const hiver = new Set(Array.from({ length: 300 }, () => tirerMeteo(p, 'hiver')));
    expect(hiver.has('neige')).toBe(true);
  });
});
