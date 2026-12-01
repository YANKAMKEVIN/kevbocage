import { MACHINES } from '../content/atelier';
import { culture } from '../content/cultures';
import { villageois, VILLAGEOIS } from '../content/villageois';
import { aleatoire, choisir, entre } from '../rng';
import { ENERGIE_MAX, HEURE_LIMITE, HEURE_REVEIL, type EtatJeu, type Evenement, type Meteo, type Resultat, type Saison } from '../types';
import { saisonDu } from './calendrier';
import { gagnerPieces } from './commun';
import { culturesDeSaison } from '../content/cultures';
import { objet, prixVente } from '../content/objets';
import { decoder } from './inventaire';
import { signaler } from './progression';
import { joursRequis, voisins } from './ferme';
import { MAX_COMMANDES, NUITS_AVANT_FLETRIR, PROBA_METEO } from './regles';

export function tirerMeteo(etat: EtatJeu, s: Saison): Meteo {
  const p = PROBA_METEO[s];
  const r = aleatoire(etat);
  let cumul = 0;
  for (const m of ['soleil', 'pluie', 'orage', 'neige'] as const) {
    cumul += p[m];
    if (r < cumul) return m;
  }
  return 'soleil';
}

/** Valeur de la caisse d'expédition (payée pendant la nuit). */
export function valeurCaisse(caisse: Record<string, number>): number {
  return Object.entries(caisse).reduce((t, [k, n]) => {
    const { id, qualite } = decoder(k);
    return t + prixVente(id, qualite) * n;
  }, 0);
}

const CUEILLETTE: Record<Saison, string> = { printemps: 'morille', ete: 'mure', automne: 'noisette', hiver: 'houx' };
export const cueilletteDe = (s: Saison): string => CUEILLETTE[s];

function genererCommande(etat: EtatJeu): void {
  const s = saisonDu(etat.jour);
  const candidats = [...culturesDeSaison(s).map((c) => c.id), cueilletteDe(s), 'bois', 'pierre'];
  if (etat.animaux.some((a) => a.type === 'poule')) candidats.push('oeuf');
  if (etat.animaux.some((a) => a.type === 'vache')) candidats.push('lait');
  const id = choisir(etat, candidats);
  const prix = objet(id).prix;
  const quantite = id === 'bois' || id === 'pierre' ? entre(etat, 10, 20) : prix >= 150 ? 1 : entre(etat, 2, prix >= 60 ? 3 : 5);
  const recompense = Math.round((prix * quantite * 2 + 60) / 10) * 10;
  const villageoisId = choisir(etat, VILLAGEOIS).id;
  etat.commandes.push({ id: etat.prochaineCommande++, villageois: villageoisId, objet: id, quantite, recompense, expire: etat.jour + 3 });
}

/** Message de la nuit quand le joueur a veillé au-delà de l'heure limite (repris par le bilan du matin). */
export const MESSAGE_EVANOUI = 'Biscotte t’a retrouvé·e endormi·e dehors et t’a ramené·e au lit…';

/** Passe la nuit : vente, croissance, météo, machines, animaux, commandes. */
export function dormir(etat: EtatJeu): Resultat {
  const ev: Evenement[] = [{ type: 'son', nom: 'dodo' }];
  const evanoui = etat.heure >= HEURE_LIMITE;
  const vente = valeurCaisse(etat.caisse);
  etat.caisse = {};
  gagnerPieces(etat, vente, ev);
  const ancienneSaison = saisonDu(etat.jour);
  etat.jour++;
  const saison = saisonDu(etat.jour);
  const ventFavorable = etat.chantiers['ailes']?.fini ?? false;

  // Croissance (l'eau d'hier compte), puis changement de saison.
  for (const p of etat.parcelles) {
    const c = p.culture;
    if (c && !c.fletrie) {
      if (p.arrosee) {
        c.sec = 0;
        if (c.age < joursRequis(c)) c.age += ventFavorable && aleatoire(etat) < 0.15 ? 2 : 1;
      } else if (++c.sec >= NUITS_AVANT_FLETRIR) {
        c.fletrie = true;
      }
      if (saison !== ancienneSaison && culture(c.id).saison !== saison) c.fletrie = true;
    }
    p.arrosee = false;
  }
  if (saison !== ancienneSaison) ev.push({ type: 'message', texte: `Une nouvelle saison commence. Les cultures hors saison ont flétri.` });

  etat.meteo = etat.meteoDemain;
  etat.meteoDemain = tirerMeteo(etat, saisonDu(etat.jour + 1));
  if (etat.meteo !== 'soleil') for (const p of etat.parcelles) if (p.labouree) p.arrosee = true;
  etat.parcelles.forEach((p, i) => {
    if (!p.arroseur) return;
    for (const j of voisins(i)) {
      const q = etat.parcelles[j];
      if (q?.debloquee && q.labouree) q.arrosee = true;
    }
  });

  // Machines
  for (const m of etat.machines) {
    if (m.type === 'ruche') {
      if (saison === 'hiver' || m.sortie) continue;
      if (--m.jours <= 0) {
        m.sortie = 'miel';
        m.jours = MACHINES.ruche.duree;
      }
    } else if (m.entree && !m.sortie && --m.jours <= 0) {
      m.sortie = MACHINES[m.type].produit(m.entree);
      m.entree = null;
      m.jours = 0;
    }
  }

  // Animaux
  for (const a of etat.animaux) {
    if (a.nourri) a.produitPret = true;
    else a.affection = Math.max(0, a.affection - 10);
    a.nourri = false;
    a.caresse = false;
  }

  // Village
  for (const r of Object.values(etat.relations)) {
    r.parleAujourdhui = false;
    r.cadeauAujourdhui = false;
  }
  etat.commandes = etat.commandes.filter((c) => c.expire >= etat.jour);
  if (etat.commandes.length < MAX_COMMANDES && (etat.commandes.length === 0 || aleatoire(etat) < 0.6)) genererCommande(etat);

  const anniversaire = VILLAGEOIS.find((v) => v.anniversaire.saison === saison && v.anniversaire.jour === (etat.jour % 12) + 1);
  if (anniversaire) ev.push({ type: 'message', texte: `C’est l’anniversaire de ${villageois(anniversaire.id).nom} aujourd’hui !` });

  etat.cueillettesDuJour = 0;
  etat.heure = HEURE_REVEIL;
  etat.energie = evanoui ? Math.round(ENERGIE_MAX * 0.6) : ENERGIE_MAX;
  if (evanoui) ev.push({ type: 'message', texte: MESSAGE_EVANOUI });

  if (!etat.festinVu && Object.values(etat.chantiers).every((c) => c.fini)) {
    etat.festinVu = true;
    ev.push({ type: 'festin' }, { type: 'son', nom: 'fanfare' });
  }
  signaler(etat, 'dormir', ev);
  return { ok: true, evenements: ev };
}

