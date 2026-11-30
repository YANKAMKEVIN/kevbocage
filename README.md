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
| Tests nombreux | Vitest : contenu, ferme, saisons et pousse exacte de chaque culture, météo, anniversaires, animaux, commandes, machines, quêtes, économie, sauvegarde (fuzz de corruption), campagne complète |
| Parcours complet automatisé | Un **bot** joue des parties entières par la même API que l'interface (`jouer()`) et doit restaurer le moulin (6 graines), puis **deux années complètes** avec des invariants vérifiés après chaque action (argent jamais négatif, aucun objet fantôme, action refusée sans effet). Un **joueur chaotique** envoie des milliers d'actions absurdes. Playwright rejoue un parcours dans Chromium (mobile et ordinateur) jusqu'à l'écran de fin, plus des gestes tactiles réels (tap, glissé). Le bot atteint aussi les 10 cœurs avec chaque villageois et voit toutes les scènes |
| Visuel | Captures de référence de 6 écrans (titre, ferme, graines, village, bois, moulin) sur téléphone et ordinateur, comparées à chaque CI (`e2e/captures.spec.ts`) |
| Clavier et doigt | Tout se joue au clavier (`e2e/clavier.spec.ts`) : Tab et Entrée/Espace sur chaque bouton, grille parcourue aux flèches (un seul arrêt de tabulation), fenêtres qui gardent le focus (Échap ferme, le focus revient au bouton d'origine), dialogues qui avancent à Entrée, focus conservé quand une liste se reconstruit, anneau de focus visible, parcelles décrites aux lecteurs d'écran. Au doigt, chaque bouton mesure au moins 44 px réels sur téléphone (`e2e/cibles.spec.ts`) |
| CI bloquante | GitHub Actions : types, lint, tests, build, puis parcours navigateur ; le déploiement Pages n'a lieu que si tout passe |
| Sauvegarde robuste | Schéma versionné (v1 → v3) avec migrations, enveloppe à somme de contrôle, copie de secours tournante, validation champ par champ qui remet l'état en cohérence, quarantaine d'une sauvegarde illisible (jamais écrasée), alerte si le stockage est indisponible, export / import par code |
| Perf mobile | Rendu DOM incrémental (mise à jour seulement de ce qui change), images WebP redimensionnées, préchargement prioritaire, animations en `transform`, aucun canvas plein écran (donc pas de coût lié au devicePixelRatio) ; onglet caché : musique, contexte audio et animations à l'arrêt ; redimensionnement regroupé par image. Mesure automatique en e2e (`e2e/perf.spec.ts`, processeur ralenti 4×) : réactivité d'un appui, tâches longues, calcul au repos, fuites de nœuds, d'écouteurs et de mémoire |

## Appli Android

Clos-Fleuri existe aussi en appli Android (Capacitor) : plein écran, icône et écran de démarrage tirés de l'illustration du titre (la chaumière et le chat), polices et images embarquées (aucune connexion nécessaire).

- **Télécharger** : [kevbocage.apk](https://github.com/yankamkevin/kevbocage/releases/latest/download/kevbocage.apk) (dernière version publiée).
- **Bouton retour** (`src/native/retour.ts`) : il ferme la fenêtre ouverte comme Échap (sac, journal, options, boutique, dialogues de Biscotte qu'il fait avancer) ; sans fenêtre, il ramène à l'écran titre (partie enregistrée) ; au titre, il quitte l'appli.
- **Arrière-plan** : la partie est enregistrée, le son se coupe et les animations s'arrêtent.
- **CI** (`.github/workflows/android.yml`) : construction de l'APK, puis parcours au doigt sur un émulateur Android (`e2e/android.mjs`, parcelle labourée au doigt) ; à chaque fusion sur `main`, l'APK est publié dans les Releases (`android-v<version>`).

```bash
npm run mobile:sync     # build + contrôle de dist/ + copie dans android/
npm run mobile:icones   # icônes et écran de démarrage depuis public/img/titre.webp
npm run mobile:apk      # APK signé (clé fournie par KEV_KEYSTORE)
npm run mobile:test     # parcours au doigt sur un Android branché (adb)
```

Signature : `bash mobile/creer-cle.sh kevbocage` crée la clé et l'enregistre dans les secrets GitHub (jamais dans le dépôt).

## Appli iOS

Le même jeu existe en appli iPhone et iPad (Capacitor), construite et lancée sur un simulateur iPhone à chaque PR (`.github/workflows/ios.yml`, `e2e/ios.mjs`).

- **Usages d'iOS** : plein écran sans barre d'état, indicateur d'accueil discret (un premier glisser du bas ne quitte pas la partie par mégarde), interface hors de l'encoche et de la barre d'accueil (`env(safe-area-inset-*)`), pas de rebond de la page. Le **glisser depuis le bord gauche** fait ce que fait le bouton retour d'Android ; l'appli ne se ferme jamais d'elle-même (règle de l'App Store). En arrière-plan, la partie se met en pause.
- **Icône et démarrage** : `npm run mobile:icones-ios` (même source que l'icône Android).
- **Version** : `npm run mobile:ios` reprend la version de `package.json` (et le numéro de build, comme le versionCode d'Android).

```bash
npm run mobile:ios      # jeu construit -> ios/ (Mac avec Xcode pour la suite)
open ios/App/App.xcodeproj
```

**Ce qu'il reste à faire de ton côté (Kevin)** : sans compte Apple Developer (99 $ par an), l'appli n'est pas signée ; elle tourne sur le simulateur mais ne s'installe ni sur un vrai iPhone, ni sur TestFlight, ni sur l'App Store. Avec le compte, il faudra créer l'identifiant `dev.kevin.kevbocage` dans App Store Connect et ajouter aux secrets du dépôt le certificat de distribution et une clé d'API App Store Connect ; la CI pourra alors publier sur TestFlight.

## À décider par Kevin

- **Téléphone couché (paysage)** : la scène est pensée en portrait et se réduit pour tenir en hauteur. Sur un téléphone couché (915×412), tout est affiché au tiers de sa taille : les boutons ne font plus que 24 à 25 px au doigt (45 px et plus en portrait). L'appli Android suit pourtant la rotation (`fullUser`). Deux voies : bloquer l'appli et le site en portrait, ou dessiner une vraie mise en page paysage (barre de navigation sur le côté).
- **Amitié** : elle monte d'environ 100 points par jour quand on parle et offre un cadeau aimé chaque jour ; les 10 cœurs arrivent donc vite. À ralentir ou non (équilibrage).

## Développement

```bash
npm install
npm run dev        # serveur local
npm test           # tests unitaires et campagne du bot
npm run e2e        # parcours navigateur (après npx vite build) ; PW_PORT=5xxx pour changer de port
npm run ci         # tout, comme la CI
npx playwright test captures --update-snapshots  # après un changement visuel voulu
```

### Images

Les illustrations sont peintes pour le jeu (générées avec Codex à partir d'une direction artistique unique, voir `art/`).
`python3 outils/assets.py art/out public/img` convertit les PNG en WebP et découpe les planches d'objets.

---
Un jeu Kevin Creations.
