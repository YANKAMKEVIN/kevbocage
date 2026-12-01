/**
 * Éloges : ce que le jeu dit quand une journée se termine bien (bilan du matin), quand un objectif tombe,
 * et quand la nuit s'est mal passée. Module pur, sans DOM.
 * Chaque fiche liste ses éléments dans l'ordre d'arrivée à l'écran ; la prochaine récompense vient toujours en dernier.
 */
import { CHANTIERS } from '../content/moulin';
import { OBJECTIFS, type DefObjectif } from '../content/objectifs';
import { objet } from '../content/objets';
import { formatDate } from '../sim/calendrier';
import { estMure } from '../sim/ferme';
import { niveauDe, SEUILS_NIVEAU } from '../sim/regles';
import type { EtatJeu, Meteo } from '../types';

/** Titres du matin après une bonne nuit : ils changent d'un jour à l'autre. */
export const TITRES_MATIN = [
  'Belle journée !',
  'Le coq a chanté !',
  'Debout, le bocage !',
  'Quel beau matin !',
  'La rosée brille !',
  'En pleine forme !',
  'Le vent se lève !',
  'Bonjour, Clos-Fleuri !',
] as const;

/** Mots de Biscotte quand un objectif est atteint. */
export const BRAVOS = ['Bravo !', 'Bien joué !', 'Joli travail !', 'Miaou, parfait !', 'Quelle main verte !', 'Formidable !'] as const;

export const TITRE_NUIT_DEHORS = 'Nuit à la belle étoile';

/** Délai entre deux éléments qui arrivent en file sur une fiche (ms) ; la feuille de style lit `--i * 0.3s`. */
export const PAS_FILE_MS = 300;

export interface Nuit {
  /** Pièces versées pendant la nuit (caisse d'expédition). */
  gain: number;
  /** Le joueur a veillé après 2 h et s'est endormi dehors. */
  evanoui: boolean;
  /** Messages de la nuit (saison, anniversaire…), sans celui de l'évanouissement. */
  messages: readonly string[];
}

export type GenreLigne = 'date' | 'performance' | 'meteo' | 'ventes' | 'message' | 'raison' | 'recompense';

export interface LigneBilan {
  genre: GenreLigne;
  texte: string;
  /** Image d'interface à montrer devant le texte. */
  icone?: string;
}

export interface FicheBilan {
  reussi: boolean;
  titre: string;
  /** Dans l'ordre d'arrivée : la prochaine récompense est la dernière. */
  lignes: LigneBilan[];
  /** Relance en un toucher. */
  bouton: string;
}

const pluriel = (n: number, un: string, plusieurs: string): string => `${n} ${n > 1 ? plusieurs : un}`;
const nombre = (n: number): string => n.toLocaleString('fr-FR');

export function titreDuMatin(etat: EtatJeu, nuit: Nuit): string {
  if (nuit.evanoui) return TITRE_NUIT_DEHORS;
  return TITRES_MATIN[Math.abs(etat.jour * 3 + nuit.gain) % TITRES_MATIN.length] as string;
}

/** Une phrase qui nomme ce que le joueur a accompli (ou ce qui l'attend ce matin). */
export function phrasePerformance(etat: EtatJeu, nuit: Nuit): string {
  const mures = etat.parcelles.filter((p) => p.culture && !p.culture.fletrie && estMure(p.culture)).length;
  const pousses = etat.parcelles.filter((p) => p.culture && !p.culture.fletrie && !estMure(p.culture)).length;
  const fletries = etat.parcelles.filter((p) => p.culture?.fletrie).length;
  if (nuit.gain > 0 && mures > 0) return `${nombre(nuit.gain)} pièces gagnées cette nuit, et ${pluriel(mures, 'culture prête', 'cultures prêtes')} à récolter.`;
  if (nuit.gain > 0) return `Ta caisse a rapporté ${nombre(nuit.gain)} pièces cette nuit.`;
  if (mures > 0) return `${pluriel(mures, 'culture est prête', 'cultures sont prêtes')} à récolter ce matin.`;
  if (pousses > 0) return `${pluriel(pousses, 'semis a grandi', 'semis ont grandi')} pendant la nuit.`;
  if (fletries > 0) return `${pluriel(fletries, 'culture a flétri', 'cultures ont flétri')} : laboure pour repartir.`;
  return 'Le champ est libre : laboure, sème, arrose.';
}

const METEO_DU_MATIN: Record<Meteo, string> = {
  soleil: 'Beau temps : pense à arroser.',
  pluie: 'Il pleut : les cultures sont arrosées.',
  orage: 'Orage : la pluie arrose tout.',
  neige: 'Il neige : la terre reste humide.',
};

export function texteRecompense(o: DefObjectif): string {
  const r = o.recompense;
  const parts: string[] = [];
  if (r.pieces) parts.push(`${nombre(r.pieces)} pièces`);
  if (r.objet) parts.push(`${r.quantite ?? 1} × ${objet(r.objet).nom}`);
  return parts.join(' et ');
}

/** Ce qui attend le joueur : objectif en cours et sa récompense, sinon le chantier ouvert, sinon le niveau suivant. */
export function prochaineRecompense(etat: EtatJeu): string {
  const obj = OBJECTIFS[etat.objectif];
  if (obj) return `Objectif : ${obj.texte} À gagner : ${texteRecompense(obj)}.`;
  const chantier = CHANTIERS.find((c) => !etat.chantiers[c.id]?.fini);
  if (chantier) return `Prochain chantier du moulin : ${chantier.nom}. ${chantier.recompense}`;
  const niveau = niveauDe(etat.xp);
  const seuil = SEUILS_NIVEAU[niveau];
  if (seuil !== undefined) return `Encore ${nombre(seuil - etat.xp)} XP avant le niveau de fermier ${niveau + 1}.`;
  return 'Le moulin tourne et la ferme est à toi : une nouvelle saison t’attend.';
}

/** Fiche du matin : titre, date, performance, météo, ventes, messages, puis la prochaine récompense en dernier. */
export function bilanDuMatin(etat: EtatJeu, nuit: Nuit): FicheBilan {
  const lignes: LigneBilan[] = [{ genre: 'date', texte: formatDate(etat.jour) }];
  if (nuit.evanoui) {
    lignes.push({ genre: 'raison', icone: 'energie', texte: `Il était plus de 2 h : tu t’es endormi·e dehors. Biscotte t’a ramené·e, il te reste ${etat.energie} d’énergie.` });
  } else {
    lignes.push({ genre: 'performance', icone: 'panier', texte: phrasePerformance(etat, nuit) });
  }
  lignes.push({ genre: 'meteo', icone: etat.meteo, texte: METEO_DU_MATIN[etat.meteo] });
  lignes.push({ genre: 'ventes', icone: 'piece', texte: nuit.gain > 0 ? `Ventes de la nuit : +${nombre(nuit.gain)} pièces` : 'Rien n’a été vendu cette nuit.' });
  for (const m of nuit.messages) lignes.push({ genre: 'message', texte: m });
  lignes.push({ genre: 'recompense', icone: 'biscotte', texte: nuit.evanoui ? `Couche-toi avant 2 h pour garder toute ton énergie. ${prochaineRecompense(etat)}` : prochaineRecompense(etat) });
  return { reussi: !nuit.evanoui, titre: titreDuMatin(etat, nuit), lignes, bouton: nuit.evanoui ? 'On repart !' : 'Au travail !' };
}

/** Bulle d'objectif atteint : un bravo qui varie, ce qui a été fait, puis la suite et sa récompense en dernier. */
export function elogeObjectif(index: number): string {
  const fait = OBJECTIFS[index];
  const suivant = OBJECTIFS[index + 1];
  const bravo = BRAVOS[Math.abs(index) % BRAVOS.length] as string;
  const suite = suivant ? ` Ensuite : ${suivant.texte} (${texteRecompense(suivant)})` : ' Tous les objectifs sont atteints !';
  return `${bravo} Objectif accompli : ${fait?.texte ?? ''}${suite}`;
}

/** Fête finale : les lignes arrivent en file, la suite du jeu en dernier. */
export function lignesDeFete(etat: EtatJeu): LigneBilan[] {
  const s = etat.stats;
  return [
    { genre: 'performance', texte: `Moulin restauré le ${formatDate(etat.jour)} : ${pluriel(s.recoltes, 'récolte', 'récoltes')}, ${nombre(s.piecesGagnees)} pièces gagnées, ${pluriel(s.cadeaux, 'cadeau offert', 'cadeaux offerts')}.` },
    { genre: 'recompense', texte: 'Le vent est revenu sur le bocage : la ferme reste à toi, saison après saison.' },
  ];
}
