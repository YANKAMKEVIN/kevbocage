# Clos-Fleuri · la ferme des Quatre Vents

Jeu **original** et cosy de vie à la ferme, pensé pour le téléphone (tactile) comme pour l'ordinateur.
Tu hérites de la ferme de ta grand-tante Odile, au cœur du bocage de Tilleul-les-Prés, et tu dois
restaurer le **Moulin des Quatre Vents** pour ranimer la fête des moissons.

**Jouer : https://yankamkevin.github.io/kevbocage/** (le dépôt garde son nom d’origine, « kevbocage », pour ne pas casser le lien)

## Le jeu

- **4 saisons de 12 jours**, météo (soleil, pluie, orage, neige), cycle jour/nuit, énergie.
- **16 cultures** (4 par saison), repousses, engrais, qualité argent et or, cultures qui flétrissent sans eau ou hors saison.
- **Ferme tactile** : une action « main » contextuelle (labourer → semer → arroser → récolter), et l'on peut **glisser le doigt** sur plusieurs parcelles.
- **Premier geste guidé** : à l'arrivée, une main fantôme désigne une parcelle éclairée ; un toucher la laboure, la main disparaît pour de bon et Biscotte donne la suite sans bloquer le jeu.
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
| Sauvegarde robuste | Schéma versionné (v1 → v4) avec migrations, enveloppe à somme de contrôle, copie de secours tournante, validation champ par champ qui remet l'état en cohérence, quarantaine d'une sauvegarde illisible (jamais écrasée), alerte si le stockage est indisponible, export / import par code |
| Grille mobile | Un seul gros bouton sous le pouce (accueil, lettre, « Dormir », fiche du matin, fête finale), deux touchers avant de jouer, premier geste guidé, textes à 4,5:1 au moins, cibles de 44 px jusque sur un écran de 360 px, jamais la couleur seule : mesuré à chaque CI sur 412 × 915 et 360 × 640 (`e2e/grille.spec.ts`, `e2e/contraste.ts`, `tests/palette.test.ts`) |
| Perf mobile | Rendu DOM incrémental (mise à jour seulement de ce qui change), images WebP redimensionnées, préchargement prioritaire, animations en `transform`, aucun canvas plein écran (donc pas de coût lié au devicePixelRatio) ; onglet caché : musique, contexte audio et animations à l'arrêt ; redimensionnement regroupé par image. Mesure automatique en e2e (`e2e/perf.spec.ts`, processeur ralenti 4×) : réactivité d'un appui, tâches longues, calcul au repos, fuites de nœuds, d'écouteurs et de mémoire |

## Grille « top 10 mobile » (v0.4.0)

Le jeu est passé au crible d'une grille tirée de l'étude des dix jeux mobiles les plus téléchargés. Mesures prises sur deux téléphones tenus debout (412 × 915 et 360 × 640), avant et après :

| Point | Avant (0.3.0) | Après (0.4.0) |
| --- | --- | --- |
| Bouton principal de l'accueil | « Nouvelle partie », 217 × 48 px, centre à 82,6 % de la hauteur (190 × 42 px à 79,8 % sur 360 px) | « Jouer » (ou « Continuer »), 277 × 61 px à 74,9 % (242 × 53 px à 75,5 % sur 360 px), texte de 20 px réels au moins ; « Nouvelle partie » et « Options » en boutons discrets |
| Touchers avant le premier geste | 7 à 8 (lettre de 110 mots, puis trois bulles de Biscotte) | 2 (« Jouer », puis une lettre de 41 mots) ; la lettre entière se relit dans le journal |
| Premier geste | expliqué par un dialogue | main fantôme sur une parcelle éclairée, reste assombri ; un toucher laboure, la main ne revient plus (drapeau `guideFait`, sauvegarde v4) |
| Contraste des textes | bouton d'action 2,1:1 ; « Niv. » 2,9:1 ; croix 3,0:1 ; titres de l'atelier posés sur l'illustration | 4,5:1 au moins partout, alpha composé ; tout texte posé sur une illustration a sa plaque |
| Cibles tactiles sur 360 px | 39 px (boutons, onglets, interrupteurs, sac, journal, options), croix de 40 px | 44 px au moins |
| Couleur seule | ingrédient réuni ou manquant, onglet courant, jour du calendrier, bouton inactif (voile transparent) | coche, soulignement, double bord, pointillés ; vert et rouge terre distincts en protanopie (ΔE 20), deutéranopie (34) et tritanopie (80) |
| Fin de journée | fiche « Bonjour ! », bouton à 57,5 % de la hauteur | 8 titres qui varient, une phrase qui nomme la performance, lignes en file toutes les 300 ms, prochaine récompense en dernier, bouton à 74,9 % ; une nuit dehors a sa fiche courte, qui dit pourquoi |

Modules purs : `src/core/guide/guide.ts` (quoi désigner selon l'état de la partie) et `src/core/guide/praise.ts` (titres, phrase de performance, prochaine récompense), testés par `tests/guide.test.ts` et `tests/praise.test.ts`.

## Identité « Almanach et sachets de graines » (v0.5.0)

L'interface est fabriquée avec ce dont parle le jeu : le menu n'est plus posé sur l'affiche, c'est un objet du jardin.

| Choix | Réalisation |
| --- | --- |
| Matière | Papier d'almanach (#FBF0C9) à double filet pour toutes les fenêtres et plaques, liseré en tissu vichy (dégradés CSS, aucune image), sachet de graines au bord serti pour le titre et le HUD |
| Lettrage | **Gloock** pour les titres (embarquée, `src/polices/`, licence OFL), et l'écriture cursive de Tante Odile (Dancing Script) pour les consignes, conseils, dialogues et sa lettre |
| Bouton | Étiquette de pot : sommet arrondi, base droite, filet imprimé ; l'action principale est une étiquette verte plantée (piquet en pointe) |
| Verbe | **« Bêcher »** remplace « Jouer » (et « Continuer », avec la date de la partie en dessous) |
| Mouvement | Une pousse sort de l'étiquette « Bêcher » et se balance au repos (rotation seule, coupée sous `prefers-reduced-motion`) |

Le HUD emprunte la même matière : date sur un feuillet d'éphéméride, pièces et énergie sur des étiquettes de marché à œillet, sac, journal et options en sachets de graines ; outils et lieux en étiquettes de pot (l'étiquette rose levée marque la sélection). Téléphone couché, l'écran titre passe aussi en paysage : l'illustration devient une planche posée sur la nappe en vichy, le sachet au centre, les étiquettes à droite. Modules : `src/ui/habillage/` (vocabulaire, sachet, pousse) et `src/styles/habillage/` (un fichier par composant d'habillage) ; tests : `tests/habillage.test.ts`, `e2e/identite.spec.ts`.

## Appli Android

Clos-Fleuri existe aussi en appli Android (Capacitor) : plein écran, icône et écran de démarrage tirés de l'illustration du titre (la chaumière et le chat), polices et images embarquées (aucune connexion nécessaire).

- **Télécharger** : [kevbocage.apk](https://github.com/yankamkevin/kevbocage/releases/latest/download/kevbocage.apk) (dernière version publiée).
- **Bouton retour** (`src/native/retour.ts`) : il ferme la fenêtre ouverte comme Échap (sac, journal, options, boutique, dialogues des villageois qu'il fait avancer) ; sans fenêtre, il ramène à l'écran titre (partie enregistrée) ; au titre, il quitte l'appli.
- **Arrière-plan** : la partie est enregistrée, le son se coupe et les animations s'arrêtent.
- **CI** (`.github/workflows/android.yml`) : construction de l'APK, puis parcours au doigt sur un émulateur Android (`e2e/android.mjs`, parcelle labourée au doigt à travers la main fantôme) ; à chaque fusion sur `main`, l'APK est publié dans les Releases (`android-v<version>`).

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

- **Nom public et icône** : « Clos-Fleuri » ne dit ni le geste ni l'objet du jeu ; des pistes de nom et d'icône sont proposées dans la PR de la v0.4.0, à trancher.
- **Petits textes** : la scène de 720 px est réduite à 0,5 sur un téléphone de 360 px ; les plus petites légendes (noms des outils, dates) y font 7 à 9 px réels. Les agrandir demande de revoir la mise en page de la barre du haut et des cartes.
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
