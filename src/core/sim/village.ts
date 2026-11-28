import { OUVERTURE } from '../content/commerce';
import { existe, objet } from '../content/objets';
import { PALIERS_SCENES, villageois } from '../content/villageois';
import { choisir } from '../rng';
import type { EtatJeu, Evenement, Resultat } from '../types';
import { saisonDu, jourDansSaison } from './calendrier';
import { echec, effort, gagnerPieces, reussite } from './commun';
import { ajouter, compter, decoder, retirer, retirerCle } from './inventaire';
import { signaler } from './progression';
import { AMITIE, DUREE } from './regles';

export function villageOuvert(etat: EtatJeu): boolean {
  return etat.heure >= OUVERTURE.village[0] && etat.heure < OUVERTURE.village[1];
}

export const coeurs = (amitie: number): number => Math.floor(amitie / 100);

function changerAmitie(etat: EtatJeu, id: string, delta: number, ev: Evenement[]): void {
  const r = etat.relations[id];
  if (!r) return;
  r.amitie = Math.max(0, Math.min(AMITIE.max, r.amitie + delta));
  // Scènes de cœur : une seule par interaction, dans l'ordre.
  const palier = PALIERS_SCENES.find((p) => coeurs(r.amitie) >= p && !r.scenesVues.includes(p));
  if (palier !== undefined) {
    r.scenesVues.push(palier);
    const rec = villageois(id).scenes[palier]?.recompense;
    if (rec?.objet) {
      ajouter(etat.sac, rec.objet, rec.quantite ?? 1);
      ev.push({ type: 'gain', objet: rec.objet, quantite: rec.quantite ?? 1 });
    }
    if (rec?.recette && !etat.recettes.includes(rec.recette)) etat.recettes.push(rec.recette);
    if (rec?.pieces) gagnerPieces(etat, rec.pieces, ev);
    ev.push({ type: 'scene', villageois: id, palier });
  }
}

export function estAnniversaire(etat: EtatJeu, id: string): boolean {
  const a = villageois(id).anniversaire;
  return a.saison === saisonDu(etat.jour) && a.jour === jourDansSaison(etat.jour);
}

export function parler(etat: EtatJeu, id: string): Resultat {
  const r = etat.relations[id];
  if (!r) return echec('Personne ici.');
  if (!villageOuvert(etat)) return echec('Tout le monde dort au village.');
  const v = villageois(id);
  const ev: Evenement[] = [];
  if (!r.parleAujourdhui) {
    const err = effort(etat, 0, DUREE.parler);
    if (err) return echec(err);
    r.parleAujourdhui = true;
    changerAmitie(etat, id, AMITIE.parler, ev);
    signaler(etat, 'parler', ev);
  }
  const replique = estAnniversaire(etat, id) ? 'C’est mon anniversaire aujourd’hui ! Tu y as pensé ?' : choisir(etat, v.repliques);
  ev.unshift({ type: 'message', texte: `${v.nom} : « ${replique} »` });
  return reussite(ev, 'clic');
}

export type Gout = 'aime' | 'apprecie' | 'neutre' | 'deteste';

export function gout(id: string, objetId: string): Gout {
  const v = villageois(id);
  if (v.aime.includes(objetId)) return 'aime';
  if (v.apprecie.includes(objetId)) return 'apprecie';
  if (v.deteste.includes(objetId)) return 'deteste';
  return 'neutre';
}

const REACTION: Record<Gout, string> = {
  aime: 'Oh ! C’est exactement ce que j’adore. Merci du fond du cœur !',
  apprecie: 'Comme c’est gentil, merci beaucoup !',
  neutre: 'Merci, c’est une attention touchante.',
  deteste: 'Euh… merci. Je… vais le ranger quelque part.',
};

export function offrir(etat: EtatJeu, id: string, k: string): Resultat {
  const r = etat.relations[id];
  if (!r) return echec('Personne ici.');
  if (!villageOuvert(etat)) return echec('Tout le monde dort au village.');
  if (r.cadeauAujourdhui) return echec('Tu as déjà offert un cadeau aujourd’hui à cette personne.');
  const { id: objetId, qualite } = decoder(k);
  if (!existe(objetId)) return echec('Tu ne l’as pas dans ton sac.');
  const o = objet(objetId);
  if (o.categorie === 'machine' || o.categorie === 'outil') return echec('Garde plutôt ça pour ta ferme.');
  if (!retirerCle(etat.sac, k, 1)) return echec('Tu ne l’as pas dans ton sac.');
  effort(etat, 0, DUREE.cadeau);
  r.cadeauAujourdhui = true;
  etat.stats.cadeaux++;
  const g = gout(id, objetId);
  let delta = AMITIE[g] + (g === 'aime' || g === 'apprecie' ? 10 * qualite : 0);
  if (estAnniversaire(etat, id)) delta *= AMITIE.anniversaire;
  const ev: Evenement[] = [{ type: 'message', texte: `${villageois(id).nom} : « ${REACTION[g]} »` }];
  changerAmitie(etat, id, delta, ev);
  return reussite(ev, g === 'deteste' ? 'erreur' : 'cadeau');
}

export function livrerCommande(etat: EtatJeu, commandeId: number): Resultat {
  const c = etat.commandes.find((x) => x.id === commandeId);
  if (!c) return echec('Cette commande n’existe plus.');
  if (compter(etat.sac, c.objet) < c.quantite) return echec(`Il te faut ${c.quantite} × ${objet(c.objet).nom}.`);
  retirer(etat.sac, c.objet, c.quantite);
  etat.commandes = etat.commandes.filter((x) => x.id !== commandeId);
  etat.stats.commandes++;
  const ev: Evenement[] = [{ type: 'message', texte: `${villageois(c.villageois).nom} te remercie chaleureusement !` }];
  gagnerPieces(etat, c.recompense, ev);
  changerAmitie(etat, c.villageois, AMITIE.commande, ev);
  return reussite(ev, 'pieces');
}
