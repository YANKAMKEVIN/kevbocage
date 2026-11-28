import { describe, expect, it } from 'vitest';
import { Bot } from '../src/core/bot/bot';
import { deserialiser, sauvegardeNeuve, serialiser } from '../src/core/save/sauvegarde';
import { nouvellePartie } from '../src/core/sim/etat';
import { OBJECTIFS } from '../src/core/content/objectifs';
import { PALIERS_SCENES, VILLAGEOIS } from '../src/core/content/villageois';
import { coeurs } from '../src/core/sim/village';
import { AMITIE } from '../src/core/sim/regles';

/** Parcours complet automatisé : le bot doit restaurer le moulin et voir le festin. */
describe('campagne complète par le bot', () => {
  for (const graine of [1, 2, 3, 42, 777, 20261126]) {
    it(`graine ${graine} : moulin restauré en moins de 80 jours`, () => {
      const bot = new Bot(nouvellePartie(graine));
      const jours = bot.jouerJusquAuFestin(80);
      expect(bot.etat.festinVu).toBe(true);
      expect(jours).toBeLessThanOrEqual(80);
      expect(bot.etat.objectif).toBe(OBJECTIFS.length);
      expect(bot.journal.echecs / bot.journal.actions).toBeLessThan(0.05);
    });
  }

  it('la partie survit à une sauvegarde/rechargement chaque soir (déterminisme)', () => {
    const a = new Bot(nouvellePartie(9));
    let etat = nouvellePartie(9);
    for (let j = 0; j < 30; j++) {
      a.journee();
      const b = new Bot(etat);
      b.journee();
      const relu = deserialiser(serialiser({ ...sauvegardeNeuve(1), partie: b.etat }), 1);
      expect(relu?.partie).toEqual(a.etat);
      etat = relu!.partie!;
    }
  });

  /**
   * Toutes les scènes de cœur : le bot (stratégie inchangée) doit atteindre les 10 cœurs avec chaque
   * villageois et voir chaque scène une seule fois, dans l'ordre des paliers, avec sa récompense.
   */
  for (const graine of [1, 2, 42]) {
    it(`graine ${graine} : 10 cœurs avec chaque villageois et toutes les scènes vues`, () => {
      const scenes: Record<string, number[]> = {};
      const bot = new Bot(nouvellePartie(graine), (_e, _a, r) => {
        for (const ev of r.evenements) if (ev.type === 'scene') (scenes[ev.villageois] ??= []).push(ev.palier);
      });
      let jourDixCoeurs = 0;
      while (bot.etat.jour < 2 * 48 && jourDixCoeurs === 0) {
        bot.journee();
        if (Object.values(bot.etat.relations).every((r) => coeurs(r.amitie) === 10)) jourDixCoeurs = bot.etat.jour;
      }
      expect(jourDixCoeurs).toBeGreaterThan(0);
      for (const v of VILLAGEOIS) {
        const r = bot.etat.relations[v.id]!;
        expect(r.amitie).toBe(AMITIE.max);
        expect(r.scenesVues).toEqual([...PALIERS_SCENES]);
        expect(scenes[v.id]).toEqual([...PALIERS_SCENES]);
      }
      // Les plans offerts par Théo et Ninon (scènes à 4 cœurs) sont bien appris.
      expect(bot.etat.recettes).toEqual(expect.arrayContaining(['tonneau', 'ruche']));
    });
  }
});
