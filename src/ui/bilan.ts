/**
 * Fiche du matin (fin de journée) : les lignes arrivent en file, une toutes les 300 ms, la prochaine
 * récompense en dernier. Le bouton de relance est là dès l'ouverture : la célébration ne bloque pas la main.
 */
import type { FicheBilan } from '../core/guide/praise';
import type { App } from './app';
import { img } from './assets';
import { h } from './dom';
import { ouvrirModale } from './modale';

export function ouvrirBilan(app: App, fiche: FicheBilan): void {
  const m = ouvrirModale(app, { titre: fiche.titre, classe: `petite bilan ${fiche.reussi ? 'reussi' : 'rate'}` });
  const ok = h('button', { class: 'btn primaire principal', type: 'button', text: fiche.bouton, 'data-test': 'bilan-ok' });
  ok.addEventListener('click', () => m.fermer());
  const lignes = fiche.lignes.map((l, i) =>
    h('div', { class: `bilan-ligne file bilan-${l.genre}`, style: `--i:${i + 1}`, 'data-test': `bilan-${l.genre}` }, l.icone ? img(l.icone, 'mini-ico grand') : null, h('span', { text: l.texte })),
  );
  m.corps.append(h('div', { class: 'bilan-lignes' }, ...lignes), ok);
  ok.focus({ preventScroll: true });
}
