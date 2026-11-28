/**
 * Bot joueur : joue une partie complète en passant uniquement par jouer(), comme un humain.
 * Sert au parcours automatisé (tests) et à l'équilibrage (outils/simuler.ts).
 */
import { PLANS } from '../content/atelier';
import { ANIMAUX, EXTENSIONS, FORGE } from '../content/commerce';
import { culture, culturesDeSaison, idGraine } from '../content/cultures';
import { CHANTIERS } from '../content/moulin';
import { objet, prixVente } from '../content/objets';
import { VILLAGEOIS } from '../content/villageois';
import { jouer, type Action } from '../sim/actions';
import { jourDansSaison, saisonDu } from '../sim/calendrier';
import { estMure } from '../sim/ferme';
import { compter, decoder } from '../sim/inventaire';
import { chantierOuvert, reste } from '../sim/moulin';
import { gout } from '../sim/village';
import { JOURS_PAR_SAISON, type EtatJeu, type Resultat } from '../types';

export interface Journal {
  actions: number;
  echecs: number;
  messagesEchec: Record<string, number>;
}

/** Appelé après chaque action du bot (tests d'invariants, journalisation). */
export type Observateur = (etat: EtatJeu, action: Action, resultat: Resultat) => void;

export class Bot {
  readonly journal: Journal = { actions: 0, echecs: 0, messagesEchec: {} };

  constructor(readonly etat: EtatJeu, private readonly observateur?: Observateur) {}

  private faire(a: Action): Resultat {
    const r = jouer(this.etat, a);
    this.observateur?.(this.etat, a, r);
    this.journal.actions++;
    if (!r.ok) {
      this.journal.echecs++;
      const m = r.evenements.find((e) => e.type === 'message');
      const t = m && m.type === 'message' ? m.texte : '?';
      this.journal.messagesEchec[t] = (this.journal.messagesEchec[t] ?? 0) + 1;
    }
    return r;
  }

  /** Quantités à garder : besoins restants des chantiers ouverts + commandes en cours. */
  private reserve(): Record<string, number> {
    const res: Record<string, number> = {};
    for (const c of CHANTIERS) {
      if (this.etat.chantiers[c.id]?.fini) continue;
      for (const b of Object.keys(c.besoins)) if (b !== 'pieces') res[b] = (res[b] ?? 0) + reste(this.etat, c.id, b);
    }
    for (const c of this.etat.commandes) res[c.objet] = (res[c.objet] ?? 0) + c.quantite;
    return res;
  }

  private cases(): number[] {
    return this.etat.parcelles.map((_, i) => i).filter((i) => this.etat.parcelles[i]?.debloquee);
  }

  private recolterTout(): void {
    for (const i of this.cases()) {
      const c = this.etat.parcelles[i]?.culture;
      if (c && (c.fletrie || estMure(c))) this.faire({ type: 'recolter', i });
    }
  }

  private atelier(): void {
    const e = this.etat;
    e.machines.forEach((m, i) => {
      if (m.sortie) this.faire({ type: 'recuperer', machine: i });
    });
    const res = this.reserve();
    e.machines.forEach((m, i) => {
      if (m.entree || m.sortie || m.type === 'ruche') return;
      const candidats = m.type === 'bocal' ? ['mure', 'fraise', 'baie_givre', 'melon', 'raisin'] : m.type === 'tonneau' ? ['raisin', 'baie_givre'] : ['lait'];
      const entree = candidats.find((c) => compter(e.sac, c) > (res[c] ?? 0));
      if (entree) this.faire({ type: 'charger', machine: i, entree });
    });
    const voulu: Record<string, number> = { bocal: 2, presse: 1, tonneau: 2, ruche: 2 };
    for (const [id, n] of Object.entries(voulu)) {
      if (!e.recettes.includes(id)) continue;
      while (e.machines.filter((m) => m.type === id).length < n && this.faire({ type: 'fabriquer', id }).ok);
    }
    if (e.recettes.includes('arroseur')) {
      const poses = e.parcelles.filter((p) => p.arroseur).length;
      if (poses < 4 && compter(e.sac, 'arroseur') === 0 && compter(e.sac, 'pierre') >= 6 + (res['pierre'] ?? 0)) this.faire({ type: 'fabriquer', id: 'arroseur' });
    }
    if (compter(e.sac, 'engrais') < 8 && compter(e.sac, 'foin') >= 6 && compter(e.sac, 'pierre') > (res['pierre'] ?? 0) + 2) this.faire({ type: 'fabriquer', id: 'engrais' });
  }

  private vendre(): void {
    const res = this.reserve();
    for (const [k, n] of Object.entries({ ...this.etat.sac })) {
      const { id } = decoder(k);
      const o = objet(id);
      if (['graine', 'ressource', 'outil', 'machine'].includes(o.categorie) || o.prix <= 0) continue;
      const garder = Math.max(0, (res[id] ?? 0) + 2 - (compter(this.etat.sac, id) - n));
      const vendable = n - Math.min(n, garder);
      if (vendable > 0) this.faire({ type: 'deposer', cle: k, n: vendable });
    }
  }

  private village(): void {
    const e = this.etat;
    this.faire({ type: 'voyager', vers: 'village' });
    for (const c of [...e.commandes]) if (compter(e.sac, c.objet) >= c.quantite) this.faire({ type: 'livrerCommande', id: c.id });
    const res = this.reserve();
    for (const v of VILLAGEOIS) {
      this.faire({ type: 'parler', villageois: v.id });
      const cadeau = Object.keys(e.sac).find((k) => {
        const { id } = decoder(k);
        return (gout(v.id, id) === 'aime' || gout(v.id, id) === 'apprecie') && compter(e.sac, id) > (res[id] ?? 0) && !['ressource', 'machine', 'outil'].includes(objet(id).categorie);
      });
      if (cadeau) this.faire({ type: 'offrir', villageois: v.id, cle: cadeau });
    }
  }

  private boutique(): void {
    const e = this.etat;
    this.faire({ type: 'voyager', vers: 'boutique' });
    const s = saisonDu(e.jour);
    const joursRestants = JOURS_PAR_SAISON - jourDansSaison(e.jour);
    const res = this.reserve();
    // Animaux et foin
    const besoinFoin = e.animaux.length * 2 - compter(e.sac, 'foin');
    if (besoinFoin > 0) this.faire({ type: 'acheter', id: 'foin', n: besoinFoin });
    if (e.pieces > 900 && e.animaux.filter((a) => a.type === 'poule').length < 2) this.faire({ type: 'acheterAnimal', animal: 'poule' });
    if (e.chantiers['meule']?.fini && e.pieces > 2200 && e.animaux.filter((a) => a.type === 'vache').length < 1) this.faire({ type: 'acheterAnimal', animal: 'vache' });
    // Graines : d'abord celles qu'exigent les chantiers, puis les plus rentables.
    const libres = this.cases().filter((i) => {
      const p = e.parcelles[i];
      return p && !p.culture && !p.arroseur;
    }).length;
    let aSemer = libres - Object.entries(e.sac).filter(([k]) => k.startsWith('graine_')).reduce((t, [, n]) => t + n, 0);
    const options = culturesDeSaison(s).filter((c) => c.jours <= joursRestants);
    const requis = options.filter((c) => (res[c.id] ?? 0) > compter(e.sac, c.id));
    for (const c of requis) {
      const n = Math.min(aSemer, (res[c.id] ?? 0) + 1);
      if (n > 0 && this.faire({ type: 'acheter', id: idGraine(c.id), n }).ok) aSemer -= n;
    }
    const rentable = [...options].sort((a, b) => this.rendement(b.id, joursRestants) - this.rendement(a.id, joursRestants))[0];
    if (rentable && aSemer > 0) {
      const budget = Math.max(0, e.pieces - 300);
      const n = Math.min(aSemer, Math.floor(budget / rentable.prixGraine));
      if (n > 0) this.faire({ type: 'acheter', id: idGraine(rentable.id), n });
    }
    // Plans, outils, extensions
    for (const plan of ['tonneau', 'ruche']) if (!e.recettes.includes(plan) && e.pieces > (PLANS[plan] ?? 0) + 1500) this.faire({ type: 'acheterPlan', recette: plan });
    const arro = FORGE.arrosoir.find((p) => p.niveau === e.outils.arrosoir + 1);
    if (arro && e.pieces > arro.pieces + 800 && compter(e.sac, 'pierre') >= arro.pierre + (res['pierre'] ?? 0)) this.faire({ type: 'ameliorer', outil: 'arrosoir' });
    const ext = EXTENSIONS[e.extensions];
    if (ext && e.pieces > ext.pieces + 1200 && compter(e.sac, 'bois') >= ext.bois + (res['bois'] ?? 0)) this.faire({ type: 'extension' });
    void ANIMAUX;
  }

  private rendement(id: string, joursRestants: number): number {
    const c = culture(id);
    const recoltes = c.repousse ? 1 + Math.floor((joursRestants - c.jours) / c.repousse) : 1;
    return (prixVente(id) * recoltes - c.prixGraine) / Math.max(1, Math.min(joursRestants, c.jours));
  }

  private champs(): void {
    const e = this.etat;
    this.faire({ type: 'voyager', vers: 'ferme' });
    const res = this.reserve();
    const graines = () => Object.keys(e.sac).filter((k) => k.startsWith('graine_') && culture(k.slice(7)).saison === saisonDu(e.jour));
    // Les graines exigées par un chantier d'abord.
    const ordre = () => graines().sort((a, b) => (res[b.slice(7)] ?? 0) - (res[a.slice(7)] ?? 0));
    if (compter(e.sac, 'arroseur') > 0) {
      const cible = [8, 26, 11, 29].find((i) => e.parcelles[i]?.debloquee && !e.parcelles[i]?.culture && !e.parcelles[i]?.arroseur && !e.parcelles[i]?.obstacle);
      if (cible !== undefined) this.faire({ type: 'poserArroseur', i: cible });
    }
    for (const i of this.cases()) {
      const p = e.parcelles[i];
      if (!p || p.arroseur) continue;
      if (p.obstacle && e.energie > 30) this.faire({ type: 'labourer', i });
      if (!p.obstacle && !p.labouree && e.energie > 20 && ordre().length > 0) this.faire({ type: 'labourer', i });
      const g = ordre()[0];
      if (p.labouree && !p.culture && g) this.faire({ type: 'semer', i, graine: g });
      if (p.culture && !p.culture.engrais && compter(e.sac, 'engrais') > 0 && p.culture.age === 0) this.faire({ type: 'engraisser', i });
    }
    for (const i of this.cases()) {
      const p = e.parcelles[i];
      if (p?.culture && !p.culture.fletrie && !p.arrosee && e.energie >= 2) this.faire({ type: 'arroser', i });
    }
  }

  private foret(reserveEnergie = 0): void {
    const e = this.etat;
    if (e.energie < 12 + reserveEnergie) return;
    this.faire({ type: 'voyager', vers: 'foret' });
    const res = this.reserve();
    while (e.energie >= 10 + reserveEnergie && e.heure < (reserveEnergie > 0 ? 8 * 60 : 22 * 60)) {
      const bois = compter(e.sac, 'bois') - (res['bois'] ?? 0) - 30;
      const pierre = compter(e.sac, 'pierre') - (res['pierre'] ?? 0) - 30;
      let r: Resultat;
      if (e.cueillettesDuJour < 2) r = this.faire({ type: 'foret', action: 'cueillette' });
      else if (e.animaux.length > 0 && compter(e.sac, 'foin') < 8 && saisonDu(e.jour) !== 'hiver') r = this.faire({ type: 'foret', action: 'faucher' });
      else if (bois < 0 || bois <= pierre) r = this.faire({ type: 'foret', action: 'bois' });
      else r = this.faire({ type: 'foret', action: 'pierre' });
      if (!r.ok) break;
    }
  }

  private moulin(): void {
    const e = this.etat;
    this.faire({ type: 'voyager', vers: 'moulin' });
    for (const c of CHANTIERS) {
      if (e.chantiers[c.id]?.fini || !chantierOuvert(e, c.id)) continue;
      const peut = Object.keys(c.besoins).some((b) => reste(e, c.id, b) > 0 && (b === 'pieces' ? e.pieces > reste(e, c.id, b) + 200 : compter(e.sac, b) > 0));
      if (peut) this.faire({ type: 'livrerChantier', chantier: c.id });
    }
  }

  /** Joue une journée complète et, par défaut, va se coucher. */
  journee(dormir = true): void {
    this.recolterTout();
    this.faire({ type: 'voyager', vers: 'etable' });
    if (this.etat.animaux.length > 0) this.faire({ type: 'soins' });
    this.faire({ type: 'voyager', vers: 'atelier' });
    this.atelier();
    this.champs();
    this.vendre();
    this.village();
    if (this.etat.heure < 8 * 60) this.foret(40);
    this.boutique();
    this.moulin();
    this.champs();
    this.faire({ type: 'voyager', vers: 'etable' });
    if (this.etat.animaux.some((a) => !a.nourri)) this.faire({ type: 'soins' });
    this.atelier();
    this.foret();
    this.moulin();
    this.faire({ type: 'voyager', vers: 'ferme' });
    this.vendre();
    if (dormir) this.faire({ type: 'dormir' });
  }

  /** Joue jusqu'au festin du moulin (ou jusqu'à la limite de jours). */
  jouerJusquAuFestin(maxJours = 120): number {
    while (!this.etat.festinVu && this.etat.jour < maxJours) this.journee();
    return this.etat.jour;
  }
}
