import { culture as defCulture } from '../../core/content/cultures';
import { estMure } from '../../core/sim/ferme';
import { COTE_GRILLE, type Parcelle } from '../../core/types';

const OBSTACLES: Record<string, string> = { herbes: 'herbes folles', caillou: 'caillou', souche: 'souche' };

/** Description d'une parcelle pour les lecteurs d'écran. */
export function decrireParcelle(p: Parcelle, i: number): string {
  const lieu = `Parcelle rangée ${Math.floor(i / COTE_GRILLE) + 1}, colonne ${(i % COTE_GRILLE) + 1}`;
  if (!p.debloquee) return `${lieu} : verrouillée`;
  const etat: string[] = [];
  if (p.obstacle) etat.push(OBSTACLES[p.obstacle] ?? p.obstacle);
  else if (!p.labouree) etat.push('herbe');
  else etat.push(p.arrosee ? 'terre arrosée' : 'terre sèche');
  const c = p.culture;
  if (c) etat.push(`${defCulture(c.id).nom}${c.fletrie ? ' flétrie' : estMure(c) ? ' prête à récolter' : ''}`);
  if (p.arroseur) etat.push('arroseur');
  return `${lieu} : ${etat.join(', ')}`;
}

/** Flèches du clavier → déplacement dans la grille. */
export const DEPLACEMENTS: Readonly<Record<string, readonly [number, number]>> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

/**
 * Parcelle atteinte depuis `depart` dans une direction : la première parcelle ouverte,
 * en sautant les verrouillées ; au bord de la grille, on reste sur place.
 */
export function parcelleVoisine(depart: number, [dx, dy]: readonly [number, number], ouverte: (i: number) => boolean): number {
  let x = depart % COTE_GRILLE;
  let y = Math.floor(depart / COTE_GRILLE);
  for (;;) {
    x += dx;
    y += dy;
    if (x < 0 || y < 0 || x >= COTE_GRILLE || y >= COTE_GRILLE) return depart;
    if (ouverte(y * COTE_GRILLE + x)) return y * COTE_GRILLE + x;
  }
}
