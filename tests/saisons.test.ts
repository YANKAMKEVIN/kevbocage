import { describe, expect, it } from 'vitest';
import { CULTURES, idGraine } from '../src/core/content/cultures';
import { VILLAGEOIS } from '../src/core/content/villageois';
import { jouer } from '../src/core/sim/actions';
import { anneeDu, formatDate, jourDansSaison, saisonDu } from '../src/core/sim/calendrier';
import { estMure, joursRequis, stade } from '../src/core/sim/ferme';
import { compter } from '../src/core/sim/inventaire';
import { PROBA_METEO } from '../src/core/sim/regles';
import { JOURS_PAR_SAISON, SAISONS, type EtatJeu, type Meteo } from '../src/core/types';
import { nuits, ok, partie } from './aides';

const premierJour = (s: (typeof SAISONS)[number]): number => SAISONS.indexOf(s) * JOURS_PAR_SAISON;

/** Plante une culture le premier jour de sa saison sur la parcelle 0, labourée. */
function planter(id: string, engrais = false): EtatJeu {
  const def = CULTURES.find((c) => c.id === id)!;
  return partie((e) => {
    e.jour = premierJour(def.saison);
    e.sac = { [idGraine(id)]: 1, engrais: 1 };
    jouer(e, { type: 'labourer', i: 0 });
    jouer(e, { type: 'semer', i: 0, graine: idGraine(id) });
    if (engrais) jouer(e, { type: 'engraisser', i: 0 });
  });
}

describe('cultures et saisons', () => {
  for (const def of CULTURES) {
    it(`${def.nom} mûrit en exactement ${def.jours} nuits arrosées (${def.jours - 1} avec engrais)`, () => {
      for (const engrais of [false, true]) {
        const e = planter(def.id, engrais);
        const attendu = Math.max(1, def.jours - (engrais ? 1 : 0));
        let dernierStade = 0;
        for (let n = 1; n <= attendu; n++) {
          expect(estMure(e.parcelles[0]!.culture)).toBe(false);
          nuits(e, 1);
          const c = e.parcelles[0]!.culture!;
          // Âges entiers : aucune dérive d'arrondi ne peut décaler la maturité.
          expect(Number.isInteger(c.age)).toBe(true);
          expect(c.age).toBe(n);
          expect(stade(c)).toBeGreaterThanOrEqual(dernierStade);
          dernierStade = stade(c);
        }
        expect(estMure(e.parcelles[0]!.culture)).toBe(true);
        expect(stade(e.parcelles[0]!.culture!)).toBe(3);
      }
    });
  }

  for (const def of CULTURES.filter((c) => c.repousse)) {
    it(`${def.nom} : nombre de récoltes sur une saison conforme à la repousse`, () => {
      const e = planter(def.id);
      let recoltes = 0;
      while (saisonDu(e.jour) === def.saison) {
        if (estMure(e.parcelles[0]!.culture)) {
          ok(e, { type: 'recolter', i: 0 });
          recoltes++;
        }
        nuits(e, 1);
      }
      const derniereChance = JOURS_PAR_SAISON - 1;
      expect(recoltes).toBe(1 + Math.floor((derniereChance - def.jours) / def.repousse!));
      // La saison suivante a fait flétrir le plant.
      expect(e.parcelles[0]!.culture?.fletrie).toBe(true);
    });
  }

  it('une culture semée trop tard flétrit au changement de saison, même arrosée', () => {
    const e = partie((x) => {
      x.jour = JOURS_PAR_SAISON - 2;
      x.sac = { graine_melon: 0, graine_pois: 1 };
    });
    ok(e, { type: 'labourer', i: 0 });
    ok(e, { type: 'semer', i: 0, graine: 'graine_pois' });
    nuits(e, 2);
    expect(saisonDu(e.jour)).toBe('ete');
    expect(e.parcelles[0]!.culture?.fletrie).toBe(true);
    // Le plant flétri s'arrache d'un geste.
    ok(e, { type: 'recolter', i: 0 });
    expect(e.parcelles[0]!.culture).toBeNull();
  });

  it('l’engrais posé tard ne rend jamais une culture mûre deux fois plus vite', () => {
    const e = planter('citrouille');
    nuits(e, 5);
    e.sac['engrais'] = 1;
    ok(e, { type: 'engraisser', i: 0 });
    expect(joursRequis(e.parcelles[0]!.culture!)).toBe(9);
    nuits(e, 4);
    expect(estMure(e.parcelles[0]!.culture)).toBe(true);
  });

  it('une fois le vent revenu (ailes), les cultures mûrissent au plus tard à temps', () => {
    for (const graine of [1, 2, 3, 4, 5]) {
      const e = planter('melon');
      e.graine = graine;
      e.chantiers['ailes']!.fini = true;
      nuits(e, 9);
      expect(estMure(e.parcelles[0]!.culture)).toBe(true);
    }
  });

  it('une culture mûre non récoltée et non arrosée finit par flétrir', () => {
    const e = planter('radis');
    nuits(e, 3);
    expect(estMure(e.parcelles[0]!.culture)).toBe(true);
    for (let k = 0; k < 3; k++) {
      e.meteo = 'soleil';
      e.meteoDemain = 'soleil';
      for (const p of e.parcelles) p.arrosee = false;
      jouer(e, { type: 'dormir' });
      e.meteo = 'soleil';
      for (const p of e.parcelles) p.arrosee = false;
    }
    expect(e.parcelles[0]!.culture?.fletrie).toBe(true);
    expect(compter(e.sac, 'radis')).toBe(0);
  });
});

describe('calendrier et météo', () => {
  it('une année = 4 saisons de 12 jours, puis l’an 2 recommence au printemps', () => {
    const e = partie();
    const vues: string[] = [];
    for (let j = 0; j < 4 * JOURS_PAR_SAISON; j++) {
      if (jourDansSaison(e.jour) === 1) vues.push(saisonDu(e.jour));
      nuits(e, 1);
    }
    expect(vues).toEqual([...SAISONS]);
    expect(e.jour).toBe(48);
    expect(anneeDu(e.jour)).toBe(2);
    expect(formatDate(e.jour)).toBe('Printemps · jour 1 · an 2');
  });

  it('chaque anniversaire est annoncé le matin du bon jour, chaque année', () => {
    const e = partie();
    const annonces: Record<string, number[]> = {};
    for (let j = 0; j < 2 * 48; j++) {
      const r = jouer(e, { type: 'dormir' });
      e.heure = 9 * 60;
      for (const ev of r.evenements) {
        if (ev.type !== 'message' || !ev.texte.includes('anniversaire')) continue;
        const v = VILLAGEOIS.find((x) => ev.texte.includes(x.nom))!;
        (annonces[v.id] ??= []).push(e.jour);
      }
    }
    for (const v of VILLAGEOIS) {
      const jour = premierJour(v.anniversaire.saison) + v.anniversaire.jour - 1;
      expect(annonces[v.id]).toEqual([jour, jour + 48]);
    }
  });

  it('la pluie arrose les terres labourées, et la fréquence des temps suit les probabilités', () => {
    const e = partie();
    ok(e, { type: 'labourer', i: 0 });
    const compte: Record<string, Record<Meteo, number>> = {};
    for (let j = 0; j < 40 * 48; j++) {
      jouer(e, { type: 'dormir' });
      const s = saisonDu(e.jour);
      const c = (compte[s] ??= { soleil: 0, pluie: 0, orage: 0, neige: 0 });
      c[e.meteo]++;
      if (e.meteo !== 'soleil') expect(e.parcelles[0]!.arrosee).toBe(true);
    }
    for (const s of SAISONS) {
      const c = compte[s]!;
      const total = Object.values(c).reduce((a, b) => a + b, 0);
      for (const m of ['soleil', 'pluie', 'orage', 'neige'] as const) {
        expect(Math.abs(c[m] / total - PROBA_METEO[s][m])).toBeLessThan(0.06);
      }
    }
  });

  it('s’évanouir après 2 h du matin réveille avec moins d’énergie', () => {
    const e = partie((x) => (x.heure = 26 * 60));
    jouer(e, { type: 'dormir' });
    expect(e.energie).toBe(60);
    expect(e.heure).toBe(6 * 60);
  });
});
