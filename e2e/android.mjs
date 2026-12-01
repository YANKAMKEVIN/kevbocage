/**
 * Parcours complet de l'appli Android de Clos-Fleuri sur un vrai Android (émulateur de la CI ou
 * téléphone branché en USB) : installation, démarrage, polices embarquées, pont natif, options au
 * doigt, nouvelle partie (lettre d'Odile, arrivée), main fantôme sur la première parcelle (touchée « à travers »
 * la main, qui disparaît), parcelle travaillée au doigt, déplacement au village, sac, arrière-plan (partie enregistrée),
 * retour à l'écran titre, paysage, cadence d'images, puis sortie de l'appli.
 *
 * Lancer : npm run mobile:test -- [chemin/vers/app.apk]
 * (APK de debug par défaut : il autorise l'inspection de la WebView par adb)
 */
import { back, check, diag, finish, homeAndBack, inForeground, launch, measureFps, MIN_FPS, rotate, sh, shot, sleep, tapOn, until, VERSION } from './android-kit.mjs';

const APK = process.argv[2] || 'android/app/build/outputs/apk/debug/app-debug.apk';

// Prédicats exécutés dans la page : ils ne dépendent que de leur argument.
const route = (r) => window.__kevbocage?.route() === r;
const fenetre = () => !!document.querySelector('.modale-fond:not(.sortie)');

/** Toucher, puis attente du résultat ; sur l'émulateur lent un toucher se perd parfois : on réessaie. */
async function toucherVers(page, sel, libelle, fn, arg = null) {
  for (let essai = 1; essai <= 3; essai++) {
    if (await page.evaluate((s) => !!document.querySelector(s), sel)) await tapOn(page, sel);
    if (await page.waitForFunction(fn, arg, { timeout: 8000 }).then(() => true, () => false)) return check(true, libelle);
    console.log(`      essai ${essai} : ${libelle} pas encore là`);
  }
  await diag(libelle);
  return check(false, libelle);
}

/** Bouton retour, puis attente de l'état attendu. */
async function retourVers(page, libelle, fn, arg = null) {
  await back();
  if (await until(page, libelle, fn, 8000, arg)) return check(true, libelle);
  await diag(libelle);
  return check(false, libelle);
}

/** Les dialogues de Biscotte avancent au bouton retour (comme Échap), jusqu'à ce qu'il n'y en ait plus. */
async function passerDialoguesAuRetour(page) {
  let n = 0;
  for (; n < 15 && (await page.evaluate(() => !!document.querySelector('.dialogue-fond:not(.sortie)'))); n++) {
    await back();
    await sleep(700);
  }
  return n;
}

let error = null;
try {
  const t0 = Date.now();
  const page = await launch(APK);
  await until(page, 'le jeu démarre', route, 120000, 'titre');
  check(true, `appli ouverte et écran titre affiché en ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  // Charge les polices depuis les fichiers de l'appli (elles ne sont lues qu'à leur premier usage).
  await page.evaluate(() => Promise.all(['700 20px Fredoka', '800 20px Nunito'].map((f) => document.fonts.load(f))).then(() => document.fonts.ready)).catch(() => {});
  check(
    await page.evaluate(() => ['Fredoka', 'Nunito'].every((n) => [...document.fonts].some((f) => f.family.replace(/"/g, '') === n && f.status === 'loaded'))),
    'polices embarquées chargées (hors ligne)',
  );
  check(await page.evaluate(() => window.Capacitor?.isNativePlatform() && document.documentElement.classList.contains('natif')), 'pont natif Capacitor actif');
  check((await sh('logcat -d -s Capacitor/Console:*')).includes(`KEVBOCAGE natif prêt v${VERSION}`), `bouton retour branché (journal : « natif prêt v${VERSION} »)`);
  check(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'portrait : aucun débordement horizontal');
  await sleep(1500);
  await shot('1-titre');

  // Options au doigt ; le retour les referme sans quitter l'appli.
  await toucherVers(page, '.titre-boutons .btn:last-child', 'options au toucher', fenetre);
  await retourVers(page, 'retour sur les options : fenêtre fermée, titre toujours là', () => !document.querySelector('.modale-fond:not(.sortie)') && window.__kevbocage.route() === 'titre');

  // Nouvelle partie : la lettre d'Odile, puis l'arrivée à la ferme.
  await toucherVers(page, '[data-test=nouvelle-partie]', "nouvelle partie au toucher : lettre d'Odile", route, 'intro');
  await shot('2-lettre');
  await toucherVers(page, '[data-test=arriver]', 'arrivée à la ferme au toucher', route, 'jeu:ferme');
  // Premier geste guidé : la main fantôme désigne une parcelle ; on la touche à travers la main, qui disparaît.
  const mainVisible = () => !!document.querySelector('[data-test=main-fantome]:not(.cache)');
  check(await until(page, 'la main fantôme désigne une parcelle', mainVisible, 8000), 'main fantôme affichée à l\'arrivée (aucun dialogue avant le premier geste)');
  const cible = await page.evaluate(() => Number(document.querySelector('.case.guide-cible')?.dataset.i ?? -1));
  for (let k = 0; k < 3 && cible >= 0 && !(await page.evaluate((i) => window.__kevbocage.etat().parcelles[i].labouree, cible)); k++) {
    await tapOn(page, '.case.guide-cible');
    await sleep(900);
  }
  const guide = await page.evaluate((i) => ({ labouree: i >= 0 && window.__kevbocage.etat().parcelles[i].labouree, main: !!document.querySelector('[data-test=main-fantome]:not(.cache)') }), cible);
  if (!check(guide.labouree && !guide.main, `premier geste à travers la main : parcelle labourée, main disparue (${JSON.stringify(guide)})`)) await diag('guide');

  // Une parcelle travaillée au doigt (les obstacles sont tirés au hasard : on touche jusqu'à la terre labourée).
  for (let k = 0; k < 4 && !(await page.evaluate(() => window.__kevbocage.etat().parcelles[0].labouree)); k++) {
    await tapOn(page, '.case');
    await sleep(900);
    await passerDialoguesAuRetour(page);
  }
  if (!check(await page.evaluate(() => window.__kevbocage.etat().parcelles[0].labouree), 'parcelle labourée au doigt')) await diag('parcelle');
  await shot('3-ferme');
  const fps = await measureFps(page);
  check(fps >= MIN_FPS, `cadence à la ferme : ${fps.toFixed(0)} images/s (minimum ${MIN_FPS} sur l'émulateur)`);

  // Au village par la barre du bas ; le sac s'ouvre au doigt et se ferme au retour.
  await toucherVers(page, '[data-lieu=village]', 'au village au toucher', route, 'jeu:village');
  await passerDialoguesAuRetour(page);
  await toucherVers(page, '[data-test=sac]', 'sac au toucher', fenetre);
  await shot('4-sac');
  await retourVers(page, 'retour sur le sac : fenêtre fermée, toujours au village', () => !document.querySelector('.modale-fond:not(.sortie)') && window.__kevbocage.route() === 'jeu:village');

  // Arrière-plan (bouton accueil) : la partie est enregistrée, on la retrouve au village.
  await homeAndBack();
  await sleep(1500);
  const garde = await page.evaluate(() => {
    // La sauvegarde enveloppe les données (chaîne JSON) avec une somme de contrôle.
    const s = JSON.parse(localStorage.getItem('kevbocage.sauvegarde') || 'null');
    const d = s ? JSON.parse(s.donnees) : null;
    return { route: window.__kevbocage.route(), enregistree: !!d, labouree: !!d && JSON.stringify(d).includes('"labouree":true') };
  });
  if (!check(garde.route === 'jeu:village' && garde.enregistree && garde.labouree, `après un passage en arrière-plan : partie enregistrée et retrouvée (${JSON.stringify(garde)})`)) await diag('après accueil');

  // Retour en jeu : l'écran titre (partie enregistrée, « Continuer » proposé).
  await retourVers(page, "retour en jeu : écran titre (l'appli ne se ferme pas)", route, 'titre');
  check(await page.evaluate(() => !!document.querySelector('[data-test=continuer]')), '« Continuer » proposé sur le titre');

  // Téléphone tourné à l'horizontale : l'appli suit, les boutons du titre restent entiers.
  await rotate(page, 1);
  const tenue = await page.evaluate(() => {
    const inside = (el) => { const b = el?.getBoundingClientRect(); return !!b && b.width > 0 && b.left >= -1 && b.right <= innerWidth + 1 && b.top >= -1 && b.bottom <= innerHeight + 1; };
    const btns = [...document.querySelectorAll('.titre-boutons .btn')];
    return { w: innerWidth, h: innerHeight, paysage: innerWidth > innerHeight, overflow: document.documentElement.scrollWidth > innerWidth + 1, boutons: btns.length >= 3 && btns.every(inside) };
  });
  check(tenue.paysage && !tenue.overflow && tenue.boutons, `paysage : titre entier à l'écran (${JSON.stringify(tenue)})`);
  await shot('5-paysage');
  await rotate(page, 0);

  // Retour depuis le titre : l'appli se ferme.
  await sleep(800);
  await back();
  await sleep(2500);
  if (!check(!(await inForeground()), "retour depuis le titre : l'appli se ferme")) await diag('retour au titre');
} catch (err) {
  error = err;
}
await finish(error);
