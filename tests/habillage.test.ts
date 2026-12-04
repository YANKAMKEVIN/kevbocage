import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { enPaysage } from '../src/ui/app';
import { SAISONS_SACHET } from '../src/ui/habillage/sachet';
import { legendeReprise, MENU_TITRE, VERBE } from '../src/ui/habillage/vocabulaire';

const lire = (f: string): string => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8');

describe('identité du Clos-Fleuri : vocabulaire', () => {
  it('on bêche, on ne « joue » pas', () => {
    expect(VERBE).toBe('Bêcher');
    expect(Object.values(MENU_TITRE)).not.toContain('Jouer');
    expect(Object.values(MENU_TITRE)).not.toContain('Continuer');
  });

  it('entrées de l’écran titre, dans l’ordre', () => {
    expect(MENU_TITRE).toEqual({ nouvelle: 'Bêcher', reprendre: 'Bêcher', recommencer: 'Nouvelle partie', options: 'Options' });
    expect(legendeReprise('Printemps · jour 3 · an 1')).toBe('reprendre : Printemps · jour 3 · an 1');
  });

  it('le sachet imprime les quatre saisons du jeu', () => {
    expect(SAISONS_SACHET).toEqual(['Printemps', 'Été', 'Automne', 'Hiver']);
  });
});

describe('identité du Clos-Fleuri : lettrage, matière, mouvement', () => {
  it('Gloock pour les titres, la cursive d’Odile pour les lettres, Fredoka retirée', () => {
    const base = lire('styles/base.css');
    expect(base).toMatch(/--titre: 'Gloock'/);
    expect(base).toMatch(/--cursive: 'Dancing Script'/);
    expect(lire('main.ts')).not.toMatch(/fredoka/i);
    expect(lire('styles/habillage/lettres.css')).toMatch(/\.objectif \{[^}]*var\(--cursive\)/);
    expect(lire('styles/habillage/lettres.css')).toMatch(/\.dialogue-bulle \{[^}]*var\(--cursive\)/);
  });

  it('polices embarquées : woff2 latin et latin-ext seulement, licence OFL à côté', () => {
    const fichiers = readdirSync(new URL('../src/polices/', import.meta.url));
    const polices = fichiers.filter((f) => !f.endsWith('.css') && !f.endsWith('.txt'));
    expect(polices.length).toBe(4);
    for (const f of polices) expect(f).toMatch(/-(latin|latin-ext)-\d00-normal\.woff2$/);
    for (const licence of ['OFL-Gloock.txt', 'OFL-Dancing-Script.txt']) expect(lire(`polices/${licence}`)).toContain('SIL Open Font License');
    expect(lire('polices/polices.css')).not.toMatch(/googleapis|https?:/);
  });

  it('plus de bouton en pilule ni de pastille ronde : étiquettes de pot', () => {
    const etiquettes = lire('styles/habillage/etiquettes.css');
    expect(etiquettes).toMatch(/\.btn \{[^}]*border-radius: 30px 30px 7px 7px/);
    expect(etiquettes).not.toMatch(/999px/);
    expect(lire('styles/ui.css')).not.toMatch(/border-radius: 999px/);
  });

  it('la pousse se balance en transform seulement, et s’arrête sous prefers-reduced-motion', () => {
    const css = lire('styles/habillage/pousse.css');
    const cles = css.match(/@keyframes pousse-balance \{([\s\S]*?)\n\}/)?.[1] ?? '';
    expect(cles).toContain('transform');
    expect(cles).not.toMatch(/(left|top|width|height|filter|opacity):/);
    expect(css).toMatch(/@media \(prefers-reduced-motion: reduce\) \{\s*\.pousse \{ animation: none;/);
  });
});

describe('identité du Clos-Fleuri : téléphone couché', () => {
  it('le titre passe en paysage avec la partie ; la fête finale reste en colonne', () => {
    expect(enPaysage('titre', 844, 390)).toBe(true);
    expect(enPaysage('jeu', 844, 390)).toBe(true);
    expect(enPaysage('fin', 844, 390)).toBe(false);
    expect(enPaysage('titre', 390, 844)).toBe(false);
  });
});
