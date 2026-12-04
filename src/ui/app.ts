import { charger, ecrire, sauvegardeNeuve, type Sauvegarde, type Stockage } from '../core/save/sauvegarde';
import { jouer, type Action, type Lieu } from '../core/sim/actions';
import { nouvellePartie } from '../core/sim/etat';
import type { EtatJeu, Evenement, Resultat } from '../core/types';
import { audio } from './audio';
import { h, vibrer } from './dom';
import { zoneUtile } from './zone';

/** Dimensions logiques de la scène (portrait), mise à l'échelle sur tout écran. */
export const LARGEUR = 720;
export const HAUTEUR = 1280;
/**
 * Partie en paysage : le lieu à gauche (720 × 720), le bandeau, les outils et les lieux dans une colonne à droite.
 * La scène s'élargit avec l'écran (jusqu'à 1440) : la colonne garde des lieux d'au moins 44 px au doigt.
 */
export const HAUTEUR_PAYSAGE = 720;
export const LARGEUR_PAYSAGE_MAX = 1440;
/** Téléphones récents couchés (19,5:9 et plus) : en dessous, la colonne de droite serait trop étroite pour sept lieux. */
export const SEUIL_PAYSAGE = 1.9;

/** Largeur de la scène en paysage pour ce rapport largeur / hauteur. */
export function largeurPaysage(rapport: number): number {
  return Math.min(LARGEUR_PAYSAGE_MAX, Math.round(HAUTEUR_PAYSAGE * rapport));
}

/**
 * La scène passe-t-elle en paysage dans cette zone utile ? La partie (lieu à gauche, outils à droite) et l'écran
 * titre (planche illustrée à gauche, sachet et étiquettes à droite) ; la fête finale reste en colonne.
 */
export function enPaysage(ecran: Route['ecran'], largeur: number, hauteur: number): boolean {
  return (ecran === 'jeu' || ecran === 'titre') && hauteur > 0 && largeur / hauteur >= SEUIL_PAYSAGE;
}

export type Route = { ecran: 'titre' } | { ecran: 'jeu'; lieu: Lieu } | { ecran: 'fin' } | { ecran: 'reglages'; retour: Route };

export interface Ecran {
  readonly el: HTMLElement;
  maj?(): void;
  evenements?(ev: Evenement[]): void;
  detruire?(): void;
}

export type FabriqueEcran = (app: App, route: Route) => Ecran;

export class App {
  sauvegarde: Sauvegarde;
  readonly scene: HTMLElement;
  /** Fond de la fenêtre ; son padding suit l'encoche et la barre d'accueil des iPhone. */
  readonly cadre: HTMLElement;
  readonly calqueModale: HTMLElement;
  readonly calqueToasts: HTMLElement;
  private courant: Ecran | null = null;
  readonly routeur: Partial<Record<Route['ecran'], FabriqueEcran>> = {};
  route: Route = { ecran: 'titre' };
  /** Écouteurs d'événements de simulation (effets visuels, scènes, etc.). */
  private ecouteurs = new Set<(ev: Evenement[], r: Resultat) => void>();

  constructor(racine: HTMLElement, private readonly stockage: Stockage) {
    this.sauvegarde = charger(stockage).sauvegarde;
    this.appliquerReglages();
    this.scene = h('div', { class: 'scene', id: 'scene' });
    this.calqueModale = h('div', { class: 'calque-modale' });
    this.calqueToasts = h('div', { class: 'calque-toasts', 'aria-live': 'polite' });
    this.scene.append(this.calqueModale, this.calqueToasts);
    this.cadre = h('div', { class: 'cadre' }, this.scene);
    racine.append(this.cadre);
    this.ajuster();
    // Un redimensionnement (rotation, barre d'adresse mobile) émet des rafales d'événements : un calcul par image suffit.
    let ajustementPrevu = false;
    window.addEventListener('resize', () => {
      if (ajustementPrevu) return;
      ajustementPrevu = true;
      requestAnimationFrame(() => {
        ajustementPrevu = false;
        this.ajuster();
      });
    });
    document.addEventListener('visibilitychange', () => this.veille(document.hidden));
    window.addEventListener('pagehide', () => this.sauver());
    const deverrouiller = (): void => audio.deverrouiller();
    window.addEventListener('pointerdown', deverrouiller, { once: false, passive: true });
    window.addEventListener('keydown', deverrouiller, { passive: true });
  }

  /** Arrière-plan (onglet caché, appli derrière) : son coupé, animations figées, partie enregistrée. */
  veille(cachee: boolean): void {
    audio.suspendre(cachee);
    document.documentElement.classList.toggle('onglet-cache', cachee);
    if (cachee) this.sauver();
  }

  get etat(): EtatJeu {
    if (!this.sauvegarde.partie) this.sauvegarde.partie = nouvellePartie(Date.now() & 0x7fffffff);
    return this.sauvegarde.partie;
  }

  /** Mise à l'échelle letterbox, aucune barre de défilement. */
  ajuster(): void {
    // Sur les téléphones très allongés, la scène s'allonge (jusqu'à 1560) au lieu d'afficher des bandes.
    // Zone utile : la fenêtre moins l'encoche et la barre d'accueil des iPhone (env(safe-area-inset-*) sur .cadre).
    const { largeur, hauteur: haut } = zoneUtile(this.cadre);
    const paysage = enPaysage(this.route.ecran, largeur, haut);
    this.cadre.classList.toggle('paysage', paysage);
    if (paysage) {
      const l = largeurPaysage(largeur / haut);
      document.documentElement.style.setProperty('--largeur', `${l}px`);
      document.documentElement.style.setProperty('--echelle', String(Math.min(largeur / l, haut / HAUTEUR_PAYSAGE)));
      document.documentElement.style.setProperty('--hauteur', `${HAUTEUR_PAYSAGE}px`);
      document.documentElement.style.setProperty('--marge-haute', '0px');
      return;
    }
    const hauteur = Math.round(Math.min(1560, Math.max(HAUTEUR, (LARGEUR * haut) / largeur)));
    const echelle = Math.min(largeur / LARGEUR, haut / hauteur);
    document.documentElement.style.setProperty('--echelle', String(echelle));
    document.documentElement.style.setProperty('--hauteur', `${hauteur}px`);
    document.documentElement.style.setProperty('--marge-haute', `${Math.round((hauteur - HAUTEUR) / 2)}px`);
  }

  /** Appelé une seule fois si l'écriture échoue (stockage plein, refusé ou absent). */
  surEchecSauvegarde: (() => void) | null = null;
  private echecSignale = false;

  sauver(): boolean {
    const ok = ecrire(this.stockage, this.sauvegarde);
    if (!ok && !this.echecSignale) {
      this.echecSignale = true;
      this.surEchecSauvegarde?.();
    }
    return ok;
  }

  modifierReglages(m: Partial<Sauvegarde['reglages']>): void {
    this.sauvegarde.reglages = { ...this.sauvegarde.reglages, ...m };
    this.appliquerReglages();
    this.sauver();
  }

  private appliquerReglages(): void {
    audio.sons = this.sauvegarde.reglages.sons;
    audio.musique = this.sauvegarde.reglages.musique;
  }

  nouvellePartie(): void {
    const reglages = this.sauvegarde.reglages;
    // Le premier geste guidé ne revient pas : qui a déjà joué recommence sans la main fantôme.
    this.sauvegarde = { ...sauvegardeNeuve(), reglages, guideFait: this.sauvegarde.guideFait, partie: nouvellePartie(Date.now() & 0x7fffffff) };
    this.sauver();
  }

  /** Premier geste fait : la main fantôme disparaît pour de bon (drapeau enregistré). */
  terminerGuide(): void {
    if (this.sauvegarde.guideFait) return;
    this.sauvegarde.guideFait = true;
    this.sauver();
    this.courant?.maj?.();
  }

  remplacer(s: Sauvegarde): void {
    this.sauvegarde = s;
    this.appliquerReglages();
    this.sauver();
  }

  ecouter(fn: (ev: Evenement[], r: Resultat) => void): () => void {
    this.ecouteurs.add(fn);
    return () => this.ecouteurs.delete(fn);
  }

  /** Joue une action de simulation, puis sons, vibrations, sauvegarde et mise à jour de l'écran. */
  agir(a: Action): Resultat {
    const r = jouer(this.etat, a);
    for (const e of r.evenements) if (e.type === 'son') audio.jouer(e.nom);
    if (!r.ok && this.sauvegarde.reglages.vibrations) vibrer(30);
    for (const fn of this.ecouteurs) fn(r.evenements, r);
    if (r.ok && (a.type === 'dormir' || a.type === 'voyager' || r.evenements.some((e) => e.type !== 'son'))) this.sauver();
    else if (r.ok) this.sauverPlusTard();
    this.courant?.maj?.();
    return r;
  }

  private minuteurSauvegarde: number | null = null;
  private sauverPlusTard(): void {
    if (this.minuteurSauvegarde !== null) return;
    this.minuteurSauvegarde = window.setTimeout(() => {
      this.minuteurSauvegarde = null;
      this.sauver();
    }, 1500);
  }

  rafraichir(): void {
    this.courant?.maj?.();
  }

  aller(route: Route): void {
    const fabrique = this.routeur[route.ecran];
    if (!fabrique) throw new Error(`Écran inconnu : ${route.ecran}`);
    const ancien = this.courant;
    this.route = route;
    this.ajuster();
    const nouveau = fabrique(this, route);
    nouveau.el.classList.add('ecran', 'entree');
    nouveau.el.dataset['ecran'] = route.ecran;
    this.scene.insertBefore(nouveau.el, this.calqueModale);
    this.courant = nouveau;
    requestAnimationFrame(() => requestAnimationFrame(() => nouveau.el.classList.remove('entree')));
    if (ancien) {
      ancien.detruire?.();
      ancien.el.classList.add('sortie');
      window.setTimeout(() => ancien.el.remove(), 320);
    }
  }
}
