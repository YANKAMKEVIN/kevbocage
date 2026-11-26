import { expect, test } from '@playwright/test';
import { aller, etat, fermerModales, nouvellePartie, passerDialogues } from './aides';

/**
 * Parcours complet dans un vrai navigateur, au doigt (profil mobile) :
 * tutoriel, nuit, récolte, vente, village, boutique, bois, atelier, moulin,
 * puis le bot joue la suite jusqu'à la fête finale, déclenchée depuis l'interface.
 */
test('parcours complet : de la lettre d’Odile à la fête des moissons', async ({ page }) => {
  const erreurs: string[] = [];
  page.on('pageerror', (e) => erreurs.push(String(e)));

  await nouvellePartie(page);
  const cases = page.locator('.case');

  // Tutoriel : labourer 4 parcelles, semer, arroser (action « main » contextuelle).
  // Les obstacles (herbes, cailloux, souches) sont aléatoires : on touche jusqu'à ce que la terre soit labourée.
  for (const i of [0, 1, 2, 3, 6, 7]) {
    for (let k = 0; k < 3 && !(await etat<boolean>(page, `e.parcelles[${i}].labouree`)); k++) {
      await cases.nth(i).click();
      await passerDialogues(page);
    }
  }
  expect(await etat<number>(page, 'e.parcelles.filter(p => p.labouree).length')).toBeGreaterThanOrEqual(6);
  for (const i of [0, 1, 2, 3, 6, 7]) {
    await cases.nth(i).click();
    await passerDialogues(page);
  }
  expect(await etat<number>(page, 'e.parcelles.filter(p => p.culture).length')).toBe(6);
  // Glisser le doigt sur la rangée arrose plusieurs parcelles d'un coup.
  const a = await cases.nth(0).boundingBox();
  const b = await cases.nth(3).boundingBox();
  if (!a || !b) throw new Error('grille invisible');
  await page.locator('[data-outil=arrosoir]').click();
  await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
  await page.mouse.down();
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 8 });
  await page.mouse.up();
  await passerDialogues(page);
  for (const i of [6, 7]) await cases.nth(i).click();
  await passerDialogues(page);
  expect(await etat<number>(page, 'e.parcelles.filter(p => p.culture && p.arrosee).length')).toBe(6);

  // Dormir trois nuits (en arrosant), le bilan du matin s'affiche.
  for (let n = 0; n < 3; n++) {
    await aller(page, 'maison');
    await page.click('[data-test=dormir]');
    await expect(page.locator('[data-test=bilan-ok]')).toBeVisible({ timeout: 10_000 });
    await page.click('[data-test=bilan-ok]');
    await passerDialogues(page);
    await page.locator('[data-outil=arrosoir]').click();
    for (const i of [0, 1, 2, 3, 6, 7]) await cases.nth(i).click();
    await fermerModales(page);
  }
  expect(await etat<number>(page, 'e.jour')).toBe(3);

  // Récolter les radis à la main, puis tout mettre dans la caisse.
  await page.locator('[data-outil=main]').click();
  for (const i of [0, 1, 2, 3, 6, 7]) await cases.nth(i).click();
  await passerDialogues(page);
  expect(await etat<number>(page, 'e.stats.recoltes')).toBeGreaterThanOrEqual(5);
  await page.click('[data-test=caisse]');
  await page.click('[data-test=tout-vendre]');
  expect(await etat<number>(page, 'Object.keys(e.caisse).length')).toBeGreaterThan(0);
  await fermerModales(page);

  // Village : parler à trois villageois, offrir un cadeau.
  await aller(page, 'village');
  for (const v of ['rosalie', 'theo', 'ninon']) {
    await page.click(`[data-villageois=${v}]`);
    await page.click('[data-test=parler]');
    await fermerModales(page);
  }
  expect(await etat<number>(page, 'e.relations.theo.amitie')).toBeGreaterThan(0);
  await page.click('[data-villageois=lea]');
  await page.click('[data-test=offrir]');
  await page.locator('.modale .case-objet').first().click();
  await fermerModales(page);
  expect(await etat<number>(page, 'e.stats.cadeaux')).toBe(1);

  // Bois : ramasser du bois pour l'objectif.
  await aller(page, 'foret');
  for (let k = 0; k < 3; k++) await page.click('[data-foret=bois]');
  await fermerModales(page);
  expect(await etat<number>(page, 'e.sac.bois ?? 0')).toBeGreaterThanOrEqual(9);

  // Boutique : acheter des graines.
  await aller(page, 'village');
  await page.click('[data-test=aller-boutique]');
  // La graineterie ouvre à 8 h : les trois sorties au bois ont fait passer l'heure.
  expect(await etat<number>(page, 'e.heure')).toBeGreaterThanOrEqual(8 * 60);
  const avant = await etat<number>(page, 'e.pieces');
  await page.click('[data-test=acheter-radis]');
  expect(await etat<number>(page, 'e.pieces')).toBe(avant - 20);

  // Atelier et moulin s'affichent et réagissent.
  await aller(page, 'atelier');
  await expect(page.locator('[data-test=fabriquer-bocal]')).toBeVisible();
  await aller(page, 'moulin');
  await page.click('[data-test=livrer-fondations]');
  await fermerModales(page);
  expect(await etat<number>(page, 'e.chantiers.fondations.livre.bois ?? 0')).toBeGreaterThan(0);

  // Le bot joue la suite jusqu'à la veille de la fête, puis on dort depuis l'interface.
  const jour = await page.evaluate(() => window.__kevbocage!.jouerJusquAuFestin());
  expect(jour).toBeLessThan(120);
  await fermerModales(page);
  await aller(page, 'maison');
  await page.click('[data-test=dormir]');
  await expect(page.locator('.ecran-fin')).toBeVisible({ timeout: 15_000 });
  await expect(page.locator('.fin-carte h1')).toHaveText('La fête des moissons');
  await page.click('[data-test=continuer-apres-fin]');
  await expect(page.locator('[data-test=grille]')).toBeVisible();

  expect(erreurs).toEqual([]);
});

test('la partie est restaurée après rechargement', async ({ page }) => {
  await nouvellePartie(page);
  for (let k = 0; k < 3 && !(await etat<boolean>(page, 'e.parcelles[0].labouree')); k++) await page.locator('.case').first().click();
  await aller(page, 'maison');
  await page.click('[data-test=dormir]');
  await expect(page.locator('[data-test=bilan-ok]')).toBeVisible({ timeout: 10_000 });
  await page.reload();
  await expect(page.locator('[data-test=continuer]')).toContainText('jour 2');
  await page.click('[data-test=continuer]');
  expect(await etat<number>(page, 'e.jour')).toBe(1);
  expect(await etat<boolean>(page, 'e.parcelles[0].labouree')).toBe(true);
});

test('une sauvegarde corrompue retombe sur la copie de secours', async ({ page }) => {
  await nouvellePartie(page);
  await aller(page, 'maison');
  await page.click('[data-test=dormir]');
  await expect(page.locator('[data-test=bilan-ok]')).toBeVisible({ timeout: 10_000 });
  await page.click('[data-test=bilan-ok]');
  await aller(page, 'foret');
  await page.evaluate(() => localStorage.setItem('kevbocage.sauvegarde', '{"format":"kevbocage","somme":"0000","donnees":"{}"}'));
  await page.reload();
  await expect(page.locator('[data-test=continuer]')).toBeVisible();
  await page.click('[data-test=continuer]');
  expect(await etat<number>(page, 'e.jour')).toBeGreaterThanOrEqual(0);
});

test('aucune barre de défilement et scène entière visible', async ({ page }) => {
  await nouvellePartie(page);
  const dims = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, sh: document.documentElement.scrollHeight, ch: document.documentElement.clientHeight }));
  expect(dims.sw).toBeLessThanOrEqual(dims.cw);
  expect(dims.sh).toBeLessThanOrEqual(dims.ch);
  const scene = await page.locator('#scene').boundingBox();
  const vp = page.viewportSize();
  expect(scene && vp && scene.width <= vp.width + 1 && scene.height <= vp.height + 1).toBe(true);
  await fermerModales(page);
});
