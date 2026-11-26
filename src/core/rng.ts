/** Générateur pseudo-aléatoire déterministe (mulberry32), état stocké dans la sauvegarde. */

export function suivant(etat: number): [number, number] {
  let t = (etat + 0x6d2b79f5) | 0;
  const nouvelEtat = t;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  const valeur = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  return [nouvelEtat, valeur];
}

/** Petit wrapper qui lit/écrit l'état du générateur dans un objet porteur. */
export interface PorteurGraine {
  graine: number;
}

export function aleatoire(p: PorteurGraine): number {
  const [e, v] = suivant(p.graine);
  p.graine = e;
  return v;
}

export function entre(p: PorteurGraine, min: number, max: number): number {
  return min + Math.floor(aleatoire(p) * (max - min + 1));
}

export function choisir<T>(p: PorteurGraine, liste: readonly T[]): T {
  if (liste.length === 0) throw new Error('choisir : liste vide');
  return liste[Math.floor(aleatoire(p) * liste.length)] as T;
}
