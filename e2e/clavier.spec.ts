import { expect, test, type Page } from '@playwright/test';
import { etat } from './aides';

/**
 * Jouer sans souris ni doigt : chaque bouton s'atteint par Tab et s'actionne par Entrée ou Espace,
 * les fenêtres gardent le focus (Tab y reste, Échap les ferme, le focus revient au bouton d'origine),
 * les dialogues avancent au clavier, et la grille se parcourt aux flèches.
 */

/** Description courte de l'élément qui a le focus. */
async function focus(page: Page): Promise<string> {
  return page.evaluate(() => {
    const a = document.activeElement as HTMLElement | null;
    if (!a || a === document.body) return 'body';
    return `${a.tagName.toLowerCase()}.${a.className.split(' ')[0] ?? ''}${a.dataset['test'] ? `#${a.dataset['test']}` : ''}`;
  });
}

const dansUneFenetre = (page: Page): Promise<boolean> => page.evaluate(() => !!document.activeElement?.closest('.modale, .dialogue'));
const fenetresOuvertes = (page: Page): Promise<number> => page.locator('.modale-fond:not(.sortie)').count();

/** Appuie sur Tab jusqu'à atteindre l'élément voulu : prouve qu'il est accessible au clavier. */
async function tabJusqua(page: Page, selecteur: string, max = 80): Promise<void> {
  for (let k = 0; k < max; k++) {
    if (await page.evaluate((s) => !!document.activeElement?.matches(s), selecteur)) return;
    await page.keyboard.press('Tab');
  }
  throw new Error(`${selecteur} inatteignable en ${max} tabulations (focus sur ${await focus(page)})`);
}

/** Change de lieu par le crochet de test, puis attend que l'ancien écran ait fini de disparaître. */
async function allerVers(page: Page, lieu: string): Promise<void> {
  await page.evaluate((l) => window.__kevbocage!.aller(l as 'ferme'), lieu);
  await expect(page.locator('.ecran.sortie')).toHaveCount(0);
}

/** Fait défiler les dialogues ouverts uniquement au clavier. */
async function dialoguesAuClavier(page: Page): Promise<void> {
  for (let k = 0; k < 40 && (await page.locator('.dialogue-fond:not(.sortie)').count()) > 0; k++) {
    await page.keyboard.press('Enter');
    await page.waitForTimeout(40);
  }
  await expect(page.locator('.dialogue-fond:not(.sortie)')).toHaveCount(0);
}

/** Nouvelle partie entièrement au clavier, jusqu'à la ferme (la main fantôme y désigne la première parcelle). */
async function partieAuClavier(page: Page): Promise<void> {
  await page.goto('/');
  await expect(page).toHaveTitle(/Clos-Fleuri/);
  await page.evaluate(() => localStorage.clear());
  await page.goto('/');
  await expect(page.locator('[data-test=nouvelle-partie]')).toBeVisible();
  await tabJusqua(page, '[data-test=nouvelle-partie]');
  await page.keyboard.press('Enter');
  await expect(page.locator('[data-test=arriver]')).toBeVisible();
  await tabJusqua(page, '[data-test=arriver]');
  await page.keyboard.press('Enter');
  // Aucun dialogue ne bloque l'arrivée : le clavier tombe d'abord sur la parcelle que la main désigne.
  await expect(page.locator('[data-test=main-fantome]')).toBeVisible();
  await expect(page.locator('.case[tabindex="0"]')).toHaveClass(/guide-cible/);
  await dialoguesAuClavier(page);
}

test('une journée entière au clavier : dialogue, grille aux flèches, sac, sommeil et bilan', async ({ page }) => {
  const erreurs: string[] = [];
  page.on('pageerror', (e) => erreurs.push(String(e)));
  await partieAuClavier(page);

  // La grille ne compte qu'un arrêt de tabulation : on y entre par Tab.
  await tabJusqua(page, '.case');
  expect(await page.locator('.case[tabindex="0"]').count()).toBe(1);
  const premiere = Number(await page.evaluate(() => (document.activeElement as HTMLElement).dataset['i']));
  await page.keyboard.press('ArrowRight');
  expect(Number(await page.evaluate(() => (document.activeElement as HTMLElement).dataset['i']))).toBe(premiere + 1);
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('Home');
  const i0 = Number(await page.evaluate(() => (document.activeElement as HTMLElement).dataset['i']));

  // Entrée sur une parcelle : désherber/labourer, semer, arroser (action « main » contextuelle).
  for (let k = 0; k < 6 && !(await etat<boolean>(page, `!!(e.parcelles[${i0}].culture && e.parcelles[${i0}].arrosee)`)); k++) {
    await page.keyboard.press('Enter');
    await dialoguesAuClavier(page);
    // Un toast ou un dialogue d'objectif ne doit pas faire perdre la parcelle visée.
    if ((await focus(page)) !== 'div.case') await page.locator(`.case[data-i="${i0}"]`).focus();
  }
  expect(await etat<boolean>(page, `!!(e.parcelles[${i0}].culture && e.parcelles[${i0}].arrosee)`)).toBe(true);
  // Le lecteur d'écran entend l'état de la parcelle.
  await expect(page.locator(`.case[data-i="${i0}"]`)).toHaveAttribute('aria-label', /terre arrosée, Radis/);

  // Tab sort de la grille en un seul appui (plus besoin de traverser les 36 parcelles).
  await page.keyboard.press('Tab');
  expect(await focus(page)).not.toBe('div.case');

  // Le sac : le focus y entre, Tab y reste, Échap le ferme et rend le focus au bouton Sac.
  await tabJusqua(page, '[data-test=sac]');
  await page.keyboard.press('Enter');
  await expect(page.locator('.modale')).toBeVisible();
  expect(await dansUneFenetre(page)).toBe(true);
  for (let k = 0; k < 25; k++) {
    await page.keyboard.press(k % 5 === 4 ? 'Shift+Tab' : 'Tab');
    expect(await dansUneFenetre(page)).toBe(true);
  }
  await page.keyboard.press('Escape');
  await expect(page.locator('.modale-fond:not(.sortie)')).toHaveCount(0);
  expect(await focus(page)).toBe('button.hud-bouton#sac');

  // Dormir : la maison, le bouton Dormir, puis le bilan du matin se ferme à Entrée.
  await tabJusqua(page, '[data-lieu=maison]');
  await page.keyboard.press('Enter');
  await expect(page.locator('.nav-bouton.actif')).toHaveAttribute('data-lieu', 'maison');
  await tabJusqua(page, '[data-test=dormir]');
  await page.keyboard.press('Enter');
  await expect(page.locator('[data-test=bilan-ok]')).toBeFocused({ timeout: 10_000 });
  await page.keyboard.press('Enter');
  await expect(page.locator('.modale-fond:not(.sortie)')).toHaveCount(0);
  expect(await etat<number>(page, 'e.jour')).toBe(1);
  expect(erreurs).toEqual([]);
});

test('une touche maintenue sur Graines n’ouvre qu’une seule fenêtre, et rien ne se déclenche derrière une fenêtre', async ({ page }) => {
  await partieAuClavier(page);
  await page.locator('[data-outil=graines]').focus();
  await page.keyboard.down(' ');
  for (let k = 0; k < 5; k++) await page.keyboard.down(' ');
  await page.keyboard.up(' ');
  await page.waitForTimeout(250);
  expect(await fenetresOuvertes(page)).toBe(1);
  // Avant : le focus restait sur le bouton derrière la fenêtre et Entrée en ouvrait une deuxième.
  await page.keyboard.press('Enter');
  await page.waitForTimeout(250);
  expect(await fenetresOuvertes(page)).toBeLessThanOrEqual(1);
  await page.keyboard.press('Escape');
  await expect(page.locator('.modale-fond:not(.sortie)')).toHaveCount(0);
  expect(await focus(page)).toBe('button.outil');
});

test('Entrée répétée sur « Dormir » ne fait passer qu’une seule nuit', async ({ page }) => {
  await partieAuClavier(page);
  await allerVers(page, 'maison');
  await page.locator('[data-test=dormir]').focus();
  // Avant : chaque Entrée pendant « Bonne nuit… » relançait le sommeil (3 appuis = 3 jours et 3 bilans).
  await page.keyboard.press('Enter');
  await page.keyboard.press('Enter');
  await page.keyboard.press(' ');
  // Pendant la nuit, le voile garde le focus (Échap ne ferme rien, aucun bouton derrière n'est actionné).
  expect(await page.evaluate(() => !!document.activeElement?.closest('.voile-nuit'))).toBe(true);
  await page.keyboard.press('Escape');
  await expect(page.locator('[data-test=bilan-ok]')).toBeFocused({ timeout: 10_000 });
  expect(await fenetresOuvertes(page)).toBe(1);
  expect(await etat<number>(page, 'e.jour')).toBe(1);
  await page.keyboard.press('Enter');
  await expect(page.locator('.modale-fond:not(.sortie)')).toHaveCount(0);
  await expect(page.locator('.voile-nuit')).toHaveCount(0);
});

test('choisir des graines au clavier puis semer avec l’outil Graines', async ({ page }) => {
  await partieAuClavier(page);
  const i = await etat<number>(page, 'e.parcelles.findIndex(p => p.debloquee && !p.obstacle)');
  await page.evaluate((k) => window.__kevbocage!.agir({ type: 'labourer', i: k }), i);
  await page.locator('[data-outil=graines]').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('.modale .case-objet').first()).toBeVisible();
  await tabJusqua(page, '.modale .case-objet');
  await page.keyboard.press('Enter');
  await expect(page.locator('.modale-fond:not(.sortie)')).toHaveCount(0);
  await expect(page.locator('[data-outil=graines]')).toHaveClass(/actif/);
  await page.locator(`.case[data-i="${i}"]`).focus();
  await page.keyboard.press('Enter');
  expect(await etat<boolean>(page, `!!e.parcelles[${i}].culture`)).toBe(true);
});

test('étable et caisse : le focus reste sur le bouton utilisé quand la liste se reconstruit', async ({ page }) => {
  await partieAuClavier(page);
  await page.evaluate(() => window.__kevbocage!.jouerJours(12));
  await allerVers(page, 'etable');
  await dialoguesAuClavier(page);
  const nourrir = page.locator('[data-test=nourrir]').first();
  await expect(nourrir).toBeVisible();
  // On remet un animal à nourrir pour être sûr que l'action réussisse.
  await page.evaluate(() => {
    const e = window.__kevbocage!.etat();
    for (const a of e.animaux) { a.nourri = false; a.caresse = false; }
    e.sac['foin'] = 5;
    e.energie = 100;
    e.heure = 9 * 60;
  });
  await allerVers(page, 'ferme');
  await allerVers(page, 'etable');
  await dialoguesAuClavier(page);
  await tabJusqua(page, '[data-test=nourrir]');
  const animal = await page.evaluate(() => document.activeElement?.closest<HTMLElement>('[data-animal]')?.dataset['animal']);
  await page.keyboard.press('Enter');
  await expect(page.locator(`[data-animal="${animal}"] [data-test=nourrir]`)).toHaveText(/Nourri/);
  // Avant : le bouton était remplacé et le focus tombait sur la page ; il revient sur le même bouton.
  await expect(page.locator(`[data-animal="${animal}"] [data-test=nourrir]`)).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.locator(`[data-animal="${animal}"] [data-test=caresser]`)).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator(`[data-animal="${animal}"] [data-test=caresser]`)).toHaveText(/Câliné/);
  await expect(page.locator(`[data-animal="${animal}"] [data-test=caresser]`)).toBeFocused();

  // Caisse : déposer au clavier plusieurs objets d'affilée sans perdre le focus.
  await page.evaluate(() => {
    const e = window.__kevbocage!.etat();
    e.sac['radis'] = 3;
  });
  await allerVers(page, 'ferme');
  await dialoguesAuClavier(page);
  await page.locator('[data-test=caisse]').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('.modale')).toBeVisible();
  await tabJusqua(page, '.modale [data-zone=sac][data-objet="radis"]');
  await page.keyboard.press('Enter');
  await page.keyboard.press('Enter');
  expect(await etat<number>(page, 'e.caisse.radis ?? 0')).toBe(2);
  expect(await dansUneFenetre(page)).toBe(true);
});

test('confirmation : le choix prudent a le focus, et Échap annule', async ({ page }) => {
  await partieAuClavier(page);
  const jour = await page.evaluate(() => window.__kevbocage!.jouerJours(2));
  await tabJusqua(page, '[data-test=options]');
  await page.keyboard.press('Enter');
  await tabJusqua(page, '[data-test=retour-titre]');
  await page.keyboard.press('Enter');
  await expect(page.locator('[data-test=continuer]')).toBeVisible();
  await tabJusqua(page, '[data-test=nouvelle-partie]');
  await page.keyboard.press('Enter');
  await expect(page.locator('.modale.petite')).toBeVisible();
  await expect(page.locator('.modale.petite .btn').filter({ hasText: 'Annuler' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.locator('.modale-fond:not(.sortie)')).toHaveCount(0);
  await expect(page.locator('[data-test=nouvelle-partie]')).toBeFocused();
  // Entrée sur Annuler (le focus par défaut) ne doit rien effacer non plus.
  await page.keyboard.press('Enter');
  await page.keyboard.press('Enter');
  await expect(page.locator('.modale-fond:not(.sortie)')).toHaveCount(0);
  await page.locator('[data-test=continuer]').focus();
  await page.keyboard.press('Enter');
  // (l'écran de jeu quitté plus tôt peut encore finir de disparaître)
  await expect(page.locator('.ecran:not(.sortie) [data-test=grille]')).toBeVisible();
  expect(await etat<number>(page, 'e.jour')).toBe(jour);
});

test('village au clavier : fiche d’un villageois, parler, et dialogue de scène qui avance au clavier', async ({ page }) => {
  await partieAuClavier(page);
  await page.evaluate(() => {
    const e = window.__kevbocage!.etat();
    e.heure = 10 * 60;
    // Amitié au seuil d'une scène de cœur : parler la déclenchera par-dessus la fiche.
    for (const r of Object.values(e.relations)) { r.amitie = 950; r.scenesVues = []; }
  });
  await tabJusqua(page, '[data-lieu=village]');
  await page.keyboard.press('Enter');
  await dialoguesAuClavier(page);
  await tabJusqua(page, '.villageois-carte');
  await page.keyboard.press('Enter');
  await expect(page.locator('[data-test=parler]')).toBeVisible();
  await tabJusqua(page, '[data-test=parler]');
  await page.keyboard.press('Enter');
  // (un dialogue précédent peut encore finir de disparaître)
  await expect(page.locator('.dialogue-fond:not(.sortie) [data-test=dialogue]').first()).toContainText('cœurs');
  expect(await dansUneFenetre(page)).toBe(true);
  await dialoguesAuClavier(page);
  expect(await etat<number>(page, 'Object.values(e.relations).filter(r => r.parleAujourdhui).length')).toBe(1);
  // Une scène de cœur s'ouvre par-dessus la fiche : elle avance au clavier, puis le focus revient dans la fiche.
  const id = await page.evaluate(() => document.activeElement?.closest('.modale') ? 'ok' : 'perdu');
  expect(id).toBe('ok');
  await page.keyboard.press('Escape');
  await expect(page.locator('.modale-fond:not(.sortie)')).toHaveCount(0);
  await expect(page.locator('.villageois-carte').first()).toBeFocused();
});
