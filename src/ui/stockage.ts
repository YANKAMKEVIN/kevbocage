import type { Stockage } from '../core/save/sauvegarde';
import { stockageMemoire } from '../core/save/sauvegarde';

/** localStorage si disponible ; sinon (navigation privée stricte, iframe, cookies bloqués) la mémoire, sans persistance. */
export function stockageNavigateur(): { stockage: Stockage; persistant: boolean } {
  try {
    const cle = '__kevbocage_test__';
    localStorage.setItem(cle, '1');
    localStorage.removeItem(cle);
    return { stockage: localStorage, persistant: true };
  } catch {
    return { stockage: stockageMemoire(), persistant: false };
  }
}
