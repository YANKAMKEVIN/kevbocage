import { Bot } from '../core/bot/bot';
import type { Action, Lieu } from '../core/sim/actions';
import type { EtatJeu } from '../core/types';
import type { App } from './app';
import { audio } from './audio';

/** Crochets de test exposés sur window (parcours Playwright, débogage). */
export interface Crochets {
  etat(): EtatJeu;
  agir(a: Action): boolean;
  /** Le bot joue n journées complètes via la simulation, puis l'écran est rafraîchi. */
  jouerJours(n: number): number;
  jouerJusquAuFestin(): number;
  route(): string;
  aller(lieu: Lieu): void;
  /** Le séquenceur de musique tourne-t-il ? (doit s'arrêter quand l'onglet est caché) */
  musiqueEnCours(): boolean;
}

declare global {
  interface Window {
    __kevbocage?: Crochets;
  }
}

export function exposerCrochets(app: App): void {
  window.__kevbocage = {
    etat: () => app.etat,
    agir: (a) => app.agir(a).ok,
    jouerJours: (n) => {
      const bot = new Bot(app.etat);
      for (let i = 0; i < n && !app.etat.festinVu; i++) bot.journee();
      app.sauver();
      app.rafraichir();
      return app.etat.jour;
    },
    jouerJusquAuFestin: () => {
      const bot = new Bot(app.etat);
      // Le dernier jour est joué sans dormir : l'interface s'en charge pour déclencher la fin.
      while (!app.etat.festinVu && app.etat.jour < 200) {
        const copie = structuredClone(app.etat);
        bot.journee();
        if (app.etat.festinVu) {
          // On rejoue ce dernier jour sans dormir : l'interface déclenchera la fête.
          Object.assign(app.etat, copie);
          new Bot(app.etat).journee(false);
          break;
        }
      }
      app.sauver();
      app.rafraichir();
      return app.etat.jour;
    },
    route: () => (app.route.ecran === 'jeu' ? `jeu:${app.route.lieu}` : app.route.ecran),
    aller: (lieu) => app.aller({ ecran: 'jeu', lieu }),
    musiqueEnCours: () => audio.musiqueEnCours,
  };
}
