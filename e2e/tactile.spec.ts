import { expect, test, type Page } from '@playwright/test';
import { etat } from './aides';

/**
 * Parcours au doigt sur le profil téléphone : vrais événements tactiles (tap et glissé),
 * onglet caché, stockage indisponible, sauvegarde d'une version future.
 */

async function taperDialogues(page: Page): Promise<void> {
  for (let k = 0; k < 20; k++) {
    const d = page.locator('.dialogue-fond');
    if ((await d.count()) === 0) return;
    await d.first().tap({ force: true }).catch(() => {});
    await page.waitForTimeout(60);
  }
}

async function nouvellePartieAuDoigt(page: Page): Promise<void> {
  await page.locator('[data-test=nouvelle-partie]').tap();
  await page.locator('[data-test=arriver]').tap();
  await expect(page.locator('[data-test=grille]')).toBeVisible();
  // La main fantôme attend le premier geste ; aucun dialogue ne bloque l'arrivée.
  await expect(page.locator('[data-test=main-fantome]')).toBeVisible();
  await taperDialogues(page);
}

/** Glisse un doigt d'un centre d'élément à un autre avec de vrais événements tactiles (CDP). */
async function glisser(page: Page, de: string, vers: string, pas = 10): Promise<void> {
  const a = await page.locator(de).boundingBox();
  const b = await page.locator(vers).boundingBox();
  if (!a || !b) throw new Error('éléments invisibles');
  const cdp = await page.context().newCDPSession(page);
  const x0 = a.x + a.width / 2, y0 = a.y + a.height / 2, x1 = b.x + b.width / 2, y1 = b.y + b.height / 2;
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x0, y: y0 }] });
  for (let k = 1; k <= pas; k++) {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x0 + ((x1 - x0) * k) / pas, y: y0 + ((y1 - y0) * k) / pas }] });
  }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await cdp.detach();
}

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle(/Clos-Fleuri/);
  await page.evaluate(() => localStorage.clear());
  await page.goto('/');
});

test('au doigt : labourer en tapant, semer, puis arroser une rangée d’un seul glissé', async ({ page }) => {
  const erreurs: string[] = [];
  page.on('pageerror', (e) => erreurs.push(String(e)));
  await nouvellePartieAuDoigt(page);
  const cases = page.locator('.case');
  for (const i of [0, 1, 2, 3]) {
    for (let k = 0; k < 3 && !(await etat<boolean>(page, `e.parcelles[${i}].labouree`)); k++) {
      await cases.nth(i).tap();
      await taperDialogues(page);
    }
    await cases.nth(i).tap(); // la main sème les radis choisis par défaut
    await taperDialogues(page);
  }
  expect(await etat<number>(page, 'e.parcelles.slice(0, 4).filter(p => p.culture).length')).toBe(4);
  expect(await etat<number>(page, 'e.parcelles.filter(p => p.arrosee).length')).toBe(0);

  await page.locator('[data-outil=arrosoir]').tap();
  await glisser(page, '.case[data-i="0"]', '.case[data-i="3"]');
  await taperDialogues(page);
  expect(await etat<number>(page, 'e.parcelles.slice(0, 4).filter(p => p.arrosee).length')).toBe(4);
  // Un seul glissé coûte une action par case, pas plus (aucune case comptée deux fois).
  expect(await etat<number>(page, 'e.energie')).toBeGreaterThanOrEqual(100 - 4 * 3 - 4 * 6 - 4 * 2);

  // La navigation se fait au doigt aussi.
  await page.locator('[data-lieu=foret]').tap();
  await expect(page.locator('.nav-bouton.actif')).toHaveAttribute('data-lieu', 'foret');
  await page.locator('[data-foret=bois]').tap();
  expect(await etat<number>(page, 'e.sac.bois ?? 0')).toBeGreaterThan(0);
  expect(erreurs).toEqual([]);
});

test('onglet caché : musique et animations s’arrêtent, la partie est sauvegardée', async ({ page }) => {
  await nouvellePartieAuDoigt(page);
  await expect.poll(() => page.evaluate(() => window.__kevbocage!.musiqueEnCours())).toBe(true);
  const cacher = (cache: boolean): Promise<void> =>
    page.evaluate((c) => {
      Object.defineProperty(document, 'hidden', { value: c, configurable: true });
      document.dispatchEvent(new Event('visibilitychange'));
    }, cache);
  await page.evaluate(() => localStorage.removeItem('kevbocage.sauvegarde'));
  await cacher(true);
  expect(await page.evaluate(() => window.__kevbocage!.musiqueEnCours())).toBe(false);
  await expect(page.locator('html')).toHaveClass(/onglet-cache/);
  expect(await page.evaluate(() => localStorage.getItem('kevbocage.sauvegarde') !== null)).toBe(true);
  await cacher(false);
  expect(await page.evaluate(() => window.__kevbocage!.musiqueEnCours())).toBe(true);
  await expect(page.locator('html')).not.toHaveClass(/onglet-cache/);
});

test('stockage indisponible : le jeu démarre, prévient le joueur et reste jouable', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', { get: () => { throw new DOMException('refusé', 'SecurityError'); } });
  });
  const erreurs: string[] = [];
  page.on('pageerror', (e) => erreurs.push(String(e)));
  await page.goto('/');
  await expect(page.locator('.toast.alerte')).toBeVisible();
  await nouvellePartieAuDoigt(page);
  for (let k = 0; k < 3 && !(await etat<boolean>(page, 'e.parcelles[0].labouree')); k++) await page.locator('.case').first().tap();
  expect(await etat<boolean>(page, 'e.parcelles[0].labouree')).toBe(true);
  expect(erreurs).toEqual([]);
});

test('une sauvegarde d’une version future n’est jamais écrasée', async ({ page }) => {
  const future = JSON.stringify({ version: 99, partie: { jour: 400 } });
  await page.evaluate((f) => localStorage.setItem('kevbocage.sauvegarde', f), future);
  await page.reload();
  await nouvellePartieAuDoigt(page);
  expect(await page.evaluate(() => localStorage.getItem('kevbocage.sauvegarde.illisible'))).toBe(future);
});

test('un tap juste après un glissé sur la grille change bien de lieu et d’outil', async ({ page }) => {
  // Régression : Chrome mobile avalait le clic du tap qui suit un glissé ; la navigation au clic restait sur place.
  await nouvellePartieAuDoigt(page);
  for (let k = 0; k < 8; k++) {
    await glisser(page, '.case[data-i="0"]', '.case[data-i="3"]');
    await page.locator('[data-outil=arrosoir]').tap();
    await expect(page.locator('[data-outil=arrosoir]')).toHaveClass(/actif/);
    await glisser(page, '.case[data-i="0"]', '.case[data-i="3"]');
    await page.locator('[data-lieu=foret]').tap();
    await expect(page.locator('.nav-bouton.actif')).toHaveAttribute('data-lieu', 'foret', { timeout: 1000 });
    await page.locator('[data-lieu=ferme]').tap();
    await expect(page.locator('[data-test=grille]')).toBeVisible();
    await page.locator('[data-outil=main]').tap();
  }
});

test('un tap juste après un glissé ouvre bien les graines et la caisse, sans rien choisir au relâchement', async ({ page }) => {
  // Régression : le bouton des graines (et celui de la caisse) restaient au clic, avalé par Chrome mobile après un glissé.
  await nouvellePartieAuDoigt(page);
  const fenetre = page.locator('.modale');
  for (let k = 0; k < 6; k++) {
    await glisser(page, '.case[data-i="0"]', '.case[data-i="3"]');
    await page.locator('[data-outil=graines]').tap();
    await expect(page.locator('.modale-titre')).toHaveText('Quelles graines semer ?', { timeout: 1000 });
    // Le relâchement du doigt ne doit ni refermer la fenêtre ni choisir une graine à sa place.
    await page.waitForTimeout(300);
    await expect(fenetre).toHaveCount(1);
    await expect(page.locator('[data-outil=graines]')).not.toHaveClass(/actif/);
    await page.locator('.modale .case-objet[data-objet^=graine_]').first().tap();
    await expect(fenetre).toHaveCount(0);
    await expect(page.locator('[data-outil=graines]')).toHaveClass(/actif/);
    await page.locator('[data-outil=main]').tap();

    await glisser(page, '.case[data-i="0"]', '.case[data-i="3"]');
    await page.locator('[data-test=caisse]').tap();
    await expect(fenetre).toHaveCount(1, { timeout: 1000 });
    await page.locator('.modale-croix').tap();
    await expect(fenetre).toHaveCount(0);
  }
});
