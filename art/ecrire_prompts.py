# Kevbocage : écrit prompts/*.txt pour la génération d'images (Codex).
# Usage : python3 ecrire_prompts.py && ./tout.sh
import os
os.makedirs("prompts", exist_ok=True)
T = "Fond avec une VRAIE TRANSPARENCE (canal alpha), aucun décor, aucun sol, aucune ombre portée au sol, aucun texte, aucune lettre."
SEUL = "Format carré. Le sujet SEUL, entièrement visible avec une petite marge, centré. " + T
ADN = """PROJET : « Kevbocage », jeu vidéo 2D ORIGINAL et chaleureux de vie à la ferme (cultures, saisons, villageois, artisanat), pour téléphone et ordinateur. Le joueur reprend la vieille ferme de sa grand-tante au cœur d'un bocage imaginaire, près du village de Tilleul-les-Prés, et doit restaurer le Moulin des Quatre Vents. Œuvre ORIGINALE : ne reprends aucun personnage, logo, style signature ni élément d'un jeu, film ou dessin animé existant.

STYLE VERROUILLÉ (identique pour toutes les images du jeu) : illustration 2D peinte à la GOUACHE façon livre jeunesse haut de gamme, digne d'un jeu indépendant commercial très soigné. Formes rondes et douces, silhouettes lisibles, fins contours brun chaud (#5a3b2a) légèrement irréguliers, texture de pinceau et de grain de papier discrète, ombrage doux en deux ou trois tons, lumière dorée de fin d'après-midi, petites touches de lumière crème. Palette maîtresse : crème #f6ebd3, vert sauge #8db580, vert prairie #5f9a4e, terracotta #d9774a, miel #f2b544, rose pétale #e9a3a0, bleu ciel #9cc9e0, prune du soir #5b3f5e. Ambiance : cosy, paisible, tendre, nostalgique. Pas de texte, pas de lettres, pas de chiffres, pas de signature, pas de filigrane."""
open("prompts/_ADN.txt", "w").write(ADN)


def w(i, txt):
    open(f"prompts/{i}.txt", "w").write(txt.strip() + "\n")


# ---------- Décors (portrait 2:3) ----------
FOND = "DÉCOR DE FOND en format PORTRAIT (2:3, vertical), sans personnage, sans texte."
FERME = (FOND + " La cour de la ferme vue de HAUT en légère plongée (vue de dessus à trois quarts, comme un plan illustré). "
         "En haut : la petite maison de ferme en pierre au toit de chaume, une grange rouge délavée, un puits, une boîte aux lettres. "
         "Sur les bords gauche et droit : haies bocagères, clôture de bois, arbres. En bas : un chemin de terre qui sort de l'image. "
         "TOUT LE CENTRE de l'image (environ 70 % de la largeur, de 30 % à 85 % de la hauteur) est une GRANDE PRAIRIE PLATE, UNIE et CALME, "
         "sans aucun objet, sans chemin, sans fleur marquée, prête à recevoir une grille de parcelles qui sera ajoutée par le jeu. ")
w("ferme_printemps", FERME + "SAISON PRINTEMPS : herbe vert tendre, arbres en fleurs roses et blancs, jonquilles dans les haies, ciel bleu clair et nuages ronds.")
w("ferme_ete", FERME + "SAISON ÉTÉ : herbe vert franc ensoleillée, arbres touffus, coquelicots et marguerites dans les haies, lumière chaude et dorée.")
w("ferme_automne", FERME + "SAISON AUTOMNE : herbe vert olive parsemée de feuilles mortes sur les bords, arbres roux, orange et or, citrouilles près de la grange, lumière cuivrée.")
w("ferme_hiver", FERME + "SAISON HIVER : neige douce sur les toits, les haies et les bords, la prairie centrale est couverte d'une fine neige lisse et uniforme, fumée de cheminée, lumière bleutée et rose du matin.")
w("titre", "ILLUSTRATION CLÉ D'ÉCRAN TITRE en format PORTRAIT (2:3, vertical), sans aucun texte. Un paysage de bocage au coucher du soleil : collines douces quadrillées de haies, une petite ferme au toit de chaume avec une lumière à la fenêtre, un champ de cultures en rangs, et au sommet d'une colline un vieux moulin à vent en bois aux ailes abîmées. Un chat roux est assis sur un muret au premier plan. Ciel abricot et rose avec lucioles. Le tiers SUPÉRIEUR est un ciel calme et dégagé pour y poser un logo.")
w("village", FOND + " La place du village de Tilleul-les-Prés : façades à colombages colorées (boulangerie, forge, fleuriste, mairie), une fontaine en pierre, un grand tilleul, guirlandes de fanions, pavés. La moitié INFÉRIEURE est une place pavée dégagée et calme (les villageois y seront ajoutés par le jeu). Lumière de fin d'après-midi.")
w("foret", FOND + " Le Bois des Murmures : sous-bois lumineux avec rayons de soleil obliques, vieux chênes moussus, fougères, champignons, une souche, des pierres moussues, un petit ruisseau. La moitié inférieure est une clairière calme et dégagée.")
w("marche", FOND + " L'intérieur chaleureux de l'épicerie-graineterie du village : comptoir en bois au premier plan, étagères remplies de sachets de graines, de bocaux et de paniers, sacs de toile, balance ancienne, plantes suspendues, lumière dorée par la fenêtre. Le centre et le bas restent calmes et peu chargés (des panneaux d'interface s'y poseront).")
w("atelier", FOND + " L'intérieur d'une grange transformée en atelier : établi en bois avec outils accrochés au mur, lanternes, poutres, bottes de foin, bocaux sur des étagères, poussière dorée dans la lumière. Le centre et le bas restent calmes et peu chargés (des panneaux d'interface s'y poseront).")
w("etable", FOND + " L'intérieur d'une petite étable et poulailler en bois : paille au sol, mangeoires, perchoirs, nichoirs, lumière douce entrant par une porte ouverte sur la prairie. Sans aucun animal. Le centre et le bas restent dégagés (des animaux et des panneaux seront ajoutés par le jeu).")
w("maison", FOND + " L'intérieur douillet de la maison de ferme le soir : lit en bois avec un édredon en patchwork, poêle à bois allumé, table avec une lampe à huile, tapis tressé, fenêtre sur un ciel étoilé, plantes et cadres. Lumière orangée et rassurante. Le centre et le bas restent calmes.")
w("moulin_ruine", FOND + " Le Moulin des Quatre Vents abandonné au sommet d'une colline du bocage : moulin à vent en bois et pierre, ailes cassées et toiles déchirées, toit troué, lierre, planches au sol, ciel gris doux. Mélancolique mais beau. Le moulin occupe le centre-haut ; le bas est une colline herbeuse calme.")
w("moulin_restaure", FOND + " Le Moulin des Quatre Vents entièrement restauré au sommet d'une colline du bocage : moulin à vent en bois et pierre, ailes neuves aux toiles crème qui tournent, toit réparé, fanions colorés, fleurs au pied, ciel radieux. Même cadrage : le moulin occupe le centre-haut ; le bas est une colline herbeuse calme.")
w("fin", FOND + " La grande fête des moissons de nuit au pied du moulin restauré : lanternes en papier suspendues, longues tables en bois couvertes de tartes, de fruits et de bouquets, feu de joie, ciel étoilé violet avec feux d'artifice doux. Silhouettes de villageois au loin, toutes petites et sans détail. Le bas reste calme.")

# ---------- Tuiles de sol (carrées, plein cadre) ----------
TU = "TEXTURE CARRÉE PLEIN CADRE vue strictement de DESSUS, qui remplit toute l'image jusqu'aux bords, sans bordure, sans cadre, sans objet, sans ombre de bord : "
w("tuile_herbe", TU + "herbe de prairie peinte à la gouache, vert prairie, quelques brins plus clairs.")
w("tuile_terre", TU + "terre de potager fraîchement labourée et SÈCHE, brun clair chaud, sillons doux horizontaux, mottes rondes.")
w("tuile_terre_humide", TU + "terre de potager labourée et bien ARROSÉE, brun chocolat foncé et humide, sillons doux horizontaux, petits reflets d'eau.")

# ---------- Personnages (portraits buste, alpha) ----------
P = "PORTRAIT en buste (de la taille à la tête) d'un personnage, regard tourné vers le spectateur, expression chaleureuse. "
perso = {
    "rosalie": "« Mamie Rosalie », la boulangère, femme âgée ronde et joyeuse, peau mate, chignon gris, joues roses, tablier enfariné jaune miel, tient une miche de pain.",
    "theo": "« Théo », le jeune forgeron, garçon d'environ 20 ans, peau noire, cheveux courts bouclés, tablier de cuir, manches retroussées, trace de suie sur la joue, sourire timide, marteau sur l'épaule.",
    "ninon": "« Ninon », la fleuriste, jeune femme rêveuse, taches de rousseur, cheveux roux longs ornés de fleurs, robe vert sauge, tient un bouquet de tulipes.",
    "barnabe": "« Barnabé », vieux pêcheur et conteur, grand-père à la barbe blanche fournie, bonnet rouge, ciré jaune, pipe éteinte, yeux rieurs, canne à pêche.",
    "lea": "« Léa », l'institutrice botaniste, femme d'une trentaine d'années, peau asiatique, lunettes rondes, carré noir, gilet prune, carnet d'herbier et loupe.",
    "gaspard": "« Monsieur Gaspard », le maire, homme rond et moustachu à l'allure bienveillante un peu pompeuse, peau claire, gilet à carreaux, écharpe verte de maire en bandoulière, chapeau melon.",
    "biscotte": "« Biscotte », le chat roux de la ferme, dodu, foulard vert noué au cou, assis, l'air malin et affectueux, une patte levée pour saluer.",
    "heros": "« le nouveau fermier », jeune adulte au genre volontairement neutre, peau brune, cheveux noirs courts en bataille sous un chapeau de paille, salopette en jean délavée sur une chemise crème, foulard terracotta, sourire confiant.",
}
for k, v in perso.items():
    w(k, P + v + " " + SEUL)

# ---------- Animaux ----------
w("poule", "ANIMAL en pied, vue de trois quarts : une poule rousse dodue et attendrissante, crête rouge, l'air curieux. " + SEUL)
w("vache", "ANIMAL en pied, vue de trois quarts : une vache douce et ronde, robe crème tachée de brun caramel, cloche au cou, fleur derrière l'oreille. " + SEUL)

# ---------- Planches d'objets (paysage, grille 4x3) ----------
PL = ("PLANCHE D'OBJETS pour l'inventaire du jeu (icônes peintes à la gouache, vues de trois quarts, bien lisibles en petit), format PAYSAGE (3:2). "
      "Exactement 12 objets disposés en une GRILLE RÉGULIÈRE de 4 colonnes × 3 lignes, dans l'ordre de lecture (gauche à droite, puis ligne suivante). "
      "Chaque objet est isolé, centré dans sa case, de taille comparable, bien séparé des autres par de l'espace vide : aucun objet ne touche un autre objet ni les bords de l'image. ")
FIN = "\n" + T


def planche(nom, objets):
    w(nom, PL + "\n" + "\n".join(f"{i+1}) {o}" for i, o in enumerate(objets)) + FIN)


PLANTE = "plant entier au sol dans une petite motte de terre, prêt à récolter : "
planche("planche_plantes_a", [PLANTE + x for x in [
    "radis aux fanes vertes, racines roses qui dépassent", "fraisier bas avec fleurs blanches et fraises rouges", "rame de petits pois grimpants avec cosses vertes", "touffe de tulipes roses et jaunes",
    "plant de tomates tuteuré chargé de tomates rouges", "grand pied de maïs avec épis dorés", "plant de melon rampant avec un gros melon brodé", "grand tournesol à la fleur jaune vif",
    "grosse citrouille orange sur ses feuilles", "petit cep de vigne avec grappes de raisin violet", "betteraves rouges aux feuilles veinées de rouge", "gros chou vert pommé"]])
planche("planche_plantes_b", [
    PLANTE + "chou frisé d'hiver bleu-vert givré", PLANTE + "touffe de perce-neige blancs", PLANTE + "navets d'hiver blancs et violets", PLANTE + "petit buisson de baies de givre bleu pâle scintillantes (plante imaginaire)",
    "graine tout juste semée : petite butte de terre avec une minuscule pousse", "jeune pousse à deux feuilles vertes", "jeune plant feuillu vert d'une dizaine de feuilles, sans fruit", "plant flétri, sec et brun, mort",
    "touffe de mauvaises herbes vertes", "gros caillou gris", "vieille souche d'arbre", "petit buisson de fleurs sauvages"])
planche("planche_recoltes_a", [
    "botte de trois radis roses", "trois fraises rouges brillantes", "cosses de petits pois ouvertes", "bouquet de tulipes",
    "deux tomates rouges", "épi de maïs doré à moitié épluché", "melon brodé avec une tranche ouverte orange", "fleur de tournesol coupée",
    "citrouille orange", "grappe de raisin violet", "deux betteraves rouges", "chou vert pommé"])
planche("planche_recoltes_b", [
    "chou frisé d'hiver bleu-vert", "bouquet de perce-neige", "deux navets blancs et violets", "poignée de baies de givre bleu pâle scintillantes",
    "morilles des bois", "poignée de mûres sauvages", "poignée de noisettes", "branche de houx aux baies rouges",
    "petit fagot de bûches de bois", "tas de pierres grises", "botte de foin dorée", "trois œufs bruns dans un nid de paille"])
planche("planche_artisanat", [
    "bouteille de lait en verre avec bouchon", "meule de fromage avec une part coupée", "pot de miel doré avec cuillère en bois", "pot de confiture rouge avec couvercle en tissu à carreaux",
    "bouteille de jus de raisin violet", "sac d'engrais en toile avec une pousse dessinée", "arroseur automatique de jardin en cuivre", "machine à conserves : grand bocal en verre sur socle en bois avec manivelle",
    "ruche en paille tressée avec quelques abeilles", "tonneau en bois cerclé de fer", "presse à fromage en bois", "sachet de graines en papier kraft fermé par une ficelle"])
planche("planche_ui", [
    "pièce de monnaie dorée frappée d'une feuille de chêne", "fleur-soleil d'énergie jaune et orange", "cœur rose bombé", "cœur vide en contour brun",
    "houe de jardin au manche en bois", "arrosoir en métal vert", "gant de jardinage en tissu crème", "panier en osier",
    "soleil souriant doux", "nuage de pluie avec gouttes", "nuage d'orage avec éclair", "flocon de neige"])
