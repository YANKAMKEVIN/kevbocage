import { describe, expect, it } from 'vitest';
import { Bot } from '../src/core/bot/bot';
import { deserialiser, sauvegardeNeuve, serialiser } from '../src/core/save/sauvegarde';
import { nouvellePartie } from '../src/core/sim/etat';
import { OBJECTIFS } from '../src/core/content/objectifs';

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
});
