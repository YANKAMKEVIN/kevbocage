import { isDeepStrictEqual } from 'node:util';
import { describe, expect, it } from 'vitest';
import { Bot } from '../src/core/bot/bot';
import { OBJETS } from '../src/core/content/objets';
import { VILLAGEOIS } from '../src/core/content/villageois';
import { jouer, type Action } from '../src/core/sim/actions';
import { anneeDu } from '../src/core/sim/calendrier';
import { nouvellePartie } from '../src/core/sim/etat';
import { violations } from '../src/core/sim/invariants';
import { JOURS_PAR_SAISON, type EtatJeu } from '../src/core/types';

const JOURS_PAR_AN = JOURS_PAR_SAISON * 4;

/** Le bot joue deux années complètes ; l'état est vérifié après chacune de ses actions. */
describe('deux années jouées par le bot, invariants vérifiés à chaque action', () => {
  for (const graine of [1, 2, 3, 42, 777]) {
    it(`graine ${graine}`, { timeout: 60_000 }, () => {
      let avant: EtatJeu = nouvellePartie(graine);
      const problemes: string[] = [];
      let piecesMin = Infinity;
      const bot = new Bot(nouvellePartie(graine), (e, a, r) => {
        piecesMin = Math.min(piecesMin, e.pieces);
        for (const v of violations(e)) problemes.push(`jour ${e.jour}, ${a.type} : ${v}`);
        // Une action refusée ne doit rien changer (pas de pièce ni d'objet perdu ou créé).
        if (!r.ok && !isDeepStrictEqual(e, avant)) problemes.push(`jour ${e.jour} : échec non atomique de ${JSON.stringify(a)}`);
        avant = structuredClone(e);
      });
      while (bot.etat.jour < 2 * JOURS_PAR_AN) bot.journee();
      expect(problemes.slice(0, 5)).toEqual([]);
      expect(piecesMin).toBeGreaterThanOrEqual(0);
      expect(anneeDu(bot.etat.jour)).toBe(3);
      expect(bot.etat.festinVu).toBe(true);
      // La ferme continue de tourner après la fête : la seconde année reste rentable.
      expect(bot.etat.stats.piecesGagnees).toBeGreaterThan(20_000);
      expect(bot.journal.echecs / bot.journal.actions).toBeLessThan(0.02);
    });
  }
});

/** Joueur chaotique : actions au hasard, y compris absurdes (indices hors grille, NaN, objets inconnus). */
describe('joueur chaotique : la simulation ne plante jamais et reste cohérente', () => {
  const ids = [...OBJETS.map((o) => o.id), 'inconnu', 'tomate#2', 'tomate#9', 'tomate#0', '', 'graine_inconnue', '#1'];
  const nombres = [0, 1, 2, 5, -1, 1.5, NaN, Infinity, -Infinity, 35, 36, 999];

  function actionAuHasard(r: () => number): Action {
    const choix = <T>(l: readonly T[]): T => l[Math.floor(r() * l.length)] as T;
    const n = choix(nombres);
    const id = choix(ids);
    const i = r() < 0.5 ? Math.floor(r() * 36) : n;
    const actions: Action[] = [
      { type: 'auto', i, graine: id }, { type: 'labourer', i }, { type: 'semer', i, graine: id }, { type: 'arroser', i },
      { type: 'recolter', i }, { type: 'engraisser', i }, { type: 'poserArroseur', i }, { type: 'retirerArroseur', i },
      { type: 'dormir' }, { type: 'acheter', id, n }, { type: 'acheterPlan', recette: id }, { type: 'acheterAnimal', animal: choix(['poule', 'vache'] as const) },
      { type: 'ameliorer', outil: choix(['arrosoir', 'houe'] as const) }, { type: 'extension' }, { type: 'deposer', cle: id, n }, { type: 'reprendre', cle: id },
      { type: 'manger', cle: id }, { type: 'parler', villageois: choix(VILLAGEOIS).id }, { type: 'offrir', villageois: choix([...VILLAGEOIS.map((v) => v.id), 'personne']), cle: id },
      { type: 'livrerCommande', id: n }, { type: 'fabriquer', id }, { type: 'charger', machine: n, entree: id }, { type: 'recuperer', machine: n },
      { type: 'nourrir', animal: n }, { type: 'caresser', animal: n }, { type: 'ramasser', animal: n }, { type: 'soins' },
      { type: 'foret', action: choix(['bois', 'pierre', 'cueillette', 'faucher'] as const) },
      { type: 'livrerChantier', chantier: choix(['fondations', 'meule', 'ailes', 'festin', 'inconnu']) },
      { type: 'voyager', vers: choix(['ferme', 'village', 'boutique', 'foret', 'moulin', 'maison'] as const) },
    ];
    return choix(actions);
  }

  for (const graine of [1, 2, 3, 4, 5, 6]) {
    it(`graine ${graine} : 3000 actions`, { timeout: 60_000 }, () => {
      let s = graine * 7919;
      const r = (): number => (s = (s * 16807) % 2147483647) / 2147483647;
      const e = nouvellePartie(graine);
      e.pieces = 50_000;
      e.sac = { bois: 200, pierre: 200, foin: 50, fraise: 10, lait: 5, raisin: 5, engrais: 5, arroseur: 2, 'tomate#2': 3 };
      e.recettes.push('ruche', 'tonneau', 'presse', 'arroseur');
      for (let k = 0; k < 3000; k++) {
        const a = actionAuHasard(r);
        const avant = structuredClone(e);
        const res = jouer(e, a);
        const v = violations(e);
        if (v.length) throw new Error(`${JSON.stringify(a)} : ${v.join(' ; ')}`);
        if (!res.ok && !isDeepStrictEqual(e, avant)) throw new Error(`échec non atomique : ${JSON.stringify(a)}`);
      }
    });
  }
});
