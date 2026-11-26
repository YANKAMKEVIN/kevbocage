import type { App, Ecran } from '../app';
import { img, url } from '../assets';
import { h } from '../dom';

const LETTRE = [
  'Mon petit,',
  'Si tu lis cette lettre, c’est que je suis partie rejoindre les vents du bocage. Je te laisse ma ferme, mes outils et mon vieux chat, Biscotte. Il est plus malin qu’il n’en a l’air.',
  'Au sommet de la colline dort le Moulin des Quatre Vents. Autrefois, tout Tilleul-les-Prés venait y moudre son grain et danser à la fête des moissons. Depuis le grand orage, ses ailes sont brisées, et le village s’est un peu endormi avec lui.',
  'Je n’ai jamais eu la force de le relever. Toi, tu l’auras. Plante, prends soin des gens, et laisse le temps faire le reste.',
  'Avec toute ma tendresse,\nTante Odile',
];

export function ecranIntro(app: App): Ecran {
  const bouton = h('button', { class: 'btn primaire grand', type: 'button', text: 'Arriver à la ferme', 'data-test': 'arriver' });
  bouton.addEventListener('click', () => app.aller({ ecran: 'jeu', lieu: 'ferme' }));
  const el = h(
    'div',
    { class: 'ecran-intro', style: `background-image:url(${url('ferme_printemps')})` },
    h('div', { class: 'lettre' }, ...LETTRE.map((p) => h('p', { text: p }))),
    h('div', { class: 'intro-bas' }, img('heros', 'intro-heros'), bouton),
  );
  return { el };
}
