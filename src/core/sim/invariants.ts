/**
 * Invariants de l'état de jeu : ce qui doit rester vrai après n'importe quelle action.
 * Utilisés par le bot dans les tests (une partie entière vérifiée action par action)
 * et par la validation des sauvegardes. Renvoie la liste des violations (vide = sain).
 */
import { MACHINES, MAX_MACHINES, RECETTES } from '../content/atelier';
import { ANIMAUX, EXTENSIONS, FORGE } from '../content/commerce';
import { estCulture } from '../content/cultures';
import { CHANTIERS } from '../content/moulin';
import { OBJECTIFS } from '../content/objectifs';
import { existe } from '../content/objets';
import { COTE_GRILLE, ENERGIE_MAX, HEURE_LIMITE, HEURE_REVEIL, type EtatJeu } from '../types';
import { dansZone } from './etat';
import { cle, decoder } from './inventaire';
import { AMITIE, MAX_COMMANDES } from './regles';

const entierPositif = (n: unknown): n is number => typeof n === 'number' && Number.isInteger(n) && n >= 0;

function verifierSac(nom: string, sac: Record<string, number>, v: string[]): void {
  for (const [k, n] of Object.entries(sac)) {
    const { id, qualite } = decoder(k);
    if (!existe(id)) v.push(`${nom} : objet inconnu « ${k} »`);
    if (cle(id, qualite) !== k) v.push(`${nom} : clé non canonique « ${k} »`);
    if (!entierPositif(n) || n === 0) v.push(`${nom} : quantité invalide ${k}=${n}`);
  }
}

export function violations(e: EtatJeu): string[] {
  const v: string[] = [];
  if (!entierPositif(e.pieces)) v.push(`pièces invalides : ${e.pieces}`);
  if (!entierPositif(e.jour)) v.push(`jour invalide : ${e.jour}`);
  if (!Number.isInteger(e.heure) || e.heure < HEURE_REVEIL || e.heure > HEURE_LIMITE) v.push(`heure invalide : ${e.heure}`);
  if (!Number.isInteger(e.energie) || e.energie < 0 || e.energie > ENERGIE_MAX) v.push(`énergie invalide : ${e.energie}`);
  if (!entierPositif(e.xp)) v.push(`xp invalide : ${e.xp}`);
  if (!entierPositif(e.objectif) || e.objectif > OBJECTIFS.length) v.push(`objectif invalide : ${e.objectif}`);
  verifierSac('sac', e.sac, v);
  verifierSac('caisse', e.caisse, v);

  if (e.parcelles.length !== COTE_GRILLE * COTE_GRILLE) v.push(`nombre de parcelles : ${e.parcelles.length}`);
  e.parcelles.forEach((p, i) => {
    const attendue = [0, 1, 2].some((palier) => palier <= e.extensions && dansZone(i, palier));
    if (p.debloquee !== attendue) v.push(`parcelle ${i} : déverrouillage incohérent avec ${e.extensions} extension(s)`);
    if (!p.debloquee && (p.culture || p.labouree || p.arroseur)) v.push(`parcelle ${i} verrouillée mais utilisée`);
    if (p.arroseur && (p.culture || p.labouree)) v.push(`parcelle ${i} : arroseur sur une culture`);
    if (p.obstacle && (p.culture || p.labouree)) v.push(`parcelle ${i} : obstacle sur une terre travaillée`);
    const c = p.culture;
    if (c) {
      if (!estCulture(c.id)) v.push(`parcelle ${i} : culture inconnue ${c.id}`);
      if (!entierPositif(c.age) || !entierPositif(c.sec)) v.push(`parcelle ${i} : âge ou sécheresse non entiers (${c.age}, ${c.sec})`);
      if (!p.labouree) v.push(`parcelle ${i} : culture sur une terre non labourée`);
    }
  });

  if (e.machines.length > MAX_MACHINES) v.push(`trop de machines : ${e.machines.length}`);
  e.machines.forEach((m, i) => {
    if (!entierPositif(m.jours)) v.push(`machine ${i} : jours invalides ${m.jours}`);
    if (m.entree && m.sortie) v.push(`machine ${i} : entrée et sortie à la fois`);
    if (m.entree && (m.type === 'ruche' || !MACHINES[m.type].produit(m.entree))) v.push(`machine ${i} : entrée refusée ${m.entree}`);
    if (m.sortie && !existe(m.sortie)) v.push(`machine ${i} : sortie inconnue ${m.sortie}`);
  });

  const idsAnimaux = new Set(e.animaux.map((a) => a.id));
  if (idsAnimaux.size !== e.animaux.length) v.push('identifiants d’animaux en double');
  for (const a of e.animaux) {
    if (a.id >= e.prochainAnimal) v.push(`animal ${a.id} ≥ prochainAnimal ${e.prochainAnimal}`);
    if (!Number.isInteger(a.affection) || a.affection < 0 || a.affection > 100) v.push(`affection invalide : ${a.affection}`);
  }
  for (const [type, def] of Object.entries(ANIMAUX)) {
    if (e.animaux.filter((a) => a.type === type).length > def.max) v.push(`trop de ${type}s`);
  }

  if (e.commandes.length > MAX_COMMANDES) v.push(`trop de commandes : ${e.commandes.length}`);
  const idsCommandes = new Set(e.commandes.map((c) => c.id));
  if (idsCommandes.size !== e.commandes.length) v.push('identifiants de commandes en double');
  for (const c of e.commandes) {
    if (c.id >= e.prochaineCommande) v.push(`commande ${c.id} ≥ prochaineCommande`);
    if (!existe(c.objet) || c.quantite < 1 || !entierPositif(c.recompense)) v.push(`commande ${c.id} invalide`);
  }

  for (const [id, r] of Object.entries(e.relations)) {
    if (!Number.isInteger(r.amitie) || r.amitie < 0 || r.amitie > AMITIE.max) v.push(`${id} : amitié invalide ${r.amitie}`);
    if (new Set(r.scenesVues).size !== r.scenesVues.length) v.push(`${id} : scène vue deux fois`);
  }

  for (const def of CHANTIERS) {
    const c = e.chantiers[def.id];
    if (!c) {
      v.push(`chantier manquant : ${def.id}`);
      continue;
    }
    let complet = true;
    for (const [b, total] of Object.entries(def.besoins)) {
      const n = c.livre[b] ?? 0;
      if (!entierPositif(n) || n > total) v.push(`chantier ${def.id} : livraison invalide ${b}=${n}`);
      if (n < total) complet = false;
    }
    if (c.fini !== complet) v.push(`chantier ${def.id} : « fini » incohérent`);
  }

  if (e.outils.arrosoir < 0 || e.outils.arrosoir > FORGE.arrosoir.length) v.push(`arrosoir invalide : ${e.outils.arrosoir}`);
  if (e.outils.houe < 0 || e.outils.houe > FORGE.houe.length) v.push(`houe invalide : ${e.outils.houe}`);
  if (!entierPositif(e.extensions) || e.extensions > EXTENSIONS.length) v.push(`extensions invalides : ${e.extensions}`);
  if (new Set(e.recettes).size !== e.recettes.length) v.push('recette en double');
  for (const r of e.recettes) if (!RECETTES.some((x) => x.id === r)) v.push(`recette inconnue : ${r}`);
  for (const [k, n] of Object.entries(e.stats)) if (!entierPositif(n)) v.push(`statistique ${k} invalide : ${n}`);
  return v;
}
