import { describe, expect, it } from 'vitest';
import { Bot } from '../src/core/bot/bot';
import {
  charger, CLE_PRINCIPALE, CLE_QUARANTAINE, CLE_SECOURS, deserialiser, ecrire, sauvegardeNeuve, serialiser, stockageMemoire,
  type Stockage,
} from '../src/core/save/sauvegarde';
import { validerPartie, type Brut } from '../src/core/save/validation';
import { nouvellePartie } from '../src/core/sim/etat';
import { violations } from '../src/core/sim/invariants';
import type { EtatJeu } from '../src/core/types';

function partieAvancee(graine = 11, jours = 40): EtatJeu {
  const bot = new Bot(nouvellePartie(graine));
  for (let k = 0; k < jours; k++) bot.journee();
  return bot.etat;
}

/** Après validation, la partie respecte tous les invariants et le bot peut continuer sans erreur. */
function verifierJouable(e: EtatJeu): void {
  expect(violations(e)).toEqual([]);
  const problemes: string[] = [];
  const bot = new Bot(e, (x, a) => {
    for (const v of violations(x)) problemes.push(`${a.type} : ${v}`);
  });
  for (let k = 0; k < 3; k++) bot.journee();
  expect(problemes.slice(0, 3)).toEqual([]);
}

describe('sauvegarde : données corrompues', () => {
  it('une partie réelle relue passe la validation sans perte', () => {
    const e = partieAvancee();
    expect(validerPartie(JSON.parse(JSON.stringify(e)) as Brut)).toEqual(e);
  });

  it('200 mutations aléatoires d’une vraie partie restent jouables', { timeout: 60_000 }, () => {
    const base = JSON.stringify(partieAvancee());
    const poubelle: unknown[] = [null, -5, 0, 1.5, 1e308, -1e308, 'x', '', [], {}, true, [1, 2], { id: 'tomate' }, 'tomate#9', 2 ** 31];
    let s = 12345;
    const r = (): number => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let essai = 0; essai < 200; essai++) {
      const d = JSON.parse(base) as Brut;
      for (let m = 0; m < 1 + Math.floor(r() * 6); m++) {
        // Descend au hasard dans l'arbre puis remplace une feuille ou un nœud.
        let noeud: Record<string, unknown> = d;
        for (let prof = 0; prof < 4; prof++) {
          const cles = Object.keys(noeud);
          if (cles.length === 0) break;
          const k = cles[Math.floor(r() * cles.length)]!;
          const enfant = noeud[k];
          if (prof < 3 && enfant && typeof enfant === 'object' && r() < 0.7) {
            noeud = enfant as Record<string, unknown>;
            continue;
          }
          noeud[k] = poubelle[Math.floor(r() * poubelle.length)];
          break;
        }
      }
      verifierJouable(validerPartie(d));
    }
  });

  it('incohérences ciblées : clés non canoniques, doublons, machines, parcelles, chantiers, recettes', () => {
    const e = JSON.parse(JSON.stringify(nouvellePartie(3))) as Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
    e['sac'] = { 'tomate#9': 2, tomate: 1, 'tomate#2': 1, '#1': 4, 'radis#1': 2.7 };
    e['animaux'] = [1, 2, 3, 4, 5, 6].map(() => ({ id: 1, type: 'poule', nom: 'A', affection: 50 }));
    e['prochainAnimal'] = 0;
    e['commandes'] = [
      { id: 4, villageois: 'lea', objet: 'radis', quantite: 2, recompense: 100, expire: 3 },
      { id: 4, villageois: 'theo', objet: 'radis', quantite: 1, recompense: 80, expire: 3 },
    ];
    e['prochaineCommande'] = 1;
    e['machines'] = [
      { type: 'bocal', entree: 'lait', sortie: null, jours: 2 },
      { type: 'ruche', entree: 'fraise', sortie: null, jours: 1 },
      { type: 'tonneau', entree: 'raisin', sortie: 'jus', jours: 1 },
    ];
    e['parcelles'][0] = { debloquee: true, labouree: false, obstacle: 'souche', culture: { id: 'radis', age: 1 }, arroseur: true };
    e['parcelles'][5] = { debloquee: true, labouree: true, culture: { id: 'radis', age: 1 } }; // hors des terres achetées
    e['chantiers']['fondations'] = { livre: { bois: 30, pierre: 25, radis: 5, tulipe: 3 }, fini: false };
    e['chantiers']['meule'] = { livre: {}, fini: true };
    e['recettes'] = ['engrais', 'tomate', 'ruche', 'ruche'];
    e['relations']['lea'] = { amitie: 300, scenesVues: [2, 2, 4] };
    const v = validerPartie(e);
    expect(v.sac).toEqual({ tomate: 3, 'tomate#2': 1, 'radis#1': 2 });
    expect(v.animaux.map((a) => a.id)).toEqual([1]);
    expect(v.prochainAnimal).toBe(2);
    expect(v.commandes.map((c) => c.id)).toEqual([4]);
    expect(v.prochaineCommande).toBe(5);
    expect(v.machines.map((m) => m.entree)).toEqual([null, null, null]);
    expect(v.parcelles[0]).toMatchObject({ labouree: true, obstacle: null, arroseur: false, culture: { id: 'radis' } });
    expect(v.parcelles[5]).toMatchObject({ debloquee: false, culture: null });
    expect(v.chantiers['fondations']!.fini).toBe(true);
    expect(v.chantiers['meule']!.livre).toMatchObject({ pierre: 40, oeuf: 5 });
    expect(v.recettes).not.toContain('tomate');
    expect(v.relations['lea']!.scenesVues).toEqual([2, 4]);
    verifierJouable(v);
  });

  it('une sauvegarde tronquée à n’importe quel endroit ne plante jamais', () => {
    const texte = serialiser({ ...sauvegardeNeuve(1), partie: nouvellePartie(2) });
    for (let n = 0; n < texte.length; n += 7) {
      expect(() => deserialiser(texte.slice(0, n), 1)).not.toThrow();
      expect(deserialiser(texte.slice(0, n), 1)).toBeNull();
    }
  });
});

describe('sauvegarde : stockage', () => {
  it('une principale d’une version future est mise en quarantaine, pas écrasée', () => {
    const st = stockageMemoire();
    const future = JSON.stringify({ version: 99, partie: {} });
    st.setItem(CLE_PRINCIPALE, future);
    const r = charger(st);
    expect(r.source).toBe('neuve');
    ecrire(st, r.sauvegarde);
    ecrire(st, r.sauvegarde);
    expect(st.getItem(CLE_QUARANTAINE)).toBe(future);
    expect(charger(st).source).toBe('principale');
  });

  it('stockage plein : l’écriture échoue proprement et la principale précédente reste lisible', () => {
    const st = stockageMemoire();
    ecrire(st, { ...sauvegardeNeuve(1), partie: nouvellePartie(1) }, 1);
    const avant = st.getItem(CLE_PRINCIPALE);
    const plein: Stockage = {
      getItem: (k) => st.getItem(k),
      setItem: (k, v) => {
        if (k === CLE_PRINCIPALE) throw new DOMException('quota', 'QuotaExceededError');
        st.setItem(k, v);
      },
      removeItem: (k) => st.removeItem(k),
    };
    expect(ecrire(plein, { ...sauvegardeNeuve(1), partie: nouvellePartie(2) }, 2)).toBe(false);
    expect(st.getItem(CLE_PRINCIPALE)).toBe(avant);
    expect(charger(st).sauvegarde.partie).toEqual(nouvellePartie(1));
  });

  it('principale et secours toutes deux corrompues : partie neuve, sans exception', () => {
    const st = stockageMemoire();
    st.setItem(CLE_PRINCIPALE, '\u0000\u0001garbage');
    st.setItem(CLE_SECOURS, 'null');
    expect(charger(st).source).toBe('neuve');
  });
});
