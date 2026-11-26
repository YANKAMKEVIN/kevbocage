import { describe, expect, it } from 'vitest';
import {
  charger, CLE_PRINCIPALE, CLE_SECOURS, deserialiser, ecrire, exporter, importer, migrer, sauvegardeNeuve, serialiser, stockageMemoire,
  VERSION_SAUVEGARDE, type Stockage,
} from '../src/core/save/sauvegarde';
import { validerPartie } from '../src/core/save/validation';
import { nouvellePartie } from '../src/core/sim/etat';
import { Bot } from '../src/core/bot/bot';

describe('sauvegarde', () => {
  it('aller-retour sans perte d’une partie avancée', () => {
    const bot = new Bot(nouvellePartie(5));
    for (let k = 0; k < 20; k++) bot.journee();
    const s = { ...sauvegardeNeuve(1), partie: bot.etat };
    const relu = deserialiser(serialiser(s), 1);
    expect(relu?.partie).toEqual(bot.etat);
  });

  it('détecte une corruption et retombe sur la copie de secours', () => {
    const st = stockageMemoire();
    const a = { ...sauvegardeNeuve(1), partie: nouvellePartie(1) };
    ecrire(st, a, 10);
    const b = { ...a, partie: { ...a.partie!, pieces: 999 } };
    ecrire(st, b, 20);
    expect(st.donnees.get(CLE_SECOURS)).toBeDefined();
    st.setItem(CLE_PRINCIPALE, st.donnees.get(CLE_PRINCIPALE)!.replace('999', '998'));
    const r = charger(st);
    expect(r.source).toBe('secours');
    expect(r.sauvegarde.partie?.pieces).toBe(500);
  });

  it('une sauvegarde illisible donne une partie neuve sans planter', () => {
    const st = stockageMemoire();
    st.setItem(CLE_PRINCIPALE, '{pas du json');
    st.setItem(CLE_SECOURS, JSON.stringify({ format: 'kevbocage', somme: '0', donnees: '{}' }));
    expect(charger(st).source).toBe('neuve');
  });

  it('survit à un stockage qui lève des exceptions', () => {
    const cassé: Stockage = {
      getItem: () => { throw new Error('refusé'); },
      setItem: () => { throw new Error('plein'); },
      removeItem: () => {},
    };
    expect(charger(cassé).source).toBe('neuve');
    expect(ecrire(cassé, sauvegardeNeuve())).toBe(false);
  });

  it('migre une sauvegarde du prototype v1 jusqu’à la version courante', () => {
    const v1 = { v: 1, argent: 1234, jour: 5, sac: { radis: 3, inconnu: 9 }, musique: false, champs: [{ etat: 'eau', plante: 'radis', age: 2 }, { etat: 'herbe' }] };
    const s = deserialiser(JSON.stringify(v1), 1);
    expect(s).not.toBeNull();
    expect(s!.version).toBe(VERSION_SAUVEGARDE);
    expect(s!.reglages.musique).toBe(false);
    expect(s!.partie?.pieces).toBe(1234);
    expect(s!.partie?.sac).toEqual({ radis: 3 });
    expect(s!.partie?.parcelles[0]).toMatchObject({ labouree: true, arrosee: true, culture: { id: 'radis', age: 2 } });
    expect(s!.partie?.parcelles).toHaveLength(36);
  });

  it('refuse une sauvegarde d’une version future ou sans version', () => {
    expect(() => migrer({ version: 99 })).toThrow(/future/);
    expect(() => migrer({})).toThrow();
    expect(deserialiser(JSON.stringify({ version: 99 }))).toBeNull();
  });

  it('la validation nettoie les valeurs absurdes', () => {
    const p = validerPartie({
      pieces: -50, energie: 9999, heure: 'midi', sac: { radis: -2, tomate: 3.7, nimporte: 1 }, meteo: 'grêle',
      outils: { arrosoir: 7 }, machines: [{ type: 'fusée' }, { type: 'bocal', entree: 'fraise', jours: 2 }],
      animaux: [{ type: 'poule', id: 4, affection: 500 }, { type: 'dragon' }], relations: { theo: { amitie: 5000, scenesVues: [2, 3] } },
      chantiers: { fondations: { livre: { bois: 999, licorne: 3 }, fini: 'oui' } },
    });
    expect(p.pieces).toBe(0);
    expect(p.energie).toBe(100);
    expect(p.heure).toBe(360);
    expect(p.sac).toEqual({ tomate: 3 });
    expect(p.meteo).toBe('soleil');
    expect(p.outils.arrosoir).toBe(2);
    expect(p.machines).toEqual([{ type: 'bocal', entree: 'fraise', sortie: null, jours: 2 }]);
    expect(p.animaux).toHaveLength(1);
    expect(p.animaux[0]?.affection).toBe(100);
    expect(p.prochainAnimal).toBe(5);
    expect(p.relations['theo']).toMatchObject({ amitie: 1000, scenesVues: [2] });
    expect(p.chantiers['fondations']).toEqual({ livre: { bois: 30 }, fini: false });
    expect(p.recettes).toEqual(expect.arrayContaining(['engrais', 'bocal']));
  });

  it('export puis import d’un code (accents compris)', () => {
    const s = { ...sauvegardeNeuve(1), partie: nouvellePartie(3) };
    s.partie!.animaux.push({ id: 1, type: 'vache', nom: 'Pâquerette', affection: 10, nourri: false, caresse: false, produitPret: false });
    const code = exporter(s);
    expect(code).toMatch(/^[A-Za-z0-9+/=]+$/);
    expect(importer(code, 1)?.partie?.animaux[0]?.nom).toBe('Pâquerette');
    expect(importer('n’importe quoi')).toBeNull();
  });
});
