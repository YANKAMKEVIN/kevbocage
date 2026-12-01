import { expect, test, type Page } from '@playwright/test';
import { aller, fermerModales, nouvellePartie, passerDialogues } from './aides';
import { textesPeuLisibles } from './contraste';

/**
 * Au doigt, chaque bouton mesure au moins 44 × 44 px réels (recommandation d'accessibilité),
 * sur le profil téléphone (Pixel 7, où la scène de 720 px est réduite à environ 0,57).
 * Avant : 37 px pour les boutons courants, 30 px pour les petits (Nourrir, Fabriquer, Livrer), 37 px pour la croix.
 * Le même passage mesure aussi le contraste des textes (e2e/contraste.ts).
 */

const MIN = 44;

/** Boutons visibles trop petits sur l'écran courant. */
async function tropPetits(page: Page): Promise<string[]> {
  return page.evaluate((min) => {
    const res: string[] = [];
    for (const el of document.querySelectorAll<HTMLElement>('button, [role=button], textarea')) {
      if (el.closest('.sortie, .cache') || el.classList.contains('cache')) continue;
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) continue;
      if (r.width < min - 0.5 || r.height < min - 0.5) {
        const nom = `${el.className.split(' ')[0] ?? ''}${el.dataset['test'] ? `#${el.dataset['test']}` : ''}`;
        res.push(`${nom} ${Math.round(r.width)}×${Math.round(r.height)}`);
      }
    }
    return [...new Set(res)];
  }, MIN);
}

test('cibles tactiles d’au moins 44 px sur tous les écrans', async ({ page }) => {
  const problemes: Record<string, string[]> = {};
  const verifier = async (ecran: string): Promise<void> => {
    // Les fenêtres apparaissent avec un léger zoom (0,25 s) : on mesure une fois l'animation finie.
    await page.waitForTimeout(400);
    // Sur les mêmes écrans (machines, animaux et chantiers de fin de partie compris) : textes à 4,5:1 au moins.
    const p = [...(await tropPetits(page)), ...(await textesPeuLisibles(page))];
    if (p.length) problemes[ecran] = p;
  };

  await page.goto('/');
  await expect(page).toHaveTitle(/Clos-Fleuri/);
  await page.evaluate(() => localStorage.clear());
  await page.goto('/');
  await expect(page.locator('[data-test=nouvelle-partie]')).toBeVisible();
  await verifier('titre');

  await nouvellePartie(page);
  await verifier('ferme');
  await page.locator('[data-test=caisse]').tap();
  await expect(page.locator('.modale')).toBeVisible();
  await verifier('caisse');
  await fermerModales(page);
  await page.locator('[data-test=journal]').tap();
  await expect(page.locator('.modale')).toBeVisible();
  await verifier('journal');
  await fermerModales(page);

  // Fin de partie jouée par le bot : toutes les machines, animaux et chantiers sont à l'écran.
  await page.evaluate(() => window.__kevbocage!.jouerJusquAuFestin());
  await page.evaluate(() => {
    const e = window.__kevbocage!.etat();
    e.heure = 10 * 60;
  });
  for (const lieu of ['maison', 'etable', 'atelier', 'village', 'foret', 'moulin']) {
    await aller(page, lieu);
    await fermerModales(page);
    await verifier(lieu);
  }
  await aller(page, 'village');
  await page.locator('[data-test=commandes]').tap();
  await expect(page.locator('.modale')).toBeVisible();
  await verifier('commandes');
  await fermerModales(page);
  await page.locator('.villageois-carte').first().tap();
  await expect(page.locator('[data-test=parler]')).toBeVisible();
  await verifier('fiche villageois');
  await fermerModales(page);
  await page.locator('[data-test=aller-boutique]').tap();
  await passerDialogues(page);
  for (const onglet of ['graines', 'forge', 'mairie']) {
    await page.locator(`.ecran:not(.sortie) [data-onglet=${onglet}]`).tap();
    await verifier(`boutique ${onglet}`);
  }
  await page.locator('[data-test=options]').tap();
  await expect(page.locator('.modale')).toBeVisible();
  await verifier('options');

  expect(problemes).toEqual({});
});
