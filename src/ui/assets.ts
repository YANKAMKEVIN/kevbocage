import { IMAGES } from './images';

// Adresse absolue : une url() relative passée par une variable CSS serait résolue
// par rapport à la feuille de style (dossier assets/) et non par rapport à la page.
const BASE = typeof document === 'undefined'
  ? `${import.meta.env.BASE_URL}img/`
  : new URL(`${import.meta.env.BASE_URL}img/`, document.baseURI).href;

export function url(cle: string): string {
  return `${BASE}${cle}.webp`;
}

/** Image d'interface avec dimensions réservées (évite les sauts de mise en page). */
export function img(cle: string, classe = '', alt = ''): HTMLImageElement {
  const el = document.createElement('img');
  el.src = url(cle);
  el.alt = alt;
  el.draggable = false;
  el.decoding = 'async';
  if (classe) el.className = classe;
  return el;
}

/**
 * Précharge d'abord l'essentiel (titre, interface), puis le reste en tâche de fond
 * pour un démarrage rapide sur mobile. Rend le nombre d'images essentielles décodées et leur total.
 */
export async function precharger(surProgres: (ratio: number) => void): Promise<{ decodees: number; total: number }> {
  const prioritaires: string[] = IMAGES.filter((c) => c === 'titre' || c === 'biscotte' || c === 'heros' || c === 'piece' || c === 'energie');
  let faits = 0;
  let decodees = 0;
  await Promise.all(
    prioritaires.map(async (cle) => {
      const i = new Image();
      i.src = url(cle);
      try {
        await i.decode();
        decodees++;
      } catch {
        console.warn(`Image manquante : ${cle}`);
      }
      faits++;
      surProgres(faits / prioritaires.length);
    }),
  );
  const reste = IMAGES.filter((c) => !prioritaires.includes(c));
  const charger = (): void => {
    for (const cle of reste) {
      const i = new Image();
      i.src = url(cle);
    }
  };
  window.setTimeout(charger, 200);
  return { decodees, total: prioritaires.length };
}
