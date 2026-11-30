/**
 * Focus clavier : fenêtres empilées (modales, dialogues) qui gardent le focus pour elles,
 * Échap pour fermer, retour du focus sur le bouton d'origine, et focus conservé quand
 * une liste de boutons est reconstruite (nourrir, fabriquer, déposer…).
 */

const SELECTEUR = 'button:not([disabled]), a[href], input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** Éléments atteignables au clavier dans un conteneur, dans l'ordre du document. */
export function focusables(racine: HTMLElement): HTMLElement[] {
  return Array.from(racine.querySelectorAll<HTMLElement>(SELECTEUR)).filter((el) => el.getClientRects().length > 0 && !el.closest('.cache'));
}

interface Calque {
  readonly el: HTMLElement;
  readonly echap: (() => void) | null;
  readonly retour: HTMLElement | null;
}

const pile: Calque[] = [];
let installe = false;

function sommet(): Calque | undefined {
  return pile[pile.length - 1];
}

function surTouche(e: KeyboardEvent): void {
  const c = sommet();
  if (!c) return;
  const actif = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  const dedans = !!actif && c.el.contains(actif);
  if (e.key === 'Tab') {
    const liste = focusables(c.el);
    const premier = liste[0];
    const dernier = liste[liste.length - 1];
    if (!premier || !dernier) {
      e.preventDefault();
      c.el.focus({ preventScroll: true });
    } else if (!dedans || (e.shiftKey && (actif === premier || actif === c.el)) || (!e.shiftKey && actif === dernier)) {
      e.preventDefault();
      (e.shiftKey ? dernier : premier).focus({ preventScroll: true });
    }
    return;
  }
  if (e.key === 'Escape' && c.echap) {
    e.preventDefault();
    e.stopPropagation();
    if (!e.repeat) c.echap();
    return;
  }
  // Une touche qui viserait un bouton caché derrière la fenêtre ne doit rien déclencher.
  if (!dedans && (e.key === 'Enter' || e.key === ' ')) {
    e.preventDefault();
    e.stopPropagation();
    c.el.focus({ preventScroll: true });
  }
}

/**
 * Déclare une fenêtre : le focus y entre (sur `initial`, sinon sur la fenêtre elle-même),
 * Tab y reste enfermé, Échap appelle `echap`. La fonction rendue libère la fenêtre
 * et rend le focus à l'élément qui l'avait avant.
 */
export function ouvrirCalque(el: HTMLElement, echap: (() => void) | null, initial?: HTMLElement): () => void {
  if (!installe) {
    installe = true;
    document.addEventListener('keydown', surTouche, true);
  }
  if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '-1');
  const actif = document.activeElement instanceof HTMLElement && document.activeElement !== document.body ? document.activeElement : null;
  const calque: Calque = { el, echap, retour: actif };
  pile.push(calque);
  (initial ?? el).focus({ preventScroll: true });
  let libere = false;
  return () => {
    if (libere) return;
    libere = true;
    const i = pile.indexOf(calque);
    const etaitSommet = i === pile.length - 1;
    if (i >= 0) pile.splice(i, 1);
    if (!etaitSommet) return;
    const dessous = sommet();
    const retour = calque.retour;
    if (retour?.isConnected && (!dessous || dessous.el.contains(retour))) retour.focus({ preventScroll: true });
    else if (dessous) dessous.el.focus({ preventScroll: true });
    else if (document.activeElement instanceof HTMLElement && el.contains(document.activeElement)) document.activeElement.blur();
  };
}

/** Nombre de fenêtres ouvertes (tests). */
export function calquesOuverts(): number {
  return pile.length;
}

function signature(el: HTMLElement): string {
  const parent = el.closest<HTMLElement>('[data-animal], [data-machine], [data-chantier], [data-recette]');
  const contexte = parent && parent !== el ? `${parent.className.split(' ')[0] ?? ''}:${Object.values(parent.dataset).join(',')}` : '';
  return [contexte, el.tagName, el.className.split(' ')[0] ?? '', JSON.stringify(el.dataset)].join('|');
}

/**
 * Exécute `reconstruire` (qui remplace des boutons dans `racine`) sans perdre le focus clavier :
 * il revient sur le bouton équivalent, sinon à la même position, sinon sur la racine.
 */
export function conserverFocus(racine: HTMLElement, reconstruire: () => void): void {
  const actif = document.activeElement;
  if (!(actif instanceof HTMLElement) || actif === racine || !racine.contains(actif)) {
    reconstruire();
    return;
  }
  const cle = signature(actif);
  const position = focusables(racine).indexOf(actif);
  reconstruire();
  if (actif.isConnected) return;
  const apres = focusables(racine);
  const cible = apres.find((x) => signature(x) === cle) ?? apres[Math.min(Math.max(position, 0), apres.length - 1)];
  cible?.focus({ preventScroll: true });
}

/** Fenêtre au premier plan : 'fermable' (Échap la ferme), 'bloquee' (sans fermeture), ou null (bouton retour du téléphone). */
export function calqueOuvert(): 'fermable' | 'bloquee' | null {
  const c = sommet();
  return c ? (c.echap ? 'fermable' : 'bloquee') : null;
}

/** Ferme la fenêtre au premier plan comme Échap. */
export function fermerCalque(): void {
  sommet()?.echap?.();
}
