import { expect, test, type Page } from '@playwright/test';
import { aller, fermerModales, nouvellePartie } from './aides';

/**
 * Captures de référence : chaque écran principal est comparé, au pixel près (à une petite tolérance
 * d'anticrénelage près), à une image validée, sur le profil téléphone et sur le profil ordinateur.
 * La date est figée : la graine de la partie (tirée de l'horloge) donne donc toujours la même ferme.
 * Mettre à jour après un changement visuel voulu : npx playwright test captures --update-snapshots
 */

// Tolérance de 3 % : le rendu des petits textes (anticrénelage) diffère un peu entre machines ;
// l'écran du moulin, très chargé en texte, montrait 1,2 % d'écart sur la CI. Une mise en page cassée dépasse largement.
const OPTIONS = { animations: 'disabled', caret: 'hide', maxDiffPixelRatio: 0.03, threshold: 0.25 } as const;

/** Attend que les images et les polices soient chargées, et que les toasts aient disparu. */
async function stabiliser(page: Page): Promise<void> {
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  await expect.poll(() => page.evaluate(() => [...document.images].every((i) => i.complete))).toBe(true);
  await expect(page.locator('.toast')).toHaveCount(0, { timeout: 8000 });
}

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-04-01T09:00:00Z'));
});

test('captures de référence des écrans principaux', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle(/Clos-Fleuri/);
  await page.evaluate(() => localStorage.clear());
  await page.goto('/');
  await stabiliser(page);
  await expect(page).toHaveScreenshot('titre.png', OPTIONS);

  await nouvellePartie(page);
  await stabiliser(page);
  await expect(page).toHaveScreenshot('ferme.png', OPTIONS);

  await page.locator('[data-outil=graines]').click();
  await expect(page.locator('.modale')).toBeVisible();
  await stabiliser(page);
  await expect(page).toHaveScreenshot('graines.png', OPTIONS);
  await fermerModales(page);

  for (const lieu of ['village', 'foret', 'moulin']) {
    await aller(page, lieu);
    await fermerModales(page);
    await stabiliser(page);
    await expect(page).toHaveScreenshot(`${lieu}.png`, OPTIONS);
  }
});
