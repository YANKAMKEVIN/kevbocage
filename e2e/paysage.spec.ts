import { expect, test, type Page } from '@playwright/test';
import { aller, nouvellePartie } from './aides';

/** Téléphone couché : le lieu à gauche, le bandeau, les outils et les lieux dans la colonne de droite (et le titre aussi en paysage). */
test.use({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true });

const boite = async (page: Page, sel: string) => (await page.locator(`.ecran:not(.sortie) ${sel}`).first().boundingBox())!;

test('paysage : grille à gauche, outils et lieux à droite, tout à l’écran et assez grand au doigt', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle(/Clos-Fleuri/);
  // L'écran titre passe aussi en paysage : planche à gauche, sachet au centre, étiquettes à droite, assez grandes au doigt.
  await expect(page.locator('.cadre')).toHaveClass(/paysage/);
  await expect(page.locator('.ecran.entree')).toHaveCount(0);
  await page.waitForTimeout(900);
  const planche = await boite(page, '.titre-planche');
  const sachet = await boite(page, '.sachet');
  const etiquettes = page.locator('.ecran:not(.sortie) .titre-boutons .btn');
  const premiere = (await etiquettes.first().boundingBox())!;
  expect(planche.x + planche.width).toBeLessThanOrEqual(sachet.x);
  expect(sachet.x + sachet.width).toBeLessThanOrEqual(premiere.x);
  for (const b of await etiquettes.all()) {
    const r = (await b.boundingBox())!;
    expect(Math.min(r.width, r.height)).toBeGreaterThanOrEqual(44);
    expect(r.y + r.height).toBeLessThanOrEqual(390);
    expect(r.x + r.width).toBeLessThanOrEqual(845);
  }
  for (const sel of ['.sachet', '.titre-pied']) {
    const r = await boite(page, sel);
    expect(r.y, sel).toBeGreaterThanOrEqual(0);
    expect(r.y + r.height, sel).toBeLessThanOrEqual(391);
  }
  await nouvellePartie(page);
  await expect(page.locator('.cadre')).toHaveClass(/paysage/);
  // fin du fondu d'entrée de l'écran (léger zoom) avant de mesurer
  await expect(page.locator('.ecran.entree')).toHaveCount(0);
  await page.waitForTimeout(400);

  const scene = (await page.locator('#scene').boundingBox())!;
  // La scène prend l'essentiel de la largeur (en colonne, elle n'en prendrait que 26 %).
  expect(scene.width).toBeGreaterThan(844 * 0.75);
  const grille = await boite(page, '[data-test=grille]');
  const outils = await boite(page, '.barre-outils');
  const nav = await boite(page, '.nav');
  const hud = await boite(page, '.hud');
  expect(grille.x + grille.width).toBeLessThanOrEqual(outils.x);
  expect(grille.x + grille.width).toBeLessThanOrEqual(nav.x);
  expect(grille.x + grille.width).toBeLessThanOrEqual(hud.x);
  expect(grille.y + grille.height).toBeLessThanOrEqual(390);
  expect(outils.y + outils.height).toBeLessThanOrEqual(nav.y);
  expect(nav.x + nav.width).toBeLessThanOrEqual(scene.x + scene.width + 1);

  // Cases, outils et lieux : au moins 44 px au doigt, entièrement à l'écran.
  const cibles = await page.locator('.ecran:not(.sortie)').locator('.case, .outil, .nav-bouton, .hud-bouton').evaluateAll((els) =>
    els.filter((e) => !e.classList.contains('cache')).map((e) => { const r = e.getBoundingClientRect(); return { c: e.className, l: Math.min(r.width, r.height), b: r.bottom, d: r.right }; }));
  for (const c of cibles) {
    expect(c.l, c.c).toBeGreaterThanOrEqual(44);
    expect(c.b).toBeLessThanOrEqual(391);
    expect(c.d).toBeLessThanOrEqual(845);
  }

  // Les autres lieux s'ouvrent dans la même mise en page.
  for (const lieu of ['etable', 'village', 'moulin']) {
    await aller(page, lieu);
    await expect(page.locator('.cadre')).toHaveClass(/paysage/);
  }
});
