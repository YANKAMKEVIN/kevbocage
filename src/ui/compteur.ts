/**
 * Compteur qui défile : quand la valeur change, les chiffres roulent jusqu'à la nouvelle valeur en une
 * vingtaine d'images (environ 0,35 s), puis s'arrêtent : aucun travail au repos.
 * Le défilement se compte en images et non en millisecondes, pour finir même si l'horloge est figée (tests).
 */
export const IMAGES_DEFILEMENT = 20;

/** Valeur affichée à l'image `image` (de 1 à `total`) entre `depart` et `arrivee` : départ vif, arrivée douce. */
export function valeurDefilee(depart: number, arrivee: number, image: number, total = IMAGES_DEFILEMENT): number {
  if (image >= total) return arrivee;
  const t = Math.max(0, image) / total;
  return Math.round(depart + (arrivee - depart) * (1 - (1 - t) ** 3));
}

export interface Compteur {
  /** Fait défiler jusqu'à `valeur` (affichage immédiat au premier appel et en mouvement réduit). */
  viser(valeur: number): void;
}

export function creerCompteur(el: HTMLElement): Compteur {
  let affichee: number | null = null;
  let cible = 0;
  let depart = 0;
  let image = 0;
  let enCours = false;
  const ecrire = (v: number): void => {
    affichee = v;
    el.textContent = v.toLocaleString('fr-FR');
  };
  const pas = (): void => {
    image++;
    ecrire(valeurDefilee(depart, cible, image));
    if (image < IMAGES_DEFILEMENT && el.isConnected) requestAnimationFrame(pas);
    else {
      enCours = false;
      ecrire(cible);
    }
  };
  return {
    viser(valeur) {
      if (valeur === cible && affichee !== null) return;
      cible = valeur;
      const calme = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (affichee === null || calme || !el.isConnected) {
        ecrire(valeur);
        return;
      }
      depart = affichee;
      image = 0;
      if (!enCours) {
        enCours = true;
        requestAnimationFrame(pas);
      }
    },
  };
}
