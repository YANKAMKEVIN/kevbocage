import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { type Deficiency, type Rgb, contrast, deltaE, hex, simulate } from './support/vision';

const lire = (f: string): string => readFileSync(new URL(`../src/styles/${f}`, import.meta.url), 'utf8');
const base = lire('base.css');
const HABILLAGE = ['etiquettes.css', 'almanach.css', 'lettres.css', 'hud.css', 'outils.css', 'sachet.css', 'pousse.css', 'titre.css'].map((f) => `habillage/${f}`);
const feuilles = ['ui.css', 'jeu.css', 'lieux.css', 'ecrans.css', ...HABILLAGE].map(lire).join('\n');

const jeton = (nom: string): Rgb => {
  const m = base.match(new RegExp(`--${nom}:\\s*(#[0-9a-fA-F]{6})`));
  if (!m) throw new Error(`jeton introuvable : ${nom}`);
  return hex(m[1]!);
};
/** Couleur translucide posée sur un fond opaque. */
const poser = (dessus: Rgb, alpha: number, fond: Rgb): Rgb => dessus.map((v, i) => Math.round(v * alpha + (fond[i] ?? 0) * (1 - alpha))) as Rgb;

const CREME_DES_BOUTONS = hex('#fffaf0');
const PAPIERS = ['papier', 'creme', 'papier-fonce'] as const;
const DALTONISMES: Deficiency[] = ['protanopie', 'deutéranopie', 'tritanopie'];

describe('palette : lisibilité (4,5:1 au moins)', () => {
  it('textes bruns, verts et rouge terre sur tous les papiers', () => {
    for (const fond of PAPIERS) {
      for (const encre of ['brun', 'brun-clair', 'prairie-fonce', 'terracotta-fonce'] as const) {
        expect(contrast(jeton(encre), jeton(fond)), `${encre} sur ${fond}`).toBeGreaterThanOrEqual(4.5);
      }
    }
  });

  it('la couleur d’action (l’étiquette verte plantée) porte un texte crème lisible sur tout son dégradé', () => {
    for (const fond of ['action-clair', 'action'] as const) {
      expect(contrast(CREME_DES_BOUTONS, jeton(fond)), `crème sur ${fond}`).toBeGreaterThanOrEqual(4.5);
    }
    // une seule couleur d'action : le bouton primaire n'utilise que ces deux jetons
    expect(feuilles).toMatch(/\.btn\.primaire \{\s*background: linear-gradient\(180deg, var\(--action-clair\), var\(--action\)\);/);
  });

  it('l’encre des lettres d’Odile se lit sur le papier à lettres et sur tous les papiers', () => {
    for (const fond of [...PAPIERS.map(jeton), hex('#fffaf0')]) expect(contrast(jeton('encre'), fond)).toBeGreaterThanOrEqual(7);
  });

  it('un bouton inactif reste lisible (papier terne, pas de voile transparent)', () => {
    const m = feuilles.match(/\.btn:disabled, \.btn\.primaire:disabled \{ background: (#[0-9a-f]{6}); color: var\(--brun-clair\)/);
    expect(m, 'règle du bouton inactif').not.toBeNull();
    expect(contrast(jeton('brun-clair'), hex(m![1]!))).toBeGreaterThanOrEqual(4.5);
  });

  it('un texte clair posé sur une illustration a une plaque assez sombre, même sur du blanc', () => {
    const m = base.match(/--plaque:\s*rgba\((\d+), (\d+), (\d+), ([\d.]+)\)/);
    expect(m, 'jeton --plaque').not.toBeNull();
    const plaque = poser([Number(m![1]), Number(m![2]), Number(m![3])], Number(m![4]), [255, 255, 255]);
    expect(contrast(CREME_DES_BOUTONS, plaque)).toBeGreaterThanOrEqual(4.5);
  });

  it('fond crème plutôt que blanc pur, texte brun plutôt que noir', () => {
    expect(base).not.toMatch(/--(papier|creme):\s*#fff(fff)?\b/i);
    expect(base).not.toMatch(/--brun:\s*#000(000)?\b/i);
  });
});

describe('palette : daltonisme (ΔE ≥ 10 entre deux couleurs qui portent une règle)', () => {
  const paires: [string, string, string][] = [
    ['ingrédient réuni / manquant', 'prairie-fonce', 'terracotta-fonce'],
    ['énergie / fatigue', 'miel', 'terracotta'],
    ['interrupteur allumé / éteint', 'prairie', 'eteint'],
    ['qualité argent / or', 'argent', 'or'],
    ['onglet courant / autre', 'miel', 'papier-fonce'],
  ];
  for (const [nom, a, b] of paires) {
    it(nom, () => {
      for (const d of DALTONISMES) {
        expect(deltaE(simulate(jeton(a), d), simulate(jeton(b), d)), `${nom} en ${d}`).toBeGreaterThanOrEqual(10);
      }
    });
  }

  it('jamais la couleur seule : une coche, un bord ou un symbole double chaque état coloré', () => {
    expect(feuilles).toContain(".ingredient.ok::after { content: '✓'");
    expect(feuilles).toContain(".besoin.ok::after { content: '✓'");
    expect(feuilles).toContain(".btn.fait::before { content: '✓'");
    expect(feuilles).toContain(".toast.alerte::before { content: '⚠ '");
    expect(feuilles).toMatch(/\.onglet\.actif \{[^}]*text-decoration: underline/);
    expect(feuilles).toMatch(/\.jour-cal\.aujourdhui \{[^}]*box-shadow: inset/);
    expect(feuilles).toMatch(/\.jour-cal\.passe \{[^}]*border-style: dashed/);
    // l'état d'une parcelle se lit sans la couleur : goutte de soif, éclat de l'engrais, halo de la culture mûre
    expect(feuilles).toContain('.case.soif .case-goutte::after');
    expect(feuilles).toContain(".case.engrais .case-eclat::after { content: '✦'");
  });
});
