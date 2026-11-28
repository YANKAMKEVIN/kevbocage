import { describe, expect, it } from 'vitest';
import { ANIMAUX } from '../src/core/content/commerce';
import { OBJECTIFS } from '../src/core/content/objectifs';
import { objet, OBJETS, prixVente } from '../src/core/content/objets';
import { jouer } from '../src/core/sim/actions';
import { compter } from '../src/core/sim/inventaire';
import { MAX_COMMANDES } from '../src/core/sim/regles';
import { valeurCaisse } from '../src/core/sim/temps';
import { nuits, ok, partie, refuse } from './aides';

describe('animaux', () => {
  it('l’affection baisse de 10 par nuit sans foin, jamais sous zéro', () => {
    const e = partie((x) => (x.pieces = 600));
    ok(e, { type: 'acheterAnimal', animal: 'poule' });
    const a = e.animaux[0]!;
    expect(a.affection).toBe(20);
    nuits(e, 3);
    expect(e.animaux[0]!.affection).toBe(0);
    expect(e.animaux[0]!.produitPret).toBe(false);
  });

  it('une vache choyée donne du lait d’or ; soins généraux en un geste', () => {
    const e = partie((x) => {
      x.pieces = 3000;
      x.sac = { foin: 20 };
      x.chantiers['meule']!.fini = true;
    });
    ok(e, { type: 'acheterAnimal', animal: 'vache' });
    e.animaux[0]!.affection = 75;
    ok(e, { type: 'soins' });
    expect(e.animaux[0]!.affection).toBe(81);
    nuits(e, 1);
    ok(e, { type: 'soins' });
    expect(compter(e.sac, 'lait')).toBe(1);
    expect(e.sac['lait#2']).toBe(1);
    expect(refuse(e, { type: 'soins' })).toMatch(/choyé/);
  });

  it('nourrir sans énergie restitue le foin', () => {
    const e = partie((x) => {
      x.pieces = 600;
      x.sac = { foin: 1 };
    });
    ok(e, { type: 'acheterAnimal', animal: 'poule' });
    e.energie = 0;
    refuse(e, { type: 'nourrir', animal: e.animaux[0]!.id });
    expect(e.sac['foin']).toBe(1);
  });

  it('noms distincts et identifiants uniques jusqu’à la capacité maximale', () => {
    const e = partie((x) => (x.pieces = 100_000));
    for (let k = 0; k < ANIMAUX.poule.max; k++) ok(e, { type: 'acheterAnimal', animal: 'poule' });
    expect(refuse(e, { type: 'acheterAnimal', animal: 'poule' })).toMatch(/pleine/);
    expect(new Set(e.animaux.map((a) => a.nom)).size).toBe(ANIMAUX.poule.max);
    expect(new Set(e.animaux.map((a) => a.id)).size).toBe(ANIMAUX.poule.max);
  });
});

describe('commandes du village', () => {
  it('jamais plus de trois, identifiants croissants, récompense arrondie à la dizaine, trois jours pour livrer', () => {
    const e = partie();
    const vus = new Set<number>();
    for (let n = 0; n < 120; n++) {
      const avant = new Set(e.commandes.map((c) => c.id));
      nuits(e, 1);
      expect(e.commandes.length).toBeLessThanOrEqual(MAX_COMMANDES);
      expect(e.commandes.length).toBeGreaterThan(0);
      for (const c of e.commandes) {
        if (!avant.has(c.id)) {
          expect(vus.has(c.id)).toBe(false);
          vus.add(c.id);
          expect(c.expire).toBe(e.jour + 3);
        }
        expect(c.recompense % 10).toBe(0);
        expect(c.recompense).toBeGreaterThan(objet(c.objet).prix * c.quantite);
      }
    }
  });

  it('livrer une commande déjà livrée ou inconnue est refusé sans rien retirer', () => {
    const e = partie();
    nuits(e, 1);
    const c = e.commandes[0]!;
    e.sac[c.objet] = c.quantite * 2;
    ok(e, { type: 'livrerCommande', id: c.id });
    const pieces = e.pieces;
    refuse(e, { type: 'livrerCommande', id: c.id });
    expect(e.pieces).toBe(pieces);
    expect(compter(e.sac, c.objet)).toBe(c.quantite);
  });
});

describe('machines', () => {
  it('le tonneau met trois nuits, la presse une seule ; une machine occupée refuse', () => {
    const e = partie((x) => {
      x.sac = { bois: 40, pierre: 20, raisin: 2, lait: 1 };
      x.recettes.push('tonneau', 'presse');
    });
    ok(e, { type: 'fabriquer', id: 'tonneau' });
    ok(e, { type: 'fabriquer', id: 'presse' });
    expect(refuse(e, { type: 'charger', machine: 0, entree: 'lait' })).toMatch(/convient/);
    ok(e, { type: 'charger', machine: 0, entree: 'raisin' });
    expect(refuse(e, { type: 'charger', machine: 0, entree: 'raisin' })).toMatch(/occupée/);
    ok(e, { type: 'charger', machine: 1, entree: 'lait' });
    nuits(e, 1);
    expect(e.machines[1]!.sortie).toBe('fromage');
    expect(e.machines[0]!.sortie).toBeNull();
    nuits(e, 2);
    expect(e.machines[0]!.sortie).toBe('jus');
    ok(e, { type: 'recuperer', machine: 0 });
    ok(e, { type: 'recuperer', machine: 1 });
    expect(compter(e.sac, 'jus') + compter(e.sac, 'fromage')).toBe(2);
    expect(refuse(e, { type: 'recuperer', machine: 0 })).toBeTruthy();
  });
});

describe('économie', () => {
  it('tous les prix de vente sont des entiers positifs, croissants avec la qualité', () => {
    for (const o of OBJETS.filter((x) => x.prix > 0)) {
      const p = [0, 1, 2].map((q) => prixVente(o.id, q));
      for (const x of p) expect(Number.isInteger(x)).toBe(true);
      expect(p[0]! <= p[1]! && p[1]! <= p[2]!).toBe(true);
    }
  });

  it('la caisse paie exactement sa valeur, et les gains sont comptés', () => {
    const e = partie((x) => (x.sac = { melon: 3, 'melon#1': 2, 'melon#2': 1, confiture: 4 }));
    for (const k of Object.keys(e.sac)) ok(e, { type: 'deposer', cle: k, n: e.sac[k]! });
    const valeur = valeurCaisse(e.caisse);
    const avant = { pieces: e.pieces, gagnees: e.stats.piecesGagnees };
    jouer(e, { type: 'dormir' });
    expect(e.pieces - avant.pieces).toBe(valeur);
    expect(e.stats.piecesGagnees - avant.gagnees).toBeGreaterThanOrEqual(valeur);
    expect(e.caisse).toEqual({});
  });

  it('un chantier ne prend jamais plus de pièces que demandé ni ne rend la bourse négative', () => {
    const e = partie((x) => {
      for (const id of ['fondations', 'meule', 'ailes']) x.chantiers[id]!.fini = true;
      x.pieces = 1234;
    });
    ok(e, { type: 'livrerChantier', chantier: 'festin' });
    expect(e.pieces).toBe(0);
    e.pieces = 5000;
    ok(e, { type: 'livrerChantier', chantier: 'festin' });
    expect(e.pieces).toBe(5000 - (3000 - 1234));
    expect(refuse(e, { type: 'livrerChantier', chantier: 'festin' })).toMatch(/rien/);
  });
});

describe('quêtes guidées', () => {
  it('les objectifs se valident dans l’ordre et chacun ne paie qu’une fois', () => {
    const e = partie();
    const vus: number[] = [];
    const capter = (r: ReturnType<typeof jouer>): void => {
      for (const ev of r.evenements) if (ev.type === 'objectif') vus.push(ev.index);
    };
    for (const i of [0, 1, 2, 3]) capter(jouer(e, { type: 'labourer', i }));
    expect(vus).toEqual([0]);
    e.sac['graine_radis'] = 20;
    for (const i of [0, 1, 2, 3, 6, 7]) {
      capter(jouer(e, { type: 'labourer', i }));
      capter(jouer(e, { type: 'semer', i, graine: 'graine_radis' }));
    }
    capter(jouer(e, { type: 'arroser', i: 0 }));
    capter(jouer(e, { type: 'arroser', i: 1 }));
    expect(vus).toEqual([0, 1, 2]);
    expect(e.objectif).toBe(3);
    expect(OBJECTIFS[e.objectif]!.id).toBe('dormir');
  });
});
