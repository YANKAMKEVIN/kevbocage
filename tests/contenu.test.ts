import { describe, expect, it } from 'vitest';
import { MACHINES, PLANS, RECETTES } from '../src/core/content/atelier';
import { CULTURES, idGraine } from '../src/core/content/cultures';
import { CHANTIERS } from '../src/core/content/moulin';
import { OBJECTIFS } from '../src/core/content/objectifs';
import { existe, objet, OBJETS } from '../src/core/content/objets';
import { PALIERS_SCENES, VILLAGEOIS } from '../src/core/content/villageois';
import { IMAGES } from '../src/ui/images';
import { JOURS_PAR_SAISON, SAISONS } from '../src/core/types';

describe('contenu', () => {
  it('quatre cultures par saison, toutes récoltables dans la saison', () => {
    for (const s of SAISONS) expect(CULTURES.filter((c) => c.saison === s)).toHaveLength(4);
    for (const c of CULTURES) {
      expect(c.jours).toBeLessThanOrEqual(JOURS_PAR_SAISON - 1);
      expect(existe(c.id)).toBe(true);
      expect(existe(idGraine(c.id))).toBe(true);
      if (c.repousse) expect(c.repousse).toBeLessThan(c.jours);
    }
  });

  it('chaque culture rapporte plus que sa graine', () => {
    for (const c of CULTURES) expect(objet(c.id).prix).toBeGreaterThan(c.prixGraine * (c.repousse ? 0.5 : 1));
  });

  it('les identifiants d’objets sont uniques', () => {
    expect(new Set(OBJETS.map((o) => o.id)).size).toBe(OBJETS.length);
  });

  it('les goûts des villageois référencent des objets existants (ou des obstacles)', () => {
    for (const v of VILLAGEOIS) {
      for (const id of [...v.aime, ...v.apprecie, ...v.deteste]) expect(existe(id) || id === 'herbes', `${v.id}:${id}`).toBe(true);
      expect(v.repliques.length).toBeGreaterThanOrEqual(4);
      for (const p of PALIERS_SCENES) expect(v.scenes[p], `${v.id} palier ${p}`).toBeDefined();
      const r = Object.values(v.scenes).flatMap((s) => (s.recompense?.objet ? [s.recompense.objet] : []));
      for (const id of r) expect(existe(id)).toBe(true);
    }
  });

  it('chaque villageois a un anniversaire distinct', () => {
    const cles = VILLAGEOIS.map((v) => `${v.anniversaire.saison}-${v.anniversaire.jour}`);
    expect(new Set(cles).size).toBe(cles.length);
  });

  it('recettes, plans, chantiers et objectifs sont cohérents', () => {
    for (const r of RECETTES) {
      expect(existe(r.id)).toBe(true);
      for (const i of Object.keys(r.ingredients)) expect(existe(i)).toBe(true);
    }
    for (const p of Object.keys(PLANS)) expect(RECETTES.some((r) => r.id === p)).toBe(true);
    for (const c of CHANTIERS) for (const b of Object.keys(c.besoins)) expect(b === 'pieces' || existe(b), b).toBe(true);
    for (const o of OBJECTIFS) if (o.recompense.objet) expect(existe(o.recompense.objet)).toBe(true);
    for (const m of Object.values(MACHINES)) expect(m.duree).toBeGreaterThan(0);
  });

  it('les recettes de machines débloquées sont toutes atteignables', () => {
    const sources = new Set<string>([...RECETTES.filter((r) => r.depart).map((r) => r.id), ...Object.keys(PLANS)]);
    for (const v of VILLAGEOIS) for (const s of Object.values(v.scenes)) if (s.recompense?.recette) sources.add(s.recompense.recette);
    for (const r of RECETTES) expect(sources.has(r.id), r.id).toBe(true);
  });

  it('toutes les images d’objets et de plants sont au manifeste', () => {
    const manifeste = new Set<string>(IMAGES);
    for (const o of OBJETS) expect(manifeste.has(o.image), o.image).toBe(true);
    for (const c of CULTURES) expect(manifeste.has(c.image), c.image).toBe(true);
    for (const v of VILLAGEOIS) expect(manifeste.has(v.image), v.image).toBe(true);
  });
});
