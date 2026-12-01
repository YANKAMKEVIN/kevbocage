import type { App, Ecran } from '../app';
import { img, url } from '../assets';
import { h } from '../dom';
import { LETTRE_COURTE } from '../../core/content/lettre';

export function ecranIntro(app: App): Ecran {
  const bouton = h('button', { class: 'btn primaire principal', type: 'button', text: 'Arriver à la ferme', 'data-test': 'arriver' });
  bouton.addEventListener('click', () => app.aller({ ecran: 'jeu', lieu: 'ferme' }));
  const el = h(
    'div',
    { class: 'ecran-intro', style: `background-image:url(${url('ferme_printemps')})` },
    // Lettre courte : la version entière se relit dans le journal de la ferme.
    h('div', { class: 'lettre' }, ...LETTRE_COURTE.map((p) => h('p', { text: p }))),
    img('heros', 'intro-heros'),
    h('div', { class: 'intro-bas pouce' }, bouton),
  );
  return { el };
}
