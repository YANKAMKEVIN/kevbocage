import type { Page } from '@playwright/test';

export interface TexteMesure {
  texte: string;
  classe: string;
  /** Pire rapport de contraste WCAG, alpha composé, sur le fond le plus défavorable. */
  rapport: number;
}

/**
 * Mesure le contraste de chaque texte visible, dans la page.
 * - L'alpha est composé couche par couche (couleur du texte, opacité des parents, fonds translucides).
 * - Un dégradé compte pour sa couleur la plus défavorable.
 * - Sous une illustration (écran titre, décors des lieux), on ne connaît pas le pixel exact : le texte doit
 *   tenir à la fois sur du blanc et sur du noir. Il lui faut donc une plaque assez opaque.
 * `ignorer` : sélecteur des textes hors mesure (logo dessiné, par exemple).
 */
export async function mesurerTextes(page: Page, ignorer = '.logo h1'): Promise<TexteMesure[]> {
  // Un écran ou une ligne encore en train d'apparaître est à moitié transparent : on mesure une fois les
  // apparitions finies (les animations sans fin, comme la main fantôme, ne comptent pas).
  await page.evaluate(async () => {
    // Les écrans retirent leur classe d'entrée deux images après leur création : on laisse le fondu démarrer.
    for (let k = 0; k < 4 || (k < 40 && document.querySelector('.entree')); k++) await new Promise((r) => requestAnimationFrame(r));
    const finies = document.getAnimations().filter((a) => Number.isFinite(a.effect?.getComputedTiming().endTime ?? Infinity)).map((a) => a.finished.catch(() => undefined));
    await Promise.race([Promise.all(finies), new Promise((r) => setTimeout(r, 4000))]);
  });
  return page.evaluate((horsMesure) => {
    type C = { r: number; g: number; b: number; a: number };
    const lire = (c: string): C => {
      const m = (c.match(/[\d.]+/g) ?? []).map(Number);
      return { r: m[0] ?? 0, g: m[1] ?? 0, b: m[2] ?? 0, a: m.length > 3 ? (m[3] ?? 1) : 1 };
    };
    const poser = (h: C, b: C): C => ({ r: h.r * h.a + b.r * (1 - h.a), g: h.g * h.a + b.g * (1 - h.a), b: h.b * h.a + b.b * (1 - h.a), a: 1 });
    const lum = ({ r, g, b }: C): number => {
      const f = (v: number): number => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4);
      return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
    };
    const rapport = (a: C, b: C): number => {
      const [haut, bas] = [lum(a), lum(b)].sort((x, y) => y - x) as [number, number];
      return (haut + 0.05) / (bas + 0.05);
    };
    const EXTREMES: C[] = [{ r: 255, g: 255, b: 255, a: 1 }, { r: 0, g: 0, b: 0, a: 1 }];
    const res: { texte: string; classe: string; rapport: number }[] = [];
    const marcheur = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    const vus = new Set<Element>();
    for (let n = marcheur.nextNode(); n; n = marcheur.nextNode()) {
      const t = (n.textContent ?? '').trim();
      const el = n.parentElement;
      if (!t || !el || vus.has(el)) continue;
      vus.add(el);
      if (el.closest('.sortie, .cache, #chargement, .envol, .toast.fin, .voile-nuit.fin') || (horsMesure && el.closest(horsMesure))) continue;
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) continue;
      const chaine: Element[] = [];
      for (let e: Element | null = el; e; e = e.parentElement) chaine.unshift(e);
      let fonds: C[] = [{ r: 46, g: 34, b: 54, a: 1 }];
      let opacite = 1;
      for (const e of chaine) {
        const s = getComputedStyle(e);
        opacite *= Number(s.opacity);
        // Tout écran du jeu repose sur une illustration (fond de l'écran ou décor voisin).
        if (e.classList.contains('ecran')) fonds = EXTREMES;
        const couleur = lire(s.backgroundColor);
        if (couleur.a > 0) fonds = fonds.map((f) => poser(couleur, f));
        const image = s.backgroundImage;
        if (image.includes('url(')) fonds = EXTREMES;
        else {
          const lineaires = image.split(/,\s*(?=(?:linear|radial)-gradient)/).filter((g) => g.startsWith('linear-gradient'));
          const arrets = lineaires.flatMap((g) => (g.match(/rgba?\([^)]+\)/g) ?? []).map(lire));
          if (arrets.length) fonds = arrets.flatMap((c) => fonds.map((f) => poser(c, f)));
        }
      }
      const encre = lire(getComputedStyle(el).color);
      encre.a *= opacite;
      const pire = Math.min(...fonds.map((f) => rapport(poser(encre, f), f)));
      res.push({ texte: t.slice(0, 30), classe: (typeof el.className === 'string' && el.className ? el.className : el.tagName).split(' ')[0] ?? '', rapport: Math.round(pire * 100) / 100 });
    }
    return res;
  }, ignorer);
}

/** Textes sous 4,5:1, dédoublonnés par classe. */
export async function textesPeuLisibles(page: Page, ignorer?: string): Promise<string[]> {
  const faibles = (await mesurerTextes(page, ignorer)).filter((t) => t.rapport < 4.5);
  return [...new Set(faibles.map((t) => `${t.classe} « ${t.texte} » ${t.rapport}:1`))];
}
