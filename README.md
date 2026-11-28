# Clos-Fleuri · la ferme des Quatre Vents

Jeu **original** et cosy de vie à la ferme, pensé pour le téléphone (tactile) comme pour l'ordinateur.
Tu hérites de la ferme de ta grand-tante Odile, au cœur du bocage de Tilleul-les-Prés, et tu dois
restaurer le **Moulin des Quatre Vents** pour ranimer la fête des moissons.

**Jouer : https://yankamkevin.github.io/kevbocage/** (le dépôt garde son nom d’origine, « kevbocage », pour ne pas casser le lien)

## Le jeu

- **4 saisons de 12 jours**, météo (soleil, pluie, orage, neige), cycle jour/nuit, énergie.
- **16 cultures** (4 par saison), repousses, engrais, qualité argent et or, cultures qui flétrissent sans eau ou hors saison.
- **Ferme tactile** : une action « main » contextuelle (labourer → semer → arroser → récolter), et l'on peut **glisser le doigt** sur plusieurs parcelles.
- **6 villageois** avec amitié (10 cœurs), goûts, anniversaires, et 4 scènes de cœur chacun qui offrent récompenses et plans.
- **Commandes** du village, **caisse d'expédition** payée la nuit, **graineterie**, **forge** (outils améliorés), **mairie** (extensions de terres).
- **Atelier** : engrais, arroseurs automatiques, conserverie, tonneau, presse à fromage, ruche.
- **Étable** : poules et vaches à nourrir et câliner (le bonheur améliore la qualité).
- **Le moulin** : quatre chantiers (fondations, meule, ailes, festin) qui débloquent la suite, jusqu'à la fête finale.
- Musique et sons **synthétisés en direct** (Web Audio) : une boîte à musique par saison.

## Qualité

| Exigence | Mise en œuvre |
| --- | --- |
| Code typé et modulaire | TypeScript strict (`noUncheckedIndexedAccess`), cœur de simulation sans DOM (`src/core`), une vue par lieu (`src/ui/vues`), limite de 400 lignes par fichier imposée par ESLint |
| Tests nombreux | Vitest : contenu, ferme, économie, village, atelier, sauvegarde, progression, campagne complète |
| Parcours complet automatisé | Un **bot** joue des parties entières par la même API que l'interface (`jouer()`) et doit restaurer le moulin (6 graines). Playwright rejoue un parcours au doigt dans Chromium (mobile et ordinateur) jusqu'à l'écran de fin |
| CI bloquante | GitHub Actions : types, lint, tests, build, puis parcours navigateur ; le déploiement Pages n'a lieu que si tout passe |
| Sauvegarde robuste | Schéma versionné (v1 → v3) avec migrations, enveloppe à somme de contrôle, copie de secours tournante, validation champ par champ, export / import par code |
| Perf mobile | Rendu DOM incrémental (mise à jour seulement de ce qui change), images WebP redimensionnées, préchargement prioritaire, animations en `transform`, aucun canvas plein écran |

## Développement

```bash
npm install
npm run dev        # serveur local
npm test           # tests unitaires et campagne du bot
npm run e2e        # parcours navigateur (après npx vite build)
npm run ci         # tout, comme la CI
```

### Images

Les illustrations sont peintes pour le jeu (générées avec Codex à partir d'une direction artistique unique, voir `art/`).
`python3 outils/assets.py art/out public/img` convertit les PNG en WebP et découpe les planches d'objets.

---
Un jeu Kevin Creations.
