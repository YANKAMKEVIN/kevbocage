import { expect, test, type Browser, type BrowserContext, type Locator, type Page } from '@playwright/test';
import { etat } from './aides';
import { textesPeuLisibles } from './contraste';

/**
 * Grille tirée du top 10 des jeux mobiles, mesurée sur deux téléphones tenus debout (412 × 915 et 360 × 640) :
 * un seul gros bouton sous le pouce, deux touchers au plus avant de jouer, premier geste guidé par une main
 * fantôme en moins de 10 s, main qui disparaît pour de bon, textes lisibles, cibles d'au moins 44 px,
 * fiche du matin qui arrive en file et se referme en un toucher.
 */

const TELEPHONES = [
  { nom: '412 × 915', largeur: 412, hauteur: 915 },
  { nom: '360 × 640', largeur: 360, hauteur: 640 },
] as const;

async function ouvrir(browser: Browser, baseURL: string | undefined, t: { largeur: number; hauteur: number }, calme = false): Promise<{ ctx: BrowserContext; page: Page }> {
  const ctx = await browser.newContext({
    baseURL,
    viewport: { width: t.largeur, height: t.hauteur },
    deviceScaleFactor: 2,
    hasTouch: true,
    isMobile: true,
    reducedMotion: calme ? 'reduce' : 'no-preference',
  });
  const page = await ctx.newPage();
  await page.goto('/');
  // Machine partagée : s'assurer que la page servie est bien Clos-Fleuri et pas un autre jeu.
  await expect(page).toHaveTitle(/Clos-Fleuri/);
  return { ctx, page };
}

/** Taille et position d'un bouton principal : au moins 240 × 52 px, centre entre 72 et 79 % de la hauteur. */
async function attendreSousLePouce(bouton: Locator, hauteur: number, nom: string): Promise<void> {
  await expect(bouton).toBeVisible();
  // Les fenêtres et les écrans arrivent avec un léger zoom : on mesure une fois la boîte immobile.
  await expect.poll(async () => {
    const b = await bouton.boundingBox();
    if (!b) return `${nom} : invisible`;
    const centre = ((b.y + b.height / 2) / hauteur) * 100;
    return b.width >= 240 && b.height >= 52 && centre >= 72 && centre <= 79 ? 'ok' : `${nom} : ${Math.round(b.width)} × ${Math.round(b.height)} px, centre à ${centre.toFixed(1)} %`;
  }, { timeout: 4000 }).toBe('ok');
}

/** Cibles tactiles visibles de moins de 44 px. */
async function ciblesTropPetites(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const res: string[] = [];
    for (const el of document.querySelectorAll<HTMLElement>('button, [role=button], textarea')) {
      if (el.closest('.sortie, .cache') || el.classList.contains('cache')) continue;
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) continue;
      if (r.width < 43.5 || r.height < 43.5) res.push(`${el.dataset['test'] ?? el.dataset['outil'] ?? el.dataset['lieu'] ?? el.className.split(' ')[0] ?? ''} ${Math.round(r.width)}×${Math.round(r.height)}`);
    }
    return [...new Set(res)];
  });
}

const mainVisible = '[data-test=main-fantome]:not(.cache)';

for (const tel of TELEPHONES) {
  test(`grille ${tel.nom} : un bouton sous le pouce, deux touchers, premier geste guidé en moins de 10 s`, async ({ browser, baseURL }) => {
    const erreurs: string[] = [];
    const t0 = Date.now();
    const { ctx, page } = await ouvrir(browser, baseURL, tel);
    page.on('pageerror', (e) => erreurs.push(String(e)));
    const problemes: Record<string, string[]> = {};
    const controler = async (ecran: string): Promise<void> => {
      const p = [...(await textesPeuLisibles(page)), ...(await ciblesTropPetites(page))];
      if (p.length) problemes[ecran] = p;
    };

    // Accueil : un seul gros bouton, d'une seule couleur d'action ; le reste est discret.
    const jouer = page.locator('.ecran-titre .btn.principal');
    await expect(jouer).toHaveCount(1);
    await expect(jouer).toHaveText('Jouer');
    await attendreSousLePouce(jouer, tel.hauteur, 'Jouer');
    await expect(page.locator('.ecran-titre .btn.primaire')).toHaveCount(1);
    await expect(page.locator('.ecran-titre button:not(.principal)')).toHaveClass([/discret/]);
    const police = await jouer.evaluate((el: HTMLElement) => parseFloat(getComputedStyle(el).fontSize) * (el.getBoundingClientRect().height / el.offsetHeight));
    expect(police, 'texte du bouton principal : 20 px réels au moins').toBeGreaterThanOrEqual(19.9);
    expect(Number(await jouer.evaluate((el) => getComputedStyle(el).fontWeight)), 'texte du bouton principal en gras').toBeGreaterThanOrEqual(700);
    expect(await jouer.evaluate((el) => getComputedStyle(el).textShadow), 'contour sombre sous le texte clair').not.toBe('none');
    await controler('titre');

    // Toucher n° 1 : « Jouer ». La lettre d'Odile tient en quelques lignes, son bouton est sous le pouce.
    let touchers = 0;
    await jouer.tap();
    touchers++;
    const arriver = page.locator('[data-test=arriver]');
    await attendreSousLePouce(arriver, tel.hauteur, 'Arriver à la ferme');
    expect((await page.locator('.lettre').innerText()).split(/\s+/).length, 'lettre courte, pas un mur de texte').toBeLessThanOrEqual(50);
    await controler('lettre');

    // Toucher n° 2 : arrivée à la ferme. Rien ne bloque : ni dialogue ni fenêtre, la main désigne une parcelle.
    await arriver.tap();
    touchers++;
    const main = page.locator(mainVisible);
    await expect(main).toBeVisible();
    await expect(page.locator('.dialogue-fond, .modale-fond')).toHaveCount(0);
    expect(await main.evaluate((el) => getComputedStyle(el).pointerEvents), 'la main ne prend aucun toucher').toBe('none');
    const cible = page.locator('.case.guide-cible');
    await expect(cible).toHaveCount(1);
    await expect(page.locator('[data-test=objectif]')).toHaveText('Touche la parcelle éclairée pour la labourer.');
    // Cible éclairée, reste assombri (avec filter, pas opacity).
    await expect.poll(() => page.locator('.case:not(.guide-cible)').first().evaluate((el) => getComputedStyle(el).filter)).toContain('brightness(0.5)');
    expect(await cible.evaluate((el) => getComputedStyle(el).filter)).toBe('none');
    expect(await page.locator('.case:not(.guide-cible)').first().evaluate((el) => getComputedStyle(el).opacity)).toBe('1');
    // Le bout de l'index est posé sur la parcelle désignée.
    const [bm, bc] = [await main.boundingBox(), await cible.boundingBox()];
    if (!bm || !bc) throw new Error('main ou parcelle invisible');
    const doigt = { x: bm.x + bm.width * 0.47, y: bm.y + bm.height * 0.1 };
    expect(Math.abs(doigt.x - (bc.x + bc.width / 2)), 'index sur la parcelle (horizontal)').toBeLessThan(bc.width * 0.6);
    expect(doigt.y, 'index sur la parcelle (vertical)').toBeGreaterThan(bc.y);
    expect(doigt.y, 'index sur la parcelle (vertical)').toBeLessThan(bc.y + bc.height * 1.2);
    await controler('ferme guidée');
    expect(touchers, 'touchers avant de jouer').toBeLessThanOrEqual(2);

    // Premier geste : on touche la parcelle au centre, sous la main ; elle est labourée du premier coup.
    const i = Number(await cible.getAttribute('data-i'));
    await page.touchscreen.tap(bc.x + bc.width / 2, bc.y + bc.height / 2);
    expect(await etat<boolean>(page, `e.parcelles[${i}].labouree`), 'premier geste efficace à travers la main').toBe(true);
    const duree = Date.now() - t0;
    expect(duree, `premier geste en ${(duree / 1000).toFixed(1)} s`).toBeLessThan(10_000);

    // La main disparaît, l'écran se rallume, Biscotte conseille sans bloquer, l'objectif reprend sa place.
    await expect(main).toHaveCount(0);
    await expect(page.locator('.ecran-jeu')).not.toHaveClass(/guidage/);
    await expect(page.locator('.toast.conseil')).toContainText('Touche-la encore pour semer');
    await expect(page.locator('[data-test=objectif]')).toHaveText('Laboure 4 parcelles avec la houe.');
    expect(await page.evaluate(() => JSON.parse(JSON.parse(localStorage.getItem('kevbocage.sauvegarde') ?? '{}').donnees ?? '{}').guideFait), 'premier geste retenu dans la sauvegarde').toBe(true);
    // Aucun toucher sans effet : le toucher suivant sur la même parcelle sème.
    await page.touchscreen.tap(bc.x + bc.width / 2, bc.y + bc.height / 2);
    expect(await etat<boolean>(page, `!!e.parcelles[${i}].culture`)).toBe(true);
    await controler('ferme');

    // Fin de journée : bouton « Dormir » sous le pouce, puis la fiche du matin.
    await page.locator('[data-lieu=maison]').tap();
    const dormir = page.locator('[data-test=dormir]');
    await attendreSousLePouce(dormir, tel.hauteur, 'Dormir');
    await controler('maison');
    await dormir.tap();
    const relance = page.locator('[data-test=bilan-ok]');
    await expect(relance).toBeVisible({ timeout: 10_000 });
    await attendreSousLePouce(relance, tel.hauteur, 'Au travail !');
    // Les lignes arrivent en file, une toutes les 300 ms ; la prochaine récompense est la dernière.
    const delais = await page.locator('.bilan .file').evaluateAll((els) => els.map((el) => parseFloat(getComputedStyle(el).animationDelay)));
    expect(delais.length).toBeGreaterThanOrEqual(5);
    delais.forEach((d, k) => expect(d, `ligne ${k + 1}`).toBeCloseTo(0.3 * (k + 1), 5));
    await expect(page.locator('.bilan .file').last()).toHaveAttribute('data-test', 'bilan-recompense');
    await expect(page.locator('[data-test=bilan-recompense]')).toContainText('À gagner');
    await expect(page.locator('[data-test=bilan-performance]')).toContainText('1 semis a grandi');
    expect(await page.locator('.bilan .modale-titre').innerText()).not.toBe('Bonjour !');
    // La célébration ne bloque pas la main : un toucher referme la fiche avant même la fin de la file.
    await page.waitForTimeout(delais.length * 300 + 500);
    await controler('fiche du matin');
    await relance.tap();
    await expect(page.locator('.modale-fond:not(.sortie)')).toHaveCount(0);

    // Les autres lieux et les fenêtres : textes lisibles et cibles d'au moins 44 px.
    for (const lieu of ['village', 'foret', 'moulin', 'atelier', 'etable', 'ferme']) {
      await page.locator(`[data-lieu=${lieu}]`).tap();
      await expect(page.locator('.nav-bouton.actif')).toHaveAttribute('data-lieu', lieu);
      await page.waitForTimeout(350);
      await controler(lieu);
    }
    await page.locator('[data-test=journal]').tap();
    for (const onglet of ['objectifs', 'amis', 'calendrier', 'ferme']) {
      await page.locator(`.modale [data-onglet=${onglet}]`).tap();
      await page.waitForTimeout(350);
      await controler(`journal ${onglet}`);
    }
    await expect(page.locator('.journal-lettre')).toContainText('Si tu lis cette lettre');
    await page.locator('.modale-croix').tap();
    await page.locator('[data-test=options]').tap();
    await page.waitForTimeout(400);
    await controler('options');

    // Au retour, plus de main : l'accueil propose « Continuer » en un seul gros bouton, le reste en discret.
    await page.reload();
    const continuer = page.locator('.ecran-titre .btn.principal');
    await expect(continuer).toHaveAttribute('data-test', 'continuer');
    await attendreSousLePouce(continuer, tel.hauteur, 'Continuer');
    await expect(page.locator('.ecran-titre .btn.primaire')).toHaveCount(1);
    await expect(page.locator('.ecran-titre .btn.discret')).toHaveText(['Nouvelle partie', 'Options']);
    await controler('titre au retour');
    await continuer.tap();
    await expect(page.locator('[data-test=grille]')).toBeVisible();
    await page.waitForTimeout(600);
    await expect(page.locator(mainVisible)).toHaveCount(0);

    expect(problemes, 'contrastes sous 4,5:1 et cibles sous 44 px').toEqual({});
    expect(erreurs).toEqual([]);
    await ctx.close();
  });
}

test('grille : une nuit dehors s’explique en une fiche courte et se relance en un toucher', async ({ browser, baseURL }) => {
  const { ctx, page } = await ouvrir(browser, baseURL, TELEPHONES[0]);
  await page.locator('[data-test=nouvelle-partie]').tap();
  await page.locator('[data-test=arriver]').tap();
  await expect(page.locator(mainVisible)).toBeVisible();
  // Il est 2 h passées : le joueur s'endort où il est.
  await page.evaluate(() => {
    window.__kevbocage!.etat().heure = 26 * 60;
  });
  await page.locator('[data-lieu=maison]').tap();
  await page.locator('[data-test=dormir]').tap();
  const relance = page.locator('[data-test=bilan-ok]');
  await expect(relance).toBeVisible({ timeout: 10_000 });
  await expect(page.locator('.bilan.rate .modale-titre')).toHaveText('Nuit à la belle étoile');
  await expect(page.locator('[data-test=bilan-raison]')).toContainText('plus de 2 h');
  await expect(page.locator('[data-test=bilan-raison]')).toContainText('60 d’énergie');
  expect(await page.locator('.bilan .file').count(), 'fiche courte').toBeLessThanOrEqual(5);
  await expect(relance).toHaveText('On repart !');
  await attendreSousLePouce(relance, TELEPHONES[0].hauteur, 'On repart !');
  expect(await textesPeuLisibles(page)).toEqual([]);
  await relance.tap();
  await expect(page.locator('.modale-fond:not(.sortie)')).toHaveCount(0);
  await expect(page.locator('[data-test=grille]')).toBeVisible();
  await ctx.close();
});

test('grille : en mouvement réduit, rien n’attend (file sans délai, main immobile)', async ({ browser, baseURL }) => {
  const { ctx, page } = await ouvrir(browser, baseURL, TELEPHONES[0], true);
  await page.locator('[data-test=nouvelle-partie]').tap();
  await page.locator('[data-test=arriver]').tap();
  const main = page.locator(mainVisible);
  await expect(main).toBeVisible();
  expect(await main.evaluate((el) => getComputedStyle(el).animationName)).toBe('none');
  await page.locator('.case.guide-cible').tap();
  await expect(main).toHaveCount(0);
  await page.locator('[data-lieu=maison]').tap();
  await page.locator('[data-test=dormir]').tap();
  await expect(page.locator('[data-test=bilan-ok]')).toBeVisible({ timeout: 10_000 });
  const delais = await page.locator('.bilan .file').evaluateAll((els) => els.map((el) => parseFloat(getComputedStyle(el).animationDelay)));
  expect(delais.length).toBeGreaterThanOrEqual(5);
  expect(delais.every((d) => d === 0)).toBe(true);
  await ctx.close();
});

test('grille : qui a déjà joué recommence sans la main fantôme', async ({ browser, baseURL }) => {
  const { ctx, page } = await ouvrir(browser, baseURL, TELEPHONES[0]);
  await page.locator('[data-test=nouvelle-partie]').tap();
  await page.locator('[data-test=arriver]').tap();
  await page.locator('.case.guide-cible').tap();
  await expect(page.locator(mainVisible)).toHaveCount(0);
  await page.reload();
  await page.locator('[data-test=nouvelle-partie]').tap();
  await page.locator('.modale.petite .btn.primaire').tap();
  await page.locator('[data-test=arriver]').tap();
  await expect(page.locator('[data-test=grille]')).toBeVisible();
  expect(await etat<number>(page, 'e.parcelles.filter(p => p.labouree).length')).toBe(0);
  await page.waitForTimeout(500);
  await expect(page.locator(mainVisible)).toHaveCount(0);
  await expect(page.locator('.ecran-jeu')).not.toHaveClass(/guidage/);
  await ctx.close();
});
