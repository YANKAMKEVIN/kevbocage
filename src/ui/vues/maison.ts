import { formatDate } from '../../core/sim/calendrier';
import { valeurCaisse } from '../../core/sim/temps';
import type { App } from '../app';
import { img, url } from '../assets';
import { h } from '../dom';
import type { Vue } from './vue';

const NOMS_METEO = { soleil: 'grand soleil', pluie: 'pluie (pas besoin d’arroser !)', orage: 'orage (la pluie arrosera tout)', neige: 'neige (la terre restera humide)' } as const;

export function vueMaison(app: App, dormir: () => void): Vue {
  const decor = h('div', { class: 'decor', style: `background-image:url(${url('maison')})` });
  const carte = h('div', { class: 'maison-carte panneau' });
  const el = h('div', { class: 'vue vue-maison' }, decor, carte);
  return {
    el,
    maj() {
      const e = app.etat;
      const b = h('button', { class: 'btn primaire principal', type: 'button', text: 'Dormir jusqu’à demain', 'data-test': 'dormir' });
      b.addEventListener('click', dormir);
      carte.replaceChildren(
        h('h2', { class: 'modale-titre', text: 'La maison d’Odile' }),
        h('p', { text: formatDate(e.jour) }),
        h('div', { class: 'maison-meteo' }, img(e.meteoDemain, 'mini-ico grand'), h('span', { text: `Météo de demain : ${NOMS_METEO[e.meteoDemain]}` })),
        h('p', { text: `Caisse d’expédition : ${valeurCaisse(e.caisse)} pièces seront versées cette nuit.` }),
        h('p', { class: 'aide', text: 'Dormir sauvegarde la partie et redonne toute ton énergie. Après 2 h du matin, tu t’endors où tu es…' }),
        b,
      );
    },
  };
}
