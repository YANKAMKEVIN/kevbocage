import { chantier, CHANTIERS } from '../content/moulin';
import { objet } from '../content/objets';
import type { EtatJeu, Evenement, Resultat } from '../types';
import { echec, reussite } from './commun';
import { compter, retirer } from './inventaire';
import { signaler } from './progression';

/** Quantité encore attendue pour un besoin d'un chantier. */
export function reste(etat: EtatJeu, chantierId: string, besoin: string): number {
  const def = chantier(chantierId);
  const c = etat.chantiers[chantierId];
  return Math.max(0, (def.besoins[besoin] ?? 0) - (c?.livre[besoin] ?? 0));
}

export function chantierOuvert(etat: EtatJeu, id: string): boolean {
  const i = CHANTIERS.findIndex((c) => c.id === id);
  // Le festin n'ouvre qu'une fois les trois premiers chantiers finis.
  if (id === 'festin') return CHANTIERS.slice(0, i).every((c) => etat.chantiers[c.id]?.fini);
  return i >= 0;
}

/** Livre tout ce qui est possible pour un chantier. */
export function livrer(etat: EtatJeu, id: string): Resultat {
  if (!CHANTIERS.some((c) => c.id === id)) return echec('Chantier inconnu.');
  const def = chantier(id);
  const c = etat.chantiers[id];
  if (!c || c.fini) return echec('Ce chantier est terminé.');
  if (!chantierOuvert(etat, id)) return echec('Termine d’abord les trois autres chantiers.');
  const ev: Evenement[] = [];
  let livre = false;
  for (const besoin of Object.keys(def.besoins)) {
    const r = reste(etat, id, besoin);
    if (r <= 0) continue;
    const dispo = besoin === 'pieces' ? etat.pieces : compter(etat.sac, besoin);
    const n = Math.min(r, dispo);
    if (n <= 0) continue;
    if (besoin === 'pieces') etat.pieces -= n;
    else retirer(etat.sac, besoin, n);
    c.livre[besoin] = (c.livre[besoin] ?? 0) + n;
    ev.push({ type: 'perte', objet: besoin, quantite: n });
    livre = true;
  }
  if (!livre) return echec('Tu n’as rien de ce qu’il faut pour ce chantier.');
  if (Object.keys(def.besoins).every((b) => reste(etat, id, b) === 0)) {
    c.fini = true;
    ev.push({ type: 'chantier', id }, { type: 'son', nom: 'fanfare' });
    if (id === 'fondations' && !etat.recettes.includes('arroseur')) etat.recettes.push('arroseur');
    if (id === 'meule' && !etat.recettes.includes('presse')) etat.recettes.push('presse');
    signaler(etat, 'etat', ev);
  }
  return reussite(ev, 'fabrique');
}

export function besoinsRestants(etat: EtatJeu, id: string): { id: string; nom: string; reste: number; total: number }[] {
  const def = chantier(id);
  return Object.entries(def.besoins).map(([b, total]) => ({ id: b, nom: b === 'pieces' ? 'Pièces' : objet(b).nom, reste: reste(etat, id, b), total }));
}
