/** Une vue de lieu dans l'écran de jeu. */
export interface Vue {
  el: HTMLElement;
  maj(): void;
  entrer?(): void;
  detruire?(): void;
}
