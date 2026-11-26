import { entre } from '../rng';
import type { EtatJeu, Evenement, Resultat } from '../types';
import { saisonDu } from './calendrier';
import { echec, effort, reussite } from './commun';
import { ajouter } from './inventaire';
import { signaler } from './progression';
import { COUT_ENERGIE, DUREE, MAX_CUEILLETTES } from './regles';
import { cueilletteDe } from './temps';

export type ActionForet = 'bois' | 'pierre' | 'cueillette' | 'faucher';

export function agirForet(etat: EtatJeu, action: ActionForet): Resultat {
  if (action === 'cueillette' && etat.cueillettesDuJour >= MAX_CUEILLETTES) return echec('Tu as déjà tout cueilli aujourd’hui. Reviens demain !');
  const cout = action === 'faucher' ? COUT_ENERGIE.faucher : COUT_ENERGIE[action];
  if (action === 'faucher' && saisonDu(etat.jour) === 'hiver') return echec('L’herbe dort sous la neige en hiver.');
  const err = effort(etat, cout, DUREE.foret);
  if (err) return echec(err);
  const ev: Evenement[] = [];
  let id: string;
  let n: number;
  switch (action) {
    case 'bois':
      id = 'bois';
      n = entre(etat, 3, 5);
      break;
    case 'pierre':
      id = 'pierre';
      n = entre(etat, 3, 4);
      break;
    case 'faucher':
      id = 'foin';
      n = entre(etat, 2, 3);
      break;
    default:
      id = cueilletteDe(saisonDu(etat.jour));
      n = entre(etat, 1, 2);
      etat.cueillettesDuJour++;
  }
  ajouter(etat.sac, id, n);
  ev.push({ type: 'gain', objet: id, quantite: n });
  if (id === 'bois') signaler(etat, 'bois', ev, n);
  return reussite(ev, id === 'pierre' ? 'pierre' : id === 'bois' ? 'bois' : 'recolte');
}
