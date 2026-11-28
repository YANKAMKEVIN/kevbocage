import { expect, test, type CDPSession, type Page } from '@playwright/test';
import { fermerModales, nouvellePartie } from './aides';

/**
 * Mesure de performance automatisée, sur le profil téléphone avec un processeur ralenti 4 fois
 * (ordre de grandeur d'un téléphone d'entrée de gamme) :
 * - réactivité : délai entre l'appui et l'image suivante (Event Timing) en changeant de lieu et d'outil ;
 * - fluidité : tâches longues (> 50 ms) qui bloquent le fil principal ;
 * - repos : temps de calcul consommé quand le joueur ne fait rien (pas de boucle d'animation inutile) ;
 * - fuites : nœuds DOM, écouteurs et mémoire après de nombreux allers-retours.
 * Les seuils sont larges (machines de CI chargées) : ils attrapent une régression grossière, pas 5 %.
 * Les chiffres mesurés sont joints au rapport (perf.json) et affichés dans la console.
 */

const LIEUX = ['maison', 'ferme', 'etable', 'atelier', 'village', 'foret', 'moulin'] as const;

async function metriques(cdp: CDPSession): Promise<Record<string, number>> {
  const { metrics } = await cdp.send('Performance.getMetrics');
  return Object.fromEntries(metrics.map((m) => [m.name, m.value]));
}

async function ramasserMiettes(cdp: CDPSession): Promise<void> {
  for (let k = 0; k < 3; k++) await cdp.send('HeapProfiler.collectGarbage');
}

/** Installe les observateurs dans la page : durées d'interaction et tâches longues. */
async function observer(page: Page): Promise<void> {
  await page.evaluate(() => {
    const w = window as unknown as { __perf: { evenements: number[]; longues: number[] } };
    w.__perf = { evenements: [], longues: [] };
    new PerformanceObserver((l) => {
      for (const e of l.getEntries()) if (e.name === 'pointerdown' || e.name === 'click') w.__perf.evenements.push(e.duration);
    }).observe({ type: 'event', durationThreshold: 16, buffered: false } as PerformanceObserverInit);
    new PerformanceObserver((l) => {
      for (const e of l.getEntries()) w.__perf.longues.push(e.duration);
    }).observe({ type: 'longtask', buffered: false });
  });
}

const centile = (v: number[], p: number): number => {
  if (v.length === 0) return 0;
  const t = [...v].sort((a, b) => a - b);
  return t[Math.min(t.length - 1, Math.floor((p / 100) * t.length))] ?? 0;
};

test('performance sur téléphone lent : réactivité, repos, absence de fuite', async ({ page }, testInfo) => {
  await nouvellePartie(page);
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Performance.enable');
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await observer(page);

  // Échauffement : un tour complet, pour que chaque vue soit construite une première fois.
  for (const l of LIEUX) {
    await page.locator(`[data-lieu=${l}]`).tap();
    await fermerModales(page);
  }
  await page.locator('[data-lieu=ferme]').tap();
  await ramasserMiettes(cdp);
  const avant = await metriques(cdp);

  // Interactions : 5 tours de tous les lieux, et des changements d'outil sur la ferme.
  const debut = Date.now();
  for (let tour = 0; tour < 5; tour++) {
    for (const l of LIEUX) {
      await page.locator(`[data-lieu=${l}]`).tap();
      await expect(page.locator('.nav-bouton.actif')).toHaveAttribute('data-lieu', l);
      await fermerModales(page);
    }
    await page.locator('[data-lieu=ferme]').tap();
    for (const o of ['houe', 'arrosoir', 'main']) await page.locator(`[data-outil=${o}]`).tap();
  }
  const dureeScenario = Date.now() - debut;
  await ramasserMiettes(cdp);
  const apres = await metriques(cdp);

  // Repos : 3 s sans rien toucher sur la ferme.
  const reposAvant = await metriques(cdp);
  await page.waitForTimeout(3000);
  const reposApres = await metriques(cdp);
  const tempsCalculRepos = (reposApres['TaskDuration']! - reposAvant['TaskDuration']!) / (reposApres['Timestamp']! - reposAvant['Timestamp']!);

  const perf = await page.evaluate(() => (window as unknown as { __perf: { evenements: number[]; longues: number[] } }).__perf);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });

  const mesures = {
    processeurRalenti: 4,
    interactions: perf.evenements.length,
    reactiviteP50Ms: Math.round(centile(perf.evenements, 50)),
    reactiviteP95Ms: Math.round(centile(perf.evenements, 95)),
    reactiviteMaxMs: Math.round(Math.max(0, ...perf.evenements)),
    tachesLongues: perf.longues.length,
    tachesLonguesMaxMs: Math.round(Math.max(0, ...perf.longues)),
    blocageTotalMs: Math.round(perf.longues.reduce((t, d) => t + Math.max(0, d - 50), 0)),
    dureeScenarioMs: dureeScenario,
    calculAuReposPourcent: Math.round(tempsCalculRepos * 1000) / 10,
    noeudsAvant: avant['Nodes'],
    noeudsApres: apres['Nodes'],
    ecouteursAvant: avant['JSEventListeners'],
    ecouteursApres: apres['JSEventListeners'],
    memoireAvantKo: Math.round(avant['JSHeapUsedSize']! / 1024),
    memoireApresKo: Math.round(apres['JSHeapUsedSize']! / 1024),
  };
  console.warn('Mesures de performance :', JSON.stringify(mesures));
  await testInfo.attach('perf.json', { body: JSON.stringify(mesures, null, 2), contentType: 'application/json' });

  // Réactivité : même avec un processeur 4 fois plus lent, un appui doit s'afficher vite.
  expect(mesures.reactiviteP95Ms).toBeLessThan(250);
  // Aucun blocage d'une demi-seconde (le jeu paraîtrait figé).
  expect(mesures.tachesLonguesMaxMs).toBeLessThan(500);
  // Au repos, le jeu ne tourne pas à vide : moins de 15 % du temps de calcul (processeur ralenti compris).
  expect(mesures.calculAuReposPourcent).toBeLessThan(15);
  // 35 changements de lieu ne laissent ni nœuds, ni écouteurs, ni mémoire derrière eux.
  expect(mesures.noeudsApres).toBeLessThan(mesures.noeudsAvant! * 1.3 + 200);
  expect(mesures.ecouteursApres).toBeLessThan(mesures.ecouteursAvant! * 1.3 + 50);
  expect(mesures.memoireApresKo).toBeLessThan(mesures.memoireAvantKo * 1.5 + 2048);
});
