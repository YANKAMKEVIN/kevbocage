import { chantier } from '../../core/content/moulin';
import { OBJECTIFS } from '../../core/content/objectifs';
import type { Lieu } from '../../core/sim/actions';
import { formatDate, saisonDu } from '../../core/sim/calendrier';
import type { Evenement } from '../../core/types';
import type { App, Ecran, Route } from '../app';
import { audio } from '../audio';
import { img } from '../assets';
import { auToucher, Cache, h } from '../dom';
import { conserverFocus, ouvrirCalque } from '../focus';
import { creerHud } from '../hud';
import { ouvrirModale } from '../modale';
import { afficherEvenements, toast } from '../toasts';
import { vueAtelier } from '../vues/atelier';
import { vueBoutique } from '../vues/boutique';
import { dialogue, sceneVillageois } from '../vues/dialogue';
import { vueEtable } from '../vues/etable';
import { vueFerme } from '../vues/ferme';
import { vueForet } from '../vues/foret';
import { ouvrirJournal } from '../vues/journal';
import { vueMaison } from '../vues/maison';
import { vueMoulin } from '../vues/moulin';
import { ouvrirSac } from '../vues/sac';
import { vueVillage } from '../vues/village';
import type { Vue } from '../vues/vue';
import { ouvrirReglages } from './reglages';

const NAV: [Lieu, string, string][] = [
  ['maison', 'Maison', 'heros'],
  ['ferme', 'Ferme', 'houe'],
  ['etable', 'Étable', 'oeuf'],
  ['atelier', 'Atelier', 'bocal'],
  ['village', 'Village', 'rosalie'],
  ['foret', 'Bois', 'bois'],
  ['moulin', 'Moulin', 'tournesol'],
];

export function ecranJeu(app: App, route: Route): Ecran {
  let lieu: Lieu = route.ecran === 'jeu' ? route.lieu : 'ferme';
  const cache = new Cache();
  const hud = creerHud(app, {
    sac: () => ouvrirSac(app),
    journal: () => ouvrirJournal(app),
    reglages: () => ouvrirReglages(app),
  });
  const conteneur = h('div', { class: 'conteneur-vue' });
  const teinte = h('div', { class: 'teinte' });
  const meteo = h('div', { class: 'meteo-fx' });
  const objectifTexte = h('span', {});
  const objectif = h('button', { class: 'objectif', type: 'button', 'data-test': 'objectif' }, img('biscotte', 'objectif-chat'), objectifTexte);
  objectif.addEventListener('click', () => ouvrirJournal(app));
  const nav = h('nav', { class: 'nav panneau' });
  const boutonsNav = NAV.map(([l, nom, image]) => {
    const b = h('button', { class: 'nav-bouton', type: 'button', 'data-lieu': l }, img(image, 'nav-img'), h('span', { text: nom }));
    // Au toucher plutôt qu'au clic : juste après un glissé sur la grille, Chrome mobile avale le clic
    // du tap suivant (il sert à arrêter le geste précédent) ; pointerdown, lui, arrive toujours.
    auToucher(b, () => {
      audio.jouer('clic');
      aller(l);
    });
    nav.append(b);
    return [l, b] as const;
  });

  let vue: Vue | null = null;
  const fabriquer = (l: Lieu): Vue => {
    switch (l) {
      case 'ferme': return vueFerme(app);
      case 'village': return vueVillage(app, () => aller('boutique'));
      case 'boutique': return vueBoutique(app);
      case 'foret': return vueForet(app);
      case 'etable': return vueEtable(app, () => aller('boutique'));
      case 'atelier': return vueAtelier(app);
      case 'moulin': return vueMoulin(app);
      case 'maison': return vueMaison(app, dormir);
    }
  };

  function monter(l: Lieu): void {
    vue?.detruire?.();
    lieu = l;
    app.route = { ecran: 'jeu', lieu: l };
    vue = fabriquer(l);
    vue.entrer?.();
    vue.el.classList.add('entree');
    conteneur.replaceChildren(vue.el);
    requestAnimationFrame(() => requestAnimationFrame(() => vue?.el.classList.remove('entree')));
    ecran.maj?.();
  }

  function aller(l: Lieu): void {
    if (l === lieu) return;
    const r = app.agir({ type: 'voyager', vers: l });
    afficherEvenements(app, r.evenements.filter((e) => e.type !== 'message'));
    monter(l);
  }

  let endormi = false;
  function dormir(): void {
    // Une seule nuit à la fois : Entrée répétée (ou maintenue) sur « Dormir » ne doit pas sauter plusieurs jours.
    if (endormi) return;
    endormi = true;
    const avant = app.etat.pieces;
    const voile = h('div', { class: 'voile-nuit', role: 'status' }, h('p', { text: 'Bonne nuit…' }));
    app.scene.append(voile);
    // Pendant la nuit, le voile garde le focus : ni clavier ni bouton retour du téléphone n'agissent derrière.
    const liberer = ouvrirCalque(voile, null);
    window.setTimeout(() => {
      const r = app.agir({ type: 'dormir' });
      monter('ferme');
      window.setTimeout(() => {
        endormi = false;
        liberer();
        voile.classList.add('fin');
        window.setTimeout(() => voile.remove(), 700);
        if (r.evenements.some((e) => e.type === 'festin')) {
          window.setTimeout(() => app.aller({ ecran: 'fin' }), 600);
          return;
        }
        bilan(app.etat.pieces - avant, r.evenements);
      }, 700);
    }, 900);
  }

  function bilan(gain: number, ev: Evenement[]): void {
    const e = app.etat;
    const m = ouvrirModale(app, { titre: `Bonjour !`, classe: 'petite bilan' });
    const messages = ev.filter((x): x is Extract<Evenement, { type: 'message' }> => x.type === 'message').map((x) => h('li', { text: x.texte }));
    const ok = h('button', { class: 'btn primaire', type: 'button', text: 'Au travail !', 'data-test': 'bilan-ok' });
    ok.addEventListener('click', () => m.fermer());
    m.corps.append(...[
      h('p', { class: 'bilan-date', text: formatDate(e.jour) }),
      h('div', { class: 'bilan-ligne' }, img(e.meteo, 'mini-ico grand'), h('span', { text: e.meteo === 'soleil' ? 'Beau temps : pense à arroser.' : 'Il pleut : les cultures sont arrosées.' })),
      h('div', { class: 'bilan-ligne' }, img('piece', 'mini-ico grand'), h('span', { text: gain > 0 ? `Ventes de la nuit : +${gain} pièces` : 'Rien n’a été vendu cette nuit.' })),
      messages.length ? h('ul', { class: 'bilan-messages' }, ...messages) : null,
      ok,
    ].filter((x): x is NonNullable<typeof x> => x !== null));
    ok.focus({ preventScroll: true });
  }

  // Événements narratifs : scènes de cœur, objectifs, chantiers.
  const fileScenes: (() => void)[] = [];
  let sceneEnCours = false;
  const suivante = (): void => {
    const f = fileScenes.shift();
    if (!f) {
      sceneEnCours = false;
      return;
    }
    sceneEnCours = true;
    f();
  };
  const enfiler = (f: () => void): void => {
    fileScenes.push(f);
    if (!sceneEnCours) suivante();
  };
  const desabonner = app.ecouter((ev) => {
    for (const e of ev) {
      if (e.type === 'scene') enfiler(() => sceneVillageois(app, e.villageois, e.palier, suivante));
      if (e.type === 'objectif') {
        const fait = OBJECTIFS[e.index];
        const nouveau = OBJECTIFS[e.index + 1];
        // Pas de dialogue ici : il couperait un geste en cours (glisser sur la grille).
        toast(app, `Objectif accompli : ${fait?.texte ?? ''}${nouveau ? ` Ensuite : ${nouveau.texte}` : ''}`, 'fete');
        objectif.classList.remove('nouveau');
        void objectif.offsetWidth;
        objectif.classList.add('nouveau');
      }
      if (e.type === 'chantier') {
        const c = chantier(e.id);
        enfiler(() => dialogue(app, 'gaspard', 'Monsieur Gaspard', [`Le chantier « ${c.nom} » est terminé ! Tout le village est venu applaudir.`, c.recompense], suivante));
      }
    }
  });

  const el = h('div', { class: 'ecran-jeu' }, conteneur, teinte, meteo, hud.el, objectif, nav);

  const ecran: Ecran = {
    el,
    maj() {
      const e = app.etat;
      hud.maj();
      // Les vues reconstruisent leurs boutons : au clavier, le focus reste sur le bouton qu'on vient d'utiliser.
      conserverFocus(conteneur, () => vue?.maj());
      for (const [l, b] of boutonsNav) cache.classe(b, 'actif', l === lieu || (l === 'village' && lieu === 'boutique'));
      const obj = OBJECTIFS[e.objectif];
      cache.classe(objectif, 'cache', !obj || lieu === 'maison');
      cache.texte(objectifTexte, obj ? obj.texte : '');
      // Teinte selon l'heure : doré en soirée, bleu la nuit.
      const hr = e.heure / 60;
      const moment = hr >= 21 ? 'nuit' : hr >= 18 ? 'soir' : hr < 7 ? 'aube' : 'jour';
      cache.attr(teinte, 'data-moment', moment);
      const fx = lieu === 'ferme' || lieu === 'village' || lieu === 'foret' || lieu === 'moulin' ? e.meteo : 'soleil';
      if (meteo.dataset['fx'] !== fx) {
        meteo.dataset['fx'] = fx;
        meteo.replaceChildren(...(fx === 'soleil' ? [] : Array.from({ length: fx === 'neige' ? 28 : 36 }, (_, i) => h('i', { style: `--x:${(i * 37) % 100};--d:${(i * 13) % 10}` }))));
      }
      audio.lancerMusique(hr >= 21 ? 'nuit' : saisonDu(e.jour));
    },
    detruire() {
      desabonner();
      vue?.detruire?.();
    },
  };
  monter(lieu);
  if (!app.sauvegarde.introVue) {
    app.sauvegarde.introVue = true;
    app.sauver();
    window.setTimeout(() => dialogue(app, 'biscotte', 'Biscotte', [
      'Miaou ! Moi, c’est Biscotte. Je veillais sur la ferme en attendant ton arrivée.',
      'Touche une parcelle d’herbe pour la labourer, puis touche-la encore pour semer tes radis et les arroser.',
      'Tu peux aussi glisser le doigt sur plusieurs parcelles d’un coup. Ton objectif s’affiche toujours en bas de l’écran !',
    ]), 500);
  }
  return ecran;
}
