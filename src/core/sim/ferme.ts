import { culture, cultureDeGraine, estCulture } from '../content/cultures';
import { objet } from '../content/objets';
import { aleatoire } from '../rng';
import { COTE_GRILLE, type Culture, type EtatJeu, type Evenement, type Parcelle, type Qualite, type Resultat } from '../types';
import { saisonDu } from './calendrier';
import { echec, effort, reussite } from './commun';
import { coords, indexCase } from './etat';
import { ajouter, compter, retirer } from './inventaire';
import { gagnerXp, signaler } from './progression';
import { chancesQualite, COUT_ENERGIE, DUREE, niveauDe } from './regles';

export function joursRequis(c: Culture): number {
  return Math.max(1, culture(c.id).jours - (c.engrais ? 1 : 0));
}

export function estMure(c: Culture | null): boolean {
  return !!c && !c.fletrie && c.age >= joursRequis(c);
}

/** Stade visuel : 0 semis, 1 pousse, 2 jeune plant, 3 mûr. */
export function stade(c: Culture): 0 | 1 | 2 | 3 {
  if (estMure(c)) return 3;
  const r = c.age / joursRequis(c);
  return r < 0.25 ? 0 : r < 0.6 ? 1 : 2;
}

/** Cases touchées par un outil selon son niveau : 0 seule, 1 croix, 2 carré 3×3. */
export function zone(i: number, niveau: number): number[] {
  const { x, y } = coords(i);
  const d: [number, number][] =
    niveau <= 0
      ? [[0, 0]]
      : niveau === 1
        ? [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]
        : [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
  return d
    .map(([dx, dy]) => [x + dx, y + dy] as const)
    .filter(([a, b]) => a >= 0 && b >= 0 && a < COTE_GRILLE && b < COTE_GRILLE)
    .map(([a, b]) => indexCase(a, b));
}

export function voisins(i: number): number[] {
  return zone(i, 2).filter((j) => j !== i);
}

function parcelle(etat: EtatJeu, i: number): Parcelle | null {
  const p = etat.parcelles[i];
  return p && p.debloquee ? p : null;
}

function nettoyer(etat: EtatJeu, p: Parcelle): Resultat {
  const ob = p.obstacle;
  if (!ob) return echec('Rien à nettoyer ici.');
  const err = effort(etat, COUT_ENERGIE[ob], DUREE.ferme);
  if (err) return echec(err);
  p.obstacle = null;
  const ev: Evenement[] = [];
  if (ob === 'caillou') {
    ajouter(etat.sac, 'pierre', 3);
    ev.push({ type: 'gain', objet: 'pierre', quantite: 3 });
  } else if (ob === 'souche') {
    ajouter(etat.sac, 'bois', 4);
    ev.push({ type: 'gain', objet: 'bois', quantite: 4 });
  }
  return reussite(ev, ob === 'herbes' ? 'labour' : ob === 'caillou' ? 'pierre' : 'bois');
}

export function labourer(etat: EtatJeu, i: number): Resultat {
  const p = parcelle(etat, i);
  if (!p) return echec('Cette parcelle ne t’appartient pas encore.');
  if (p.obstacle) return nettoyer(etat, p);
  if (p.culture?.fletrie) {
    p.culture = null;
    return reussite([], 'labour');
  }
  const cibles = zone(i, etat.outils.houe)
    .map((j) => parcelle(etat, j))
    .filter((q): q is Parcelle => !!q && !q.obstacle && !q.labouree && !q.arroseur && !q.culture);
  if (cibles.length === 0) return echec(p.labouree ? 'Déjà labouré.' : 'Impossible de labourer ici.');
  const err = effort(etat, COUT_ENERGIE.labourer, DUREE.ferme);
  if (err) return echec(err);
  for (const q of cibles) {
    q.labouree = true;
    if (etat.meteo !== 'soleil') q.arrosee = true;
  }
  const ev: Evenement[] = [];
  signaler(etat, 'labour', ev, cibles.length);
  return reussite(ev, 'labour');
}

export function semer(etat: EtatJeu, i: number, graine: string): Resultat {
  const p = parcelle(etat, i);
  const id = cultureDeGraine(graine);
  if (!p || !id || !estCulture(id)) return echec('Impossible de semer ici.');
  if (!p.labouree || p.culture) return echec(p.culture ? 'Il y a déjà une culture.' : 'Laboure d’abord la terre.');
  const def = culture(id);
  if (def.saison !== saisonDu(etat.jour)) return echec(`${def.nom} ne pousse pas en cette saison.`);
  if (compter(etat.sac, graine) < 1) return echec('Tu n’as plus de ces graines.');
  const err = effort(etat, 0, DUREE.ferme);
  if (err) return echec(err);
  retirer(etat.sac, graine, 1);
  p.culture = { id, age: 0, sec: 0, engrais: false, fletrie: false };
  const ev: Evenement[] = [];
  signaler(etat, 'semis', ev);
  return reussite(ev, 'plante');
}

export function arroser(etat: EtatJeu, i: number): Resultat {
  if (!parcelle(etat, i)) return echec('Cette parcelle ne t’appartient pas encore.');
  const cibles = zone(i, etat.outils.arrosoir)
    .map((j) => parcelle(etat, j))
    .filter((q): q is Parcelle => !!q && q.labouree && !q.arrosee);
  if (cibles.length === 0) return echec('Rien à arroser ici.');
  const err = effort(etat, COUT_ENERGIE.arroser, DUREE.ferme);
  if (err) return echec(err);
  for (const q of cibles) q.arrosee = true;
  const ev: Evenement[] = [];
  if (cibles.some((q) => q.culture)) signaler(etat, 'arrosage', ev);
  return reussite(ev, 'eau');
}

function tirerQualite(etat: EtatJeu, engrais: boolean): Qualite {
  const { or, argent } = chancesQualite(niveauDe(etat.xp), engrais);
  const r = aleatoire(etat);
  return r < or ? 2 : r < or + argent ? 1 : 0;
}

export function recolter(etat: EtatJeu, i: number): Resultat {
  const p = parcelle(etat, i);
  const c = p?.culture;
  if (!p || !c) return echec('Rien à récolter.');
  if (c.fletrie) {
    p.culture = null;
    return reussite([{ type: 'message', texte: 'Tu arraches le plant flétri.' }], 'labour');
  }
  if (!estMure(c)) return echec('Ce n’est pas encore mûr.');
  const err = effort(etat, 0, DUREE.ferme);
  if (err) return echec(err);
  const def = culture(c.id);
  const qualite = tirerQualite(etat, c.engrais);
  ajouter(etat.sac, c.id, 1, qualite);
  etat.stats.recoltes++;
  const ev: Evenement[] = [{ type: 'gain', objet: c.id, quantite: 1, qualite }];
  gagnerXp(etat, Math.max(4, Math.round(objet(c.id).prix / 8)), ev);
  if (def.repousse) {
    c.age = joursRequis(c) - def.repousse;
  } else {
    p.culture = null;
  }
  signaler(etat, 'recolte', ev);
  return reussite(ev, 'recolte');
}

export function engraisser(etat: EtatJeu, i: number): Resultat {
  const p = parcelle(etat, i);
  const c = p?.culture;
  if (!c || c.fletrie) return echec('L’engrais se pose sur une culture.');
  if (c.engrais) return echec('Cette culture a déjà de l’engrais.');
  if (estMure(c)) return echec('Cette culture est déjà mûre.');
  if (!retirer(etat.sac, 'engrais', 1)) return echec('Tu n’as pas d’engrais.');
  c.engrais = true;
  return reussite([], 'plante');
}

export function poserArroseur(etat: EtatJeu, i: number): Resultat {
  const p = parcelle(etat, i);
  if (!p || p.obstacle || p.culture || p.arroseur) return echec('Pose l’arroseur sur une parcelle libre.');
  if (!retirer(etat.sac, 'arroseur', 1)) return echec('Tu n’as pas d’arroseur.');
  p.arroseur = true;
  p.labouree = false;
  p.arrosee = false;
  return reussite([], 'fabrique');
}

export function retirerArroseur(etat: EtatJeu, i: number): Resultat {
  const p = parcelle(etat, i);
  if (!p?.arroseur) return echec('Pas d’arroseur ici.');
  p.arroseur = false;
  ajouter(etat.sac, 'arroseur', 1);
  return reussite([], 'clic');
}

/** Action « main » contextuelle : fait la chose évidente sur la case touchée. */
export function agirAuto(etat: EtatJeu, i: number, graine: string | null): Resultat {
  const p = parcelle(etat, i);
  if (!p) return echec('Cette parcelle ne t’appartient pas encore.');
  if (p.arroseur) return echec('Un arroseur est posé ici.');
  if (p.obstacle) return labourer(etat, i);
  if (p.culture && (p.culture.fletrie || estMure(p.culture))) return recolter(etat, i);
  if (!p.labouree) return labourer(etat, i);
  if (!p.culture) {
    if (graine && compter(etat.sac, graine) > 0) return semer(etat, i, graine);
    return echec(graine ? 'Tu n’as plus de ces graines.' : 'Choisis des graines à semer.');
  }
  if (!p.arrosee) return arroser(etat, i);
  return echec('Cette culture pousse tranquillement.');
}
