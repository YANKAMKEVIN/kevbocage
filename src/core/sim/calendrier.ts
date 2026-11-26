import { JOURS_PAR_SAISON, SAISONS, type Saison } from '../types';

export function saisonDu(jour: number): Saison {
  return SAISONS[Math.floor(jour / JOURS_PAR_SAISON) % 4] as Saison;
}

export function jourDansSaison(jour: number): number {
  return (jour % JOURS_PAR_SAISON) + 1;
}

export function anneeDu(jour: number): number {
  return Math.floor(jour / (JOURS_PAR_SAISON * 4)) + 1;
}

export const NOM_SAISON: Record<Saison, string> = { printemps: 'Printemps', ete: 'Été', automne: 'Automne', hiver: 'Hiver' };

export function formatHeure(minutes: number): string {
  const h = Math.floor(minutes / 60) % 24;
  const m = minutes % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function formatDate(jour: number): string {
  return `${NOM_SAISON[saisonDu(jour)]} · jour ${jourDansSaison(jour)} · an ${anneeDu(jour)}`;
}
