/** Sons et musique entièrement synthétisés (Web Audio) : aucun fichier audio à télécharger. */
import type { NomSon, Saison } from '../core/types';

const NOTES: Record<string, number> = {};
['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'].forEach((n, i) => {
  for (let o = 1; o <= 7; o++) NOTES[`${n}${o}`] = 440 * 2 ** ((i - 9) / 12 + (o - 4));
});
const f = (n: string): number => NOTES[n] ?? 440;

/** Une boîte à musique par saison : accords doux et gamme pentatonique pour la mélodie. */
const MUSIQUES: Record<Saison | 'nuit' | 'titre', { accords: string[][]; gamme: string[]; tempo: number }> = {
  printemps: { accords: [['C3', 'G3', 'E4'], ['A2', 'E3', 'C4'], ['F2', 'C3', 'A3'], ['G2', 'D3', 'B3']], gamme: ['C5', 'D5', 'E5', 'G5', 'A5', 'C6'], tempo: 84 },
  ete: { accords: [['D3', 'A3', 'F#4'], ['B2', 'F#3', 'D4'], ['G2', 'D3', 'B3'], ['A2', 'E3', 'C#4']], gamme: ['D5', 'E5', 'F#5', 'A5', 'B5', 'D6'], tempo: 92 },
  automne: { accords: [['A2', 'E3', 'C4'], ['F2', 'C3', 'A3'], ['C3', 'G3', 'E4'], ['G2', 'D3', 'B3']], gamme: ['A4', 'C5', 'D5', 'E5', 'G5', 'A5'], tempo: 76 },
  hiver: { accords: [['E3', 'B3', 'G4'], ['C3', 'G3', 'E4'], ['A2', 'E3', 'C4'], ['B2', 'F#3', 'D#4']], gamme: ['E5', 'F#5', 'G5', 'B5', 'D6', 'E6'], tempo: 68 },
  nuit: { accords: [['F2', 'C3', 'A3'], ['D2', 'A2', 'F3'], ['A#1', 'F2', 'D3'], ['C2', 'G2', 'E3']], gamme: ['F5', 'G5', 'A5', 'C6', 'D6'], tempo: 60 },
  titre: { accords: [['G2', 'D3', 'B3'], ['E2', 'B2', 'G3'], ['C3', 'G3', 'E4'], ['D3', 'A3', 'F#4']], gamme: ['G5', 'A5', 'B5', 'D6', 'E6'], tempo: 72 },
};

export type Ambiance = keyof typeof MUSIQUES;

export class Audio {
  private ctx: AudioContext | null = null;
  private maitre: GainNode | null = null;
  private busMusique: GainNode | null = null;
  private minuteur: number | null = null;
  private pas = 0;
  private ambiance: Ambiance = 'titre';
  private hasard = 1;
  sons = true;
  musique = true;

  /** À appeler après un premier geste de l'utilisateur (règle des navigateurs). */
  deverrouiller(): void {
    if (this.ctx) {
      void this.ctx.resume();
      return;
    }
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.maitre = this.ctx.createGain();
    this.maitre.gain.value = 0.55;
    this.maitre.connect(this.ctx.destination);
    this.busMusique = this.ctx.createGain();
    this.busMusique.gain.value = 0.28;
    this.busMusique.connect(this.maitre);
    this.lancerMusique(this.ambiance);
  }

  /**
   * Onglet caché : on coupe le séquenceur en plus du contexte audio. Sinon le minuteur continuait
   * de programmer des notes sur un contexte figé, qui partaient toutes d'un coup au retour.
   */
  suspendre(oui: boolean): void {
    if (!this.ctx) return;
    if (oui) {
      this.arreterMusique();
      void this.ctx.suspend();
    } else {
      void this.ctx.resume();
      this.lancerMusique(this.ambiance);
    }
  }

  /** Vrai si le séquenceur de musique tourne (tests, débogage). */
  get musiqueEnCours(): boolean {
    return this.minuteur !== null;
  }

  private ton(freq: number, duree: number, o: { type?: OscillatorType; vol?: number; glisse?: number; delai?: number; bus?: AudioNode; attaque?: number } = {}): void {
    if (!this.ctx || !this.maitre) return;
    const t = this.ctx.currentTime + (o.delai ?? 0);
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = o.type ?? 'sine';
    osc.frequency.setValueAtTime(freq, t);
    if (o.glisse) osc.frequency.exponentialRampToValueAtTime(Math.max(20, freq * o.glisse), t + duree);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(o.vol ?? 0.3, t + (o.attaque ?? 0.008));
    g.gain.exponentialRampToValueAtTime(0.0001, t + duree);
    osc.connect(g).connect(o.bus ?? this.maitre);
    osc.start(t);
    osc.stop(t + duree + 0.05);
  }

  private bruit(duree: number, o: { vol?: number; freq?: number; q?: number; delai?: number; type?: BiquadFilterType } = {}): void {
    if (!this.ctx || !this.maitre) return;
    const t = this.ctx.currentTime + (o.delai ?? 0);
    const n = Math.floor(this.ctx.sampleRate * duree);
    const buf = this.ctx.createBuffer(1, n, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filtre = this.ctx.createBiquadFilter();
    filtre.type = o.type ?? 'bandpass';
    filtre.frequency.value = o.freq ?? 2000;
    filtre.Q.value = o.q ?? 1;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(o.vol ?? 0.2, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + duree);
    src.connect(filtre).connect(g).connect(this.maitre);
    src.start(t);
  }

  jouer(s: NomSon): void {
    if (!this.sons || !this.ctx) return;
    switch (s) {
      case 'clic': this.ton(f('E5'), 0.07, { type: 'triangle', vol: 0.16 }); break;
      case 'labour': this.bruit(0.16, { freq: 500, q: 0.7, vol: 0.3, type: 'lowpass' }); this.ton(f('C3'), 0.1, { type: 'triangle', vol: 0.12, glisse: 0.7 }); break;
      case 'eau': this.bruit(0.35, { freq: 2600, q: 1.2, vol: 0.12 }); [0, 0.06, 0.12].forEach((d) => this.ton(f('A5') * (1 + d), 0.08, { vol: 0.06, delai: d, glisse: 1.6 })); break;
      case 'plante': this.ton(f('G4'), 0.09, { type: 'triangle', vol: 0.2, glisse: 1.4 }); this.bruit(0.06, { freq: 1200, vol: 0.06 }); break;
      case 'recolte': this.ton(f('C5'), 0.12, { type: 'triangle', vol: 0.2 }); this.ton(f('G5'), 0.18, { type: 'triangle', vol: 0.18, delai: 0.07 }); break;
      case 'pieces':
        this.ton(f('B5'), 0.08, { type: 'square', vol: 0.06 });
        this.ton(f('E6'), 0.3, { type: 'square', vol: 0.05, delai: 0.07 });
        break;
      case 'erreur': this.ton(f('D3'), 0.14, { type: 'triangle', vol: 0.16, glisse: 0.8 }); break;
      case 'cadeau': ['E5', 'G5', 'C6'].forEach((n, i) => this.ton(f(n), 0.25, { type: 'sine', vol: 0.16, delai: i * 0.08 })); break;
      case 'fabrique': this.bruit(0.08, { freq: 3000, vol: 0.15 }); this.ton(f('A4'), 0.12, { type: 'square', vol: 0.06, delai: 0.05 }); this.ton(f('E5'), 0.18, { type: 'triangle', vol: 0.14, delai: 0.12 }); break;
      case 'animal': this.ton(f('A4'), 0.18, { type: 'sawtooth', vol: 0.06, glisse: 1.3 }); this.ton(f('C5'), 0.14, { type: 'triangle', vol: 0.1, delai: 0.12 }); break;
      case 'bois': this.bruit(0.09, { freq: 900, q: 2, vol: 0.35 }); this.bruit(0.09, { freq: 700, q: 2, vol: 0.3, delai: 0.16 }); break;
      case 'pierre': this.bruit(0.07, { freq: 3500, q: 3, vol: 0.3 }); this.ton(f('E6'), 0.05, { type: 'square', vol: 0.04 }); break;
      case 'dodo': ['G4', 'E4', 'C4'].forEach((n, i) => this.ton(f(n), 0.6, { vol: 0.14, delai: i * 0.25, attaque: 0.05 })); break;
      case 'fanfare': ['C5', 'E5', 'G5', 'C6', 'G5', 'C6'].forEach((n, i) => this.ton(f(n), 0.3, { type: 'triangle', vol: 0.15, delai: i * 0.11 })); break;
    }
  }

  lancerMusique(a: Ambiance): void {
    this.ambiance = a;
    if (this.minuteur !== null || !this.ctx) return;
    this.pas = 0;
    const tick = (): void => {
      this.jouerPas();
      const croche = 60 / MUSIQUES[this.ambiance].tempo / 2;
      this.minuteur = window.setTimeout(tick, croche * 1000);
    };
    tick();
  }

  arreterMusique(): void {
    if (this.minuteur !== null) window.clearTimeout(this.minuteur);
    this.minuteur = null;
  }

  private rnd(): number {
    this.hasard = (this.hasard * 16807) % 2147483647;
    return this.hasard / 2147483647;
  }

  private jouerPas(): void {
    if (!this.musique || !this.ctx || !this.busMusique) {
      this.pas++;
      return;
    }
    const m = MUSIQUES[this.ambiance];
    const bus = this.busMusique;
    const accord = m.accords[Math.floor(this.pas / 8) % m.accords.length] ?? [];
    const temps = this.pas % 8;
    const croche = 60 / m.tempo / 2;
    // Arpège façon boîte à musique
    const note = accord[temps % accord.length];
    if (note && temps % 2 === 0) this.ton(f(note), croche * 3, { type: 'triangle', vol: 0.08, bus, attaque: 0.02 });
    if (temps === 0) this.ton(f(accord[0] ?? 'C3') / 2, croche * 7, { type: 'sine', vol: 0.12, bus, attaque: 0.06 });
    // Mélodie pentatonique clairsemée
    if ((temps === 1 || temps === 5) && this.rnd() < 0.55) {
      const n = m.gamme[Math.floor(this.rnd() * m.gamme.length)] ?? 'C5';
      this.ton(f(n), croche * 2.5, { type: 'sine', vol: 0.06, bus });
      this.ton(f(n) * 2, croche * 1.2, { type: 'sine', vol: 0.015, bus });
    }
    this.pas++;
  }
}

export const audio = new Audio();
