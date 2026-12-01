import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { OBJECTIFS } from '../src/core/content/objectifs';
import {
  bilanDuMatin, BRAVOS, elogeObjectif, lignesDeFete, PAS_FILE_MS, phrasePerformance, prochaineRecompense, TITRE_NUIT_DEHORS, TITRES_MATIN, titreDuMatin, type Nuit,
} from '../src/core/guide/praise';
import { jouer } from '../src/core/sim/actions';
import { MESSAGE_EVANOUI } from '../src/core/sim/temps';
import { HEURE_LIMITE } from '../src/core/types';
import { IMAGES_DEFILEMENT, valeurDefilee } from '../src/ui/compteur';
import { nuits, ok, partie } from './aides';

const calme: Nuit = { gain: 0, evanoui: false, messages: [] };

describe('praise : titres de victoire', () => {
  it('6 à 8 titres, tous différents', () => {
    expect(TITRES_MATIN.length).toBeGreaterThanOrEqual(6);
    expect(TITRES_MATIN.length).toBeLessThanOrEqual(8);
    expect(new Set(TITRES_MATIN).size).toBe(TITRES_MATIN.length);
    expect(BRAVOS.length).toBeGreaterThanOrEqual(6);
    expect(new Set(BRAVOS).size).toBe(BRAVOS.length);
  });

  it('le titre change d’un matin à l’autre et tous les titres sortent', () => {
    const e = partie();
    const vus = new Set<string>();
    let precedent = '';
    for (let jour = 1; jour <= 16; jour++) {
      e.jour = jour;
      const t = titreDuMatin(e, calme);
      expect(t, `jour ${jour}`).not.toBe(precedent);
      precedent = t;
      vus.add(t);
    }
    expect(vus.size).toBe(TITRES_MATIN.length);
  });
});

describe('praise : la phrase nomme la performance', () => {
  it('ventes de la nuit', () => {
    expect(phrasePerformance(partie(), { ...calme, gain: 1240 })).toBe('Ta caisse a rapporté 1 240 pièces cette nuit.');
  });

  it('semis qui grandissent, puis cultures prêtes', () => {
    const e = partie();
    for (const i of [0, 1]) {
      ok(e, { type: 'labourer', i });
      ok(e, { type: 'semer', i, graine: 'graine_radis' });
    }
    nuits(e, 1);
    expect(phrasePerformance(e, calme)).toBe('2 semis ont grandi pendant la nuit.');
    nuits(e, 6);
    expect(phrasePerformance(e, calme)).toBe('2 cultures sont prêtes à récolter ce matin.');
    expect(phrasePerformance(e, { ...calme, gain: 50 })).toBe('50 pièces gagnées cette nuit, et 2 cultures prêtes à récolter.');
  });

  it('singulier soigné et champ libre', () => {
    const e = partie();
    expect(phrasePerformance(e, calme)).toBe('Le champ est libre : laboure, sème, arrose.');
    ok(e, { type: 'labourer', i: 0 });
    ok(e, { type: 'semer', i: 0, graine: 'graine_radis' });
    nuits(e, 1);
    expect(phrasePerformance(e, calme)).toBe('1 semis a grandi pendant la nuit.');
  });
});

describe('praise : fiche du matin', () => {
  it('la prochaine récompense arrive en dernier, après la performance', () => {
    const e = partie();
    const f = bilanDuMatin(e, { gain: 80, evanoui: false, messages: ['C’est l’anniversaire de Rosalie aujourd’hui !'] });
    expect(f.reussi).toBe(true);
    expect(f.lignes.map((l) => l.genre)).toEqual(['date', 'performance', 'meteo', 'ventes', 'message', 'recompense']);
    expect(f.lignes.at(-1)!.texte).toBe('Objectif : Laboure 4 parcelles avec la houe. À gagner : 4 × Graines de radis.');
    expect(f.lignes.find((l) => l.genre === 'ventes')!.texte).toBe('Ventes de la nuit : +80 pièces');
    expect(f.bouton).toBe('Au travail !');
  });

  it('échec court, qui dit pourquoi, et se relance en un toucher', () => {
    const e = partie();
    e.heure = HEURE_LIMITE;
    const r = jouer(e, { type: 'dormir' });
    const messages = r.evenements.flatMap((x) => (x.type === 'message' && x.texte !== MESSAGE_EVANOUI ? [x.texte] : []));
    const f = bilanDuMatin(e, { gain: 0, evanoui: true, messages });
    expect(f.reussi).toBe(false);
    expect(f.titre).toBe(TITRE_NUIT_DEHORS);
    expect(TITRES_MATIN as readonly string[]).not.toContain(f.titre);
    const raison = f.lignes.find((l) => l.genre === 'raison')!;
    expect(raison.texte).toContain('plus de 2 h');
    expect(raison.texte).toContain('60 d’énergie');
    expect(f.lignes.some((l) => l.genre === 'performance')).toBe(false);
    expect(f.lignes.at(-1)!.genre).toBe('recompense');
    expect(f.lignes.at(-1)!.texte).toContain('avant 2 h');
    expect(f.lignes.length).toBeLessThanOrEqual(5);
    expect(f.bouton).toBe('On repart !');
  });

  it('chaque météo a sa phrase', () => {
    const e = partie();
    const textes = new Set<string>();
    for (const m of ['soleil', 'pluie', 'orage', 'neige'] as const) {
      e.meteo = m;
      textes.add(bilanDuMatin(e, calme).lignes.find((l) => l.genre === 'meteo')!.texte);
    }
    expect(textes.size).toBe(4);
  });
});

describe('praise : prochaine récompense', () => {
  it('suit l’objectif en cours, puis le chantier, puis le niveau', () => {
    const e = partie();
    e.objectif = 1;
    expect(prochaineRecompense(e)).toBe('Objectif : Sème 6 graines. À gagner : 100 pièces.');
    e.objectif = OBJECTIFS.length;
    expect(prochaineRecompense(e)).toContain('Prochain chantier du moulin : Les fondations.');
    for (const c of Object.values(e.chantiers)) c.fini = true;
    expect(prochaineRecompense(e)).toBe('Encore 100 XP avant le niveau de fermier 2.');
    e.xp = 99_999;
    expect(prochaineRecompense(e)).toContain('une nouvelle saison');
  });

  it('chaque objectif a une récompense qui se dit', () => {
    const e = partie();
    for (let i = 0; i < OBJECTIFS.length; i++) {
      e.objectif = i;
      expect(prochaineRecompense(e), OBJECTIFS[i]!.id).toMatch(/À gagner : \d/);
    }
  });
});

describe('praise : objectif atteint et fête finale', () => {
  it('le bravo varie, nomme ce qui est fait et annonce la suite en dernier', () => {
    const t = elogeObjectif(0);
    expect(t).toBe('Bravo ! Objectif accompli : Laboure 4 parcelles avec la houe. Ensuite : Sème 6 graines. (100 pièces)');
    expect(new Set(OBJECTIFS.slice(0, 6).map((_, i) => elogeObjectif(i).split(' Objectif')[0])).size).toBe(6);
    expect(elogeObjectif(OBJECTIFS.length - 1)).toContain('Tous les objectifs sont atteints !');
  });

  it('la fête nomme la performance et finit par la suite du jeu', () => {
    const e = partie();
    e.stats.recoltes = 1;
    e.stats.piecesGagnees = 12_500;
    const l = lignesDeFete(e);
    expect(l[0]!.texte).toContain('1 récolte, 12 500 pièces gagnées, 0 cadeau offert.');
    expect(l.at(-1)!.genre).toBe('recompense');
  });
});

describe('mouvement : arrivée en file et compteur qui défile', () => {
  const css = ['ui.css', 'jeu.css'].map((f) => readFileSync(new URL(`../src/styles/${f}`, import.meta.url), 'utf8')).join('\n');

  it('un élément toutes les 300 ms, sans délai en mouvement réduit', () => {
    expect(PAS_FILE_MS).toBe(300);
    expect(css).toContain('animation-delay: calc(var(--i, 0) * 0.3s)');
    expect(css).toMatch(/@media \(prefers-reduced-motion: reduce\) \{ \.file \{ animation-delay: 0s; \} \}/);
  });

  it('le guidage assombrit avec filter, jamais avec opacity', () => {
    const regles = css.split('\n').filter((l) => l.includes('.guidage'));
    expect(regles.length).toBeGreaterThan(0);
    expect(regles.some((l) => l.includes('filter: brightness'))).toBe(true);
    expect(regles.some((l) => /opacity/.test(l))).toBe(false);
    expect(css).toMatch(/\.main-fantome \{[^}]*pointer-events: none/);
  });

  it('le compteur part de l’ancienne valeur, arrive pile sur la nouvelle et ne recule jamais', () => {
    expect(valeurDefilee(500, 620, 0)).toBe(500);
    expect(valeurDefilee(500, 620, IMAGES_DEFILEMENT)).toBe(620);
    expect(valeurDefilee(500, 620, IMAGES_DEFILEMENT + 5)).toBe(620);
    let precedent = 500;
    for (let k = 1; k <= IMAGES_DEFILEMENT; k++) {
      const v = valeurDefilee(500, 620, k);
      expect(v).toBeGreaterThanOrEqual(precedent);
      precedent = v;
    }
    expect(valeurDefilee(620, 500, IMAGES_DEFILEMENT / 2)).toBeLessThan(620);
  });
});
