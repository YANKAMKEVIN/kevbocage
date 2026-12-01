import { culture as defCulture, cultureDeGraine } from '../../core/content/cultures';
import { objet } from '../../core/content/objets';
import type { Action } from '../../core/sim/actions';
import { saisonDu } from '../../core/sim/calendrier';
import { estMure, stade } from '../../core/sim/ferme';
import { compter, decoder } from '../../core/sim/inventaire';
import { valeurCaisse } from '../../core/sim/temps';
import { CONSEIL_APRES_GESTE, guidage, premierGesteFait } from '../../core/guide/guide';
import { COTE_GRILLE, type Parcelle } from '../../core/types';
import type { App } from '../app';
import { img, url } from '../assets';
import { auToucher, Cache, h } from '../dom';
import { conserverFocus } from '../focus';
import { creerMainFantome, placerGuide } from '../guide';
import { ouvrirModale } from '../modale';
import { centreScene } from '../position';
import { afficherEvenements, toast } from '../toasts';
import { caseObjet, ouvrirSac } from './sac';
import { DEPLACEMENTS, decrireParcelle, parcelleVoisine } from './parcelle';
import type { Vue } from './vue';

export type Outil = 'main' | 'houe' | 'arrosoir' | 'graines' | 'engrais' | 'arroseur';

const STADES = ['stade_semis', 'stade_pousse', 'stade_jeune'] as const;

/** Mémoire de session de l'outil et des graines choisis. */
const memoire: { outil: Outil; graine: string | null } = { outil: 'main', graine: null };

function imagePlante(p: Parcelle): string | null {
  const c = p.culture;
  if (!c) return null;
  if (c.fletrie) return 'stade_fletri';
  const s = stade(c);
  return s === 3 ? defCulture(c.id).image : STADES[s];
}

export function vueFerme(app: App): Vue {
  const cache = new Cache();
  // Le décor de la ferme est un cadre (maisons en haut, clôture en bas, haies sur les côtés).
  // Il est découpé en deux moitiés collées en haut et en bas, le milieu du tableau comblant l'écart :
  // sur les écrans très hauts, rien n'est rogné sur les côtés ni déformé.
  const decor = h('div', { class: 'decor decor-cadre' }, h('div', { class: 'decor-haut' }), h('div', { class: 'decor-bas' }));
  const grille = h('div', { class: 'grille', 'data-test': 'grille', role: 'group', 'aria-label': 'Parcelles de la ferme (flèches pour se déplacer)' });
  const cases: { el: HTMLElement; plante: HTMLImageElement; objet: HTMLImageElement }[] = [];
  for (let i = 0; i < COTE_GRILLE * COTE_GRILLE; i++) {
    const plante = img('stade_semis', 'case-plante');
    const ob = img('obstacle_herbes', 'case-obstacle');
    const el = h('div', { class: 'case', 'data-i': String(i), role: 'button' }, plante, ob, h('span', { class: 'case-goutte' }), h('span', { class: 'case-eclat' }));
    cases.push({ el, plante, objet: ob });
    grille.append(el);
  }
  // Premier geste guidé : la main fantôme désigne une parcelle, sans prendre les touchers.
  const main = creerMainFantome();
  grille.append(main);

  // Barre d'outils
  const boutonsOutils = new Map<Outil, HTMLButtonElement>();
  const libelleGraine = h('span', { class: 'outil-n' });
  const imgGraine = img('graines', 'outil-img');
  const outils: [Outil, string, string][] = [
    ['main', 'gant', 'Main'],
    ['houe', 'houe', 'Houe'],
    ['arrosoir', 'arrosoir', 'Arrosoir'],
    ['graines', 'graines', 'Graines'],
    ['engrais', 'engrais', 'Engrais'],
    ['arroseur', 'arroseur', 'Arroseur'],
  ];
  const barre = h('div', { class: 'barre-outils panneau' });
  for (const [o, image, nom] of outils) {
    const contenu = o === 'graines' ? [imgGraine, libelleGraine] : [img(image, 'outil-img'), h('span', { class: 'outil-n' })];
    const b = h('button', { class: 'outil', type: 'button', 'data-outil': o, 'aria-label': nom }, ...contenu, h('span', { class: 'outil-nom', text: nom }));
    // Au toucher : un tap juste après un glissé sur la grille ne produit pas toujours de clic sur mobile.
    // Les graines ouvrent une fenêtre dès l'appui ; le relâchement du doigt n'y choisit rien, car les cases
    // d'objet réagissent au clic et un clic n'est envoyé qu'à l'élément qui a reçu l'appui (le bouton).
    auToucher(b, () => {
      if (o === 'graines') choisirGraines();
      else {
        memoire.outil = o;
        vue.maj();
      }
    });
    boutonsOutils.set(o, b);
    barre.append(b);
  }

  const caisseN = h('span', { class: 'caisse-n' });
  const boutonCaisse = h('button', { class: 'bouton-caisse', type: 'button', 'data-test': 'caisse' }, img('panier', 'caisse-img'), h('span', { class: 'caisse-nom', text: 'Caisse' }), caisseN);
  auToucher(boutonCaisse, () => ouvrirCaisse());

  const graineValide = (): string | null => {
    const g = memoire.graine;
    if (!g || compter(app.etat.sac, g) === 0) return null;
    const c = cultureDeGraine(g);
    return c && defCulture(c).saison === saisonDu(app.etat.jour) ? g : null;
  };

  function choisirGraines(): void {
    const s = saisonDu(app.etat.jour);
    ouvrirSac(app, {
      titre: 'Quelles graines semer ?',
      filtre: (id) => {
        const c = cultureDeGraine(id);
        return !!c && defCulture(c).saison === s;
      },
      vide: 'Aucune graine de saison dans ton sac. Passe à la graineterie du village !',
      surChoix: (cle, m) => {
        memoire.graine = cle;
        memoire.outil = 'graines';
        m.fermer();
        vue.maj();
      },
    });
  }

  function actionPour(i: number): Action | null {
    const graine = graineValide();
    switch (memoire.outil) {
      case 'main': return { type: 'auto', i, graine };
      case 'houe': return { type: 'labourer', i };
      case 'arrosoir': return { type: 'arroser', i };
      case 'graines':
        if (!graine) {
          choisirGraines();
          return null;
        }
        return { type: 'semer', i, graine };
      case 'engrais': return { type: 'engraisser', i };
      case 'arroseur': return app.etat.parcelles[i]?.arroseur ? { type: 'retirerArroseur', i } : { type: 'poserArroseur', i };
    }
  }

  // Peinture au doigt : glisser applique l'outil à chaque case traversée.
  let peinture: Set<number> | null = null;
  let messageMontre = false;
  const appliquer = (i: number): void => {
    if (!peinture || peinture.has(i)) return;
    peinture.add(i);
    const a = actionPour(i);
    if (!a) {
      peinture = null;
      return;
    }
    const r = app.agir(a);
    if (!app.sauvegarde.guideFait && premierGesteFait(a, r)) {
      app.terminerGuide();
      toast(app, CONSEIL_APRES_GESTE, 'conseil');
    }
    const c = cases[i];
    if (!c) return;
    const pos = centreScene(app, c.el);
    // En glissé, on ne répète pas les messages d'erreur à chaque case.
    const ev = r.ok ? r.evenements : messageMontre ? [] : r.evenements;
    if (!r.ok) messageMontre = true;
    afficherEvenements(app, ev, pos);
    if (r.ok) {
      c.el.classList.remove('rebond');
      void c.el.offsetWidth;
      c.el.classList.add('rebond');
    }
  };
  const caseSous = (x: number, y: number): number | null => {
    const el = document.elementFromPoint(x, y)?.closest<HTMLElement>('.case');
    return el ? Number(el.dataset['i']) : null;
  };
  grille.addEventListener('pointerdown', (e) => {
    const i = caseSous(e.clientX, e.clientY);
    if (i === null) return;
    e.preventDefault();
    peinture = new Set();
    messageMontre = false;
    appliquer(i);
  });
  grille.addEventListener('pointermove', (e) => {
    if (!peinture) return;
    const i = caseSous(e.clientX, e.clientY);
    if (i !== null) appliquer(i);
  });
  const fin = (): void => {
    peinture = null;
  };
  window.addEventListener('pointerup', fin);
  window.addEventListener('pointercancel', fin);
  // Clavier : la grille ne compte qu'un arrêt de tabulation ; les flèches passent d'une parcelle ouverte à l'autre.
  // Au clavier aussi, on arrive d'abord sur la parcelle que la main désigne.
  let caseClavier = guidage(app.sauvegarde.guideFait, app.etat)?.parcelle ?? 0;
  const ouverte = (i: number): boolean => !!app.etat.parcelles[i]?.debloquee;
  const viser = (i: number): void => {
    caseClavier = i;
    vue.maj();
    cases[i]?.el.focus({ preventScroll: true });
  };
  grille.addEventListener('focusin', (e) => {
    const el = (e.target as HTMLElement).closest<HTMLElement>('.case');
    if (el) caseClavier = Number(el.dataset['i']);
  });
  grille.addEventListener('keydown', (e) => {
    const el = (e.target as HTMLElement).closest<HTMLElement>('.case');
    if (!el) return;
    const i = Number(el.dataset['i']);
    const dep = DEPLACEMENTS[e.key];
    if (dep) {
      e.preventDefault();
      viser(parcelleVoisine(i, dep, ouverte));
    } else if (e.key === 'Home' || e.key === 'End') {
      e.preventDefault();
      const ouvertes = app.etat.parcelles.map((_, k) => k).filter(ouverte);
      viser((e.key === 'Home' ? ouvertes[0] : ouvertes[ouvertes.length - 1]) ?? i);
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      peinture = new Set();
      appliquer(i);
      peinture = null;
    }
  });

  // Un même objet peut être à la fois dans la caisse et dans le sac : la zone les distingue (focus clavier conservé du bon côté).
  const dansZone = (zone: string, el: HTMLElement): HTMLElement => {
    el.dataset['zone'] = zone;
    return el;
  };

  function ouvrirCaisse(): void {
    const m = ouvrirModale(app, { titre: 'Caisse d’expédition', classe: 'grande' });
    const rendre = (): void => conserverFocus(m.el, remplir);
    const remplir = (): void => {
      const e = app.etat;
      const vendables = Object.entries(e.sac).filter(([k]) => {
        const o = objet(decoder(k).id);
        return o.prix > 0 && !['graine', 'outil', 'machine'].includes(o.categorie);
      });
      const dedans = Object.entries(e.caisse);
      const toutVendre = h('button', { class: 'btn primaire petit', type: 'button', text: 'Tout mettre (récoltes)', 'data-test': 'tout-vendre' });
      toutVendre.addEventListener('click', () => {
        for (const [k, n] of vendables) {
          const cat = objet(decoder(k).id).categorie;
          if (cat === 'culture' || cat === 'fleur') app.agir({ type: 'deposer', cle: k, n });
        }
        rendre();
      });
      m.corps.replaceChildren(...[
        h('p', { class: 'aide', text: 'Tout ce que tu déposes ici est vendu pendant la nuit. Touche un objet pour en déposer un ; garde ce qu’il faut pour le moulin !' }),
        h('div', { class: 'caisse-resume' }, h('span', { text: `Valeur de la caisse : ${valeurCaisse(e.caisse)} ` }), img('piece', 'mini-ico'), toutVendre),
        dedans.length ? h('h3', { class: 'sac-categorie', text: 'Dans la caisse (touche pour reprendre)' }) : null,
        dedans.length ? h('div', { class: 'grille-objets' }, ...dedans.map(([k, n]) => dansZone('caisse', caseObjet(k, n, () => { app.agir({ type: 'reprendre', cle: k }); rendre(); })))) : null,
        h('h3', { class: 'sac-categorie', text: 'Dans ton sac' }),
        vendables.length
          ? h('div', { class: 'grille-objets' }, ...vendables.map(([k, n]) => dansZone('sac', caseObjet(k, n, () => { app.agir({ type: 'deposer', cle: k, n: 1 }); rendre(); }))))
          : h('p', { class: 'vide', text: 'Rien à vendre pour l’instant.' }),
      ].filter((x): x is NonNullable<typeof x> => x !== null));
    };
    rendre();
  }

  const el = h('div', { class: 'vue vue-ferme' }, decor, grille, boutonCaisse, barre);

  const vue: Vue = {
    el,
    maj() {
      const e = app.etat;
      cache.style(decor, '--decor', `url(${url(`ferme_${saisonDu(e.jour)}`)})`);
      e.parcelles.forEach((p, i) => {
        const c = cases[i];
        if (!c) return;
        cache.classe(c.el, 'verrou', !p.debloquee);
        cache.attr(c.el, 'aria-label', decrireParcelle(p, i));
        cache.classe(c.el, 'terre', p.labouree && !p.arrosee);
        cache.classe(c.el, 'humide', p.labouree && p.arrosee);
        cache.classe(c.el, 'mure', estMure(p.culture));
        cache.classe(c.el, 'engrais', !!p.culture?.engrais && !estMure(p.culture));
        cache.classe(c.el, 'soif', !!p.culture && !p.culture.fletrie && !p.arrosee && !estMure(p.culture));
        const plante = imagePlante(p);
        cache.classe(c.plante, 'cache', !plante);
        if (plante) cache.attr(c.plante, 'src', url(plante));
        const ob = p.arroseur ? 'arroseur' : p.obstacle ? `obstacle_${p.obstacle}` : null;
        cache.classe(c.objet, 'cache', !ob);
        if (ob) cache.attr(c.objet, 'src', url(ob));
      });
      placerGuide(main, cases.map((c) => c.el), guidage(app.sauvegarde.guideFait, e));
      if (!ouverte(caseClavier)) caseClavier = Math.max(0, e.parcelles.findIndex((p) => p.debloquee));
      cases.forEach((c, i) => cache.attr(c.el, 'tabindex', i === caseClavier ? '0' : '-1'));
      const g = graineValide();
      if (memoire.outil === 'graines' && !g) memoire.outil = 'main';
      for (const [o, b] of boutonsOutils) {
        cache.classe(b, 'actif', memoire.outil === o);
        const n = b.querySelector<HTMLElement>('.outil-n');
        if (o === 'engrais' && n) cache.texte(n, String(compter(e.sac, 'engrais')));
        if (o === 'arroseur') {
          if (n) cache.texte(n, String(compter(e.sac, 'arroseur')));
          cache.classe(b, 'cache', compter(e.sac, 'arroseur') === 0 && !e.parcelles.some((p) => p.arroseur));
        }
        if (o === 'houe' && n) cache.texte(n, e.outils.houe ? '✚' : '');
        if (o === 'arrosoir' && n) cache.texte(n, e.outils.arrosoir === 2 ? '▦' : e.outils.arrosoir ? '✚' : '');
      }
      if (g) {
        cache.attr(imgGraine, 'src', url(objet(cultureDeGraine(g) ?? 'radis').image));
        cache.texte(libelleGraine, String(compter(e.sac, g)));
      } else {
        cache.attr(imgGraine, 'src', url('graines'));
        cache.texte(libelleGraine, '');
      }
      const nCaisse = Object.values(e.caisse).reduce((t, n) => t + n, 0);
      cache.texte(caisseN, nCaisse ? String(nCaisse) : '');
    },
    entrer() {
      if (!graineValide()) {
        const s = saisonDu(app.etat.jour);
        memoire.graine = Object.keys(app.etat.sac).find((k) => {
          const c = cultureDeGraine(k);
          return !!c && defCulture(c).saison === s;
        }) ?? null;
      }
    },
    detruire() {
      window.removeEventListener('pointerup', fin);
      window.removeEventListener('pointercancel', fin);
    },
  };
  return vue;
}
