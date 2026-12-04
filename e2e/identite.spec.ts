import { expect, test } from '@playwright/test';
import { nouvellePartie } from './aides';
import { VERBE } from '../src/ui/habillage/vocabulaire';

/**
 * Identité du Clos-Fleuri : l'almanach et ses sachets de graines. Le titre est imprimé sur un sachet,
 * l'action principale est une étiquette de pot plantée (« Bêcher ») d'où sort une pousse qui se balance,
 * les consignes et les dialogues sont écrits à la plume de Tante Odile.
 */

test('écran titre : sachet en Gloock, étiquette « Bêcher » accessible, pousse décorative', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle(/Clos-Fleuri/);
  await page.evaluate(() => localStorage.clear());
  await page.goto('/');
  await expect(page.locator('.sachet h1')).toHaveText('Clos-Fleuri');
  await expect(page.locator('.sachet-saisons li')).toHaveText(['Printemps', 'Été', 'Automne', 'Hiver']);
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  expect(await page.evaluate(() => document.fonts.check('400 40px Gloock')), 'Gloock chargée').toBe(true);
  expect(await page.locator('.sachet h1').evaluate((el) => getComputedStyle(el).fontFamily)).toMatch(/^"?Gloock/);

  // Entrées du menu, dans l'ordre : le verbe du jardin, puis les étiquettes discrètes.
  const entrees = page.locator('.ecran-titre button');
  await expect(entrees).toHaveText([VERBE, 'Options']);
  const becher = page.getByRole('button', { name: VERBE, exact: true });
  await expect(becher).toBeVisible();
  await expect(becher).toHaveClass(/primaire/);
  await expect(page.locator('button', { hasText: 'Jouer' })).toHaveCount(0);

  // La pousse est un décor : cachée aux lecteurs d'écran, sans toucher, et elle se balance.
  const pousse = becher.locator('.pousse');
  await expect(pousse).toHaveAttribute('aria-hidden', 'true');
  expect(await pousse.evaluate((el) => getComputedStyle(el).pointerEvents)).toBe('none');
  expect(await pousse.evaluate((el) => getComputedStyle(el).animationName)).toBe('pousse-balance');
  expect(await pousse.evaluate((el) => getComputedStyle(el).animationIterationCount)).toBe('infinite');

  // Étiquette de pot : sommet arrondi, base presque droite (pas de pilule), piquet planté dessous.
  const forme = await becher.evaluate((el) => {
    const s = getComputedStyle(el);
    return { haut: parseFloat(s.borderTopLeftRadius), bas: parseFloat(s.borderBottomLeftRadius), piquet: getComputedStyle(el, '::after').clipPath };
  });
  expect(forme.haut).toBeGreaterThan(forme.bas);
  expect(forme.bas).toBeLessThan(10);
  expect(forme.piquet).toContain('polygon');

  // Au clavier : l'étiquette prend le focus avec un trait d'encre visible.
  await page.keyboard.press('Tab');
  for (let k = 0; k < 5 && !(await becher.evaluate((el) => el === document.activeElement)); k++) await page.keyboard.press('Tab');
  await expect(becher).toBeFocused();
  const anneau = await becher.evaluate((el) => { const s = getComputedStyle(el); return { style: s.outlineStyle, largeur: parseFloat(s.outlineWidth) }; });
  expect(anneau.style).toBe('solid');
  expect(anneau.largeur).toBeGreaterThanOrEqual(4);
});

test('mouvement coupé sous prefers-reduced-motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(page).toHaveTitle(/Clos-Fleuri/);
  const pousse = page.locator('.ecran-titre .pousse');
  await expect(pousse).toBeVisible();
  expect(await pousse.evaluate((el) => getComputedStyle(el).animationName)).toBe('none');
});

test('en partie : consigne et lettre d’Odile à la plume, HUD en sachets et étiquettes', async ({ page }) => {
  await nouvellePartie(page);
  const cursive = /Dancing Script/;
  expect(await page.locator('[data-test=objectif]').evaluate((el) => getComputedStyle(el).fontFamily)).toMatch(cursive);
  // Sac, journal et options : des sachets au bord serti ; les étiquettes de ressources ont leur œillet.
  for (const test of ['sac', 'journal', 'options']) {
    const b = page.locator(`[data-test=${test}]`);
    await expect(b).toHaveAccessibleName(/Sac|Journal|Options/);
    expect(await b.evaluate((el) => getComputedStyle(el, '::before').backgroundImage)).toContain('linear-gradient');
  }
  expect(await page.locator('.hud-pieces').evaluate((el) => getComputedStyle(el, '::before').borderRadius)).toBe('50%');
  await page.locator('[data-test=journal]').click();
  await page.locator('.modale [data-onglet=ferme]').click();
  const lettre = page.locator('.journal-lettre');
  await expect(lettre).toContainText('Si tu lis cette lettre');
  expect(await lettre.evaluate((el) => getComputedStyle(el).fontFamily)).toMatch(cursive);
  expect(await page.evaluate(() => document.fonts.check('700 26px "Dancing Script"'))).toBe(true);
});
