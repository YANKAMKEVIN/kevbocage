import type { Saison } from '../types';

export interface DefVillageois {
  id: string;
  nom: string;
  metier: string;
  image: string;
  anniversaire: { saison: Saison; jour: number };
  aime: string[];
  apprecie: string[];
  deteste: string[];
  repliques: string[];
  /** Petites scènes débloquées à 2, 4, 6 et 8 cœurs. */
  scenes: Record<number, { texte: string[]; recompense?: { objet?: string; quantite?: number; recette?: string; pieces?: number } }>;
}

export const VILLAGEOIS: readonly DefVillageois[] = [
  {
    id: 'rosalie', nom: 'Mamie Rosalie', metier: 'Boulangère', image: 'rosalie',
    anniversaire: { saison: 'printemps', jour: 7 },
    aime: ['fraise', 'miel', 'confiture'], apprecie: ['oeuf', 'lait', 'mure', 'pois'], deteste: ['navet', 'pierre'],
    repliques: [
      'Ta grand-tante Odile venait chaque matin chercher sa baguette. Elle te ressemblait, tu sais.',
      'Le secret d’une bonne pâte ? Du temps, et quelqu’un à qui la partager.',
      'Si tu as des fraises, garde-m’en quelques-unes : j’ai une tarte en tête.',
      'Le four chauffe dès cinq heures. À mon âge, on ne dort plus beaucoup, mais on rêve encore.',
      'Le moulin donnait autrefois la farine de tout le bocage. Ah, quel parfum !',
    ],
    scenes: {
      2: { texte: ['Rosalie te tend une petite brioche encore tiède.', '« Pour te donner des forces. Odile disait toujours : on ne cultive pas le ventre vide ! »'], recompense: { objet: 'fraise', quantite: 3 } },
      4: { texte: ['« Goûte-moi ça : ma confiture de fraises, la recette de ma mère. Elle ne quitte jamais la famille… et tu en fais partie, maintenant. »'], recompense: { objet: 'confiture', quantite: 2 } },
      6: { texte: ['Rosalie sort une vieille photo : Odile et elle, jeunes, devant le moulin aux ailes neuves.', '« Si tu le relèves, je te ferai le plus grand pain du monde. »'], recompense: { pieces: 500 } },
      8: { texte: ['« Tu as redonné de la vie à ce village. Tiens, ce pot de miel de mes ruches d’antan. »'], recompense: { objet: 'miel', quantite: 3 } },
    },
  },
  {
    id: 'theo', nom: 'Théo', metier: 'Forgeron', image: 'theo',
    anniversaire: { saison: 'ete', jour: 4 },
    aime: ['mais', 'fromage', 'jus'], apprecie: ['pierre', 'tomate', 'citrouille'], deteste: ['tulipe', 'perce_neige'],
    repliques: [
      'Apporte-moi de la pierre et quelques pièces, et je rendrai tes outils dignes d’un vrai fermier.',
      'Le métal, c’est comme la terre : il faut l’écouter avant de le frapper.',
      'J’ai repris la forge de mon père l’an dernier. Je fais encore des étincelles… dans tous les sens.',
      'Un épi de maïs grillé au feu de forge, il n’y a rien de meilleur.',
    ],
    scenes: {
      2: { texte: ['Théo te montre une serpe qu’il vient de finir. « Elle est un peu tordue… mais elle coupe ! »', 'Vous riez tous les deux.'], recompense: { objet: 'pierre', quantite: 10 } },
      4: { texte: ['« J’ai cerclé un tonneau avec le fer de la forge. Prends les plans, je te fais confiance pour le construire. »'], recompense: { recette: 'tonneau' } },
      6: { texte: ['« Mon père disait que le moulin n’était pas qu’une machine. C’était le cœur du bocage. »', 'Il te tend un sac de rivets. « Pour les ailes. »'], recompense: { objet: 'bois', quantite: 20 } },
      8: { texte: ['« Merci d’être venu·e ici. Le village avait besoin de quelqu’un comme toi. Moi aussi, peut-être. »'], recompense: { objet: 'arroseur', quantite: 2 } },
    },
  },
  {
    id: 'ninon', nom: 'Ninon', metier: 'Fleuriste', image: 'ninon',
    anniversaire: { saison: 'automne', jour: 9 },
    aime: ['tulipe', 'tournesol', 'perce_neige'], apprecie: ['miel', 'houx', 'fraise'], deteste: ['citrouille', 'bois'],
    repliques: [
      'Chaque fleur a un langage. La tulipe dit : « je crois en toi ».',
      'Le bocage, c’est un jardin que personne n’a dessiné. C’est ce qui le rend parfait.',
      'Les abeilles reviendront si tu plantes des fleurs. Elles ont bonne mémoire.',
      'Tu as de la terre sous les ongles. C’est bon signe !',
    ],
    scenes: {
      2: { texte: ['Ninon glisse une fleur séchée dans ta poche. « Pour que ta maison sente le printemps toute l’année. »'], recompense: { objet: 'graine_tulipe', quantite: 6 } },
      4: { texte: ['« Les abeilles m’ont parlé de toi. Construis-leur une maison, je t’explique comment. »'], recompense: { recette: 'ruche' } },
      6: { texte: ['Ninon te montre un champ de coquelicots caché derrière la colline.', '« Personne ne connaît cet endroit. Maintenant, nous sommes deux. »'], recompense: { objet: 'engrais', quantite: 6 } },
      8: { texte: ['« J’ai tressé une couronne de fleurs pour la fête du moulin. Elle est pour toi. »'], recompense: { pieces: 800 } },
    },
  },
  {
    id: 'barnabe', nom: 'Barnabé', metier: 'Pêcheur et conteur', image: 'barnabe',
    anniversaire: { saison: 'hiver', jour: 3 },
    aime: ['melon', 'fromage', 'chou'], apprecie: ['radis', 'oeuf', 'noisette'], deteste: ['tulipe', 'confiture'],
    repliques: [
      'On raconte qu’un esprit du vent vit dans le moulin. Il attend qu’on lui rende ses ailes.',
      'J’ai pêché un brochet grand comme une barque ! Bon… comme une barquette.',
      'Le ciel se lit comme un livre, petit. Ce soir, il dit : demain, soleil.',
      'Ta grand-tante m’a battu aux cartes pendant quarante ans. Je n’ai jamais su comment.',
    ],
    scenes: {
      2: { texte: ['Barnabé te raconte la nuit où le grand orage a cassé les ailes du moulin.', '« Depuis, le vent souffle moins fort ici. Comme s’il était triste. »'], recompense: { objet: 'noisette', quantite: 4 } },
      4: { texte: ['« Un fromage bien affiné, c’est un trésor. Tiens, goûte celui de mon cousin. »'], recompense: { objet: 'fromage', quantite: 1 } },
      6: { texte: ['Barnabé t’offre un vieux compas de marine. « Pour ne jamais perdre le nord… ni le chemin de la maison. »'], recompense: { pieces: 600 } },
      8: { texte: ['« Tu es de la famille, maintenant. Odile serait fière de toi, j’en suis sûr. »'], recompense: { objet: 'fromage', quantite: 2 } },
    },
  },
  {
    id: 'lea', nom: 'Léa', metier: 'Institutrice botaniste', image: 'lea',
    anniversaire: { saison: 'ete', jour: 11 },
    aime: ['morille', 'noisette', 'baie_givre'], apprecie: ['pois', 'betterave', 'tournesol'], deteste: ['pierre', 'foin'],
    repliques: [
      'Savais-tu que la betterave contient plus de sucre que certains fruits ? Fascinant.',
      'Les enfants adorent quand je les emmène au Bois des Murmures. Moi aussi, pour être honnête.',
      'Les haies du bocage abritent des centaines d’espèces. C’est une ville miniature !',
      'J’herborise depuis vingt ans. Il me manque encore la baie de givre…',
    ],
    scenes: {
      2: { texte: ['Léa te montre son herbier. Une page est consacrée aux plantes de ta ferme.', '« Je l’ai commencée en te voyant travailler. »'], recompense: { objet: 'graine_pois', quantite: 6 } },
      4: { texte: ['« Le raisin, la baie, le miel… tout est chimie, et poésie. Tiens, des graines rares pour tes expériences. »'], recompense: { objet: 'graine_melon', quantite: 3 } },
      6: { texte: ['Léa a trouvé une graine ancienne dans les archives de l’école.', '« Elle vient du jardin d’Odile. Elle est à toi. »'], recompense: { objet: 'graine_baie_givre', quantite: 4 } },
      8: { texte: ['« Les enfants veulent tous devenir fermiers maintenant. C’est ta faute ! » dit-elle en riant.'], recompense: { pieces: 700 } },
    },
  },
  {
    id: 'gaspard', nom: 'Monsieur Gaspard', metier: 'Maire', image: 'gaspard',
    anniversaire: { saison: 'automne', jour: 2 },
    aime: ['citrouille', 'jus', 'chou_frise'], apprecie: ['melon', 'confiture', 'mais'], deteste: ['herbes', 'radis'],
    repliques: [
      'Le Moulin des Quatre Vents est notre fierté ! Enfin… il le sera de nouveau, grâce à toi.',
      'La mairie peut te céder des parcelles supplémentaires. Pour un prix tout à fait raisonnable, bien sûr.',
      'Hum, hum. Un maire doit toujours avoir un discours prêt. Et une citrouille, au cas où.',
      'Tilleul-les-Prés a été élu « village le plus paisible du canton » trois années de suite !',
    ],
    scenes: {
      2: { texte: ['Gaspard ajuste son chapeau. « Le conseil municipal a voté : tu es officiellement une habitante ou un habitant d’honneur ! »'], recompense: { pieces: 300 } },
      4: { texte: ['« Pour ton dévouement, la mairie t’offre un lot d’engrais de la coopérative. »'], recompense: { objet: 'engrais', quantite: 10 } },
      6: { texte: ['Gaspard t’emmène au grenier de la mairie, plein de vieux plans du moulin.', '« Prends ce qui peut t’aider. »'], recompense: { objet: 'bois', quantite: 30 } },
      8: { texte: ['« Je vais te confier un secret : je n’ai jamais su faire de discours. Mais pour toi, j’en écrirai un vrai. »'], recompense: { pieces: 1000 } },
    },
  },
];

const PAR_ID = new Map(VILLAGEOIS.map((v) => [v.id, v]));

export function villageois(id: string): DefVillageois {
  const v = PAR_ID.get(id);
  if (!v) throw new Error(`Villageois inconnu : ${id}`);
  return v;
}

export const PALIERS_SCENES = [2, 4, 6, 8] as const;
