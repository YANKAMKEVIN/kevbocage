import { expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';

const { version } = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')) as { version: string };

/** Ferme les dialogues (Biscotte, scènes) qui peuvent s'ouvrir à tout moment. */
export async function passerDialogues(page: Page): Promise<void> {
  for (let k = 0; k < 20; k++) {
    const d = page.locator('.dialogue-fond');
    if ((await d.count()) === 0) return;
    await d.first().click({ force: true }).catch(() => {});
    await page.waitForTimeout(60);
  }
}

export async function fermerModales(page: Page): Promise<void> {
  await passerDialogues(page);
  for (let k = 0; k < 5; k++) {
    const croix = page.locator('.modale-croix');
    if ((await croix.count()) === 0) return;
    await croix.last().click();
    await page.waitForTimeout(250);
  }
}

export async function etat<T>(page: Page, fn: string): Promise<T> {
  return page.evaluate(`(() => { const e = window.__kevbocage.etat(); return ${fn}; })()`) as Promise<T>;
}

export async function aller(page: Page, lieu: string): Promise<void> {
  await fermerModales(page);
  await page.click(`[data-lieu=${lieu}]`);
  await expect(page.locator('.nav-bouton.actif')).toHaveAttribute('data-lieu', lieu === 'boutique' ? 'village' : lieu);
}

export async function nouvellePartie(page: Page): Promise<void> {
  await page.goto('/');
  // Machine partagée : s'assurer que la page servie est bien Clos-Fleuri et pas un autre jeu.
  await expect(page).toHaveTitle(/Clos-Fleuri/);
  await page.evaluate(() => localStorage.clear());
  await page.goto('/');
  // Le pied de l'écran titre affiche la version de package.json (et non un numéro figé).
  await expect(page.locator('.titre-pied')).toContainText(`v${version}`);
  await page.click('[data-test=nouvelle-partie]');
  await page.click('[data-test=arriver]');
  await expect(page.locator('[data-test=grille]')).toBeVisible();
  // Plus de dialogue à l'arrivée : la main fantôme désigne la première parcelle (deux touchers avant de jouer).
  await expect(page.locator('[data-test=main-fantome]')).toBeVisible();
  await passerDialogues(page);
}
