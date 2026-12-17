// Catalogue d'Anne de Lys — prix de vente conseillés TTC Cofel au 1er janvier 2027,
// éco-participation incluse (tarifs Epeda « Art Déco », « Dédicace GG », « Dédicace Calliste »,
// « Compléments »). Source : dossier Drive « tarifs 2027 ».
// Règle du site (15/12/2026) : à terme, les prix seront ajustés chaque jour au plus bas du marché.
// En attendant, Anne affiche ces prix conseillés.
// Les compléments Epeda (oreillers, couettes, surmatelas, protections) ne sont PAS fabriqués en France.

export type Categorie =
  | "matelas"
  | "sommier"
  | "surmatelas"
  | "oreiller"
  | "couette"
  | "protection"
  | "tete_de_lit"
  | "pieds";

export type Produit = {
  ref: string;
  nom: string;
  marque: string;
  collection: string;
  categorie: Categorie;
  confort?: string; // ex. « accueil équilibré, soutien ferme »
  fabriqueEnFrance: boolean;
  description: string;
  prix: Record<string, number>; // clé = dimension « 160x200 », « 2x80x200 », « 65x65 », « unique »
};

// Grilles matelas : largeurs 70 à 160 en 190, 80 à 200 en 200.
function grilleArtDeco(l190: number[], l200: number[]) {
  const p: Record<string, number> = {};
  [70, 80, 90, 100, 120, 140, 160].forEach((w, i) => (p[`${w}x190`] = l190[i]));
  [80, 90, 100, 120, 140, 160, 180, 200].forEach((w, i) => (p[`${w}x200`] = l200[i]));
  return p;
}
function grilleDedicace(l190: number[], l200: number[]) {
  const p: Record<string, number> = {};
  [70, 80, 90, 100, 110, 120, 130, 140, 150, 160].forEach((w, i) => (p[`${w}x190`] = l190[i]));
  const w200 = [80, 90, 100, 120, 140, 150, 160, 180, 200];
  w200.forEach((w, i) => (p[`${w}x200`] = l200[i]));
  return p;
}
// Sommiers Art Déco : 190 = 70..160 + 2x80 ; 200 = 80..160 + 2x80, 2x90, 2x100.
function grilleSommier(l190: number[], l200: number[]) {
  const p: Record<string, number> = {};
  [70, 80, 90, 100, 120, 140, 160].forEach((w, i) => (p[`${w}x190`] = l190[i]));
  p["2x80x190"] = l190[7];
  [80, 90, 100, 120, 140, 160].forEach((w, i) => (p[`${w}x200`] = l200[i]));
  p["2x80x200"] = l200[6];
  p["2x90x200"] = l200[7];
  p["2x100x200"] = l200[8];
  return p;
}

const ressortsArtDeco = "ressorts ensachés multi-air (90 % acier recyclé), fabriqué en France (Normandie)";
const ressortsDedicace =
  "capitonnage fait main, laine Mérinos d'Arles, certification Origine France Garantie, fabriqué en France (Normandie)";

export const CATALOGUE: Produit[] = [
  // ——— Matelas Art Déco ———
  {
    ref: "gatsby", nom: "Gatsby", marque: "Epeda", collection: "Art Déco", categorie: "matelas",
    confort: "accueil ferme, soutien ferme", fabriqueEnFrance: true,
    description: `580 ${ressortsArtDeco}, 3 zones, 25 cm, mousse Ond'Air, face hiver laine du Limousin, face été lin et chanvre de France. Le moins cher des matelas vraiment bien faits.`,
    prix: grilleArtDeco([679, 679, 738, 935, 935, 984, 1230], [738, 787, 984, 984, 1033, 1230, 1426, 1722]),
  },
  {
    ref: "marquette", nom: "Marquette", marque: "Epeda", collection: "Art Déco", categorie: "matelas",
    confort: "accueil équilibré, soutien ferme", fabriqueEnFrance: true,
    description: `580 ${ressortsArtDeco}, 3 zones, 26 cm, 1 cm de mémoire de forme en surface, laine du Limousin / lin et chanvre. Un soutien ferme avec juste ce qu'il faut de douceur.`,
    prix: grilleArtDeco([787, 787, 855, 1084, 1084, 1141, 1427], [855, 913, 1141, 1141, 1198, 1427, 1655, 1996]),
  },
  {
    ref: "orpheon", nom: "Orphéon", marque: "Epeda", collection: "Art Déco", categorie: "matelas",
    confort: "accueil moelleux, soutien ferme", fabriqueEnFrance: true,
    description: `650 ${ressortsArtDeco}, 3 zones, 27 cm, 2 cm de latex naturel. On s'enfonce doucement, puis le latex soutient. Best-seller du moelleux, peu de risque de trop s'enfoncer.`,
    prix: grilleArtDeco([867, 867, 942, 1193, 1193, 1256, 1570], [942, 1005, 1256, 1256, 1319, 1570, 1821, 2198]),
  },
  {
    ref: "dauphine", nom: "Dauphine", marque: "Epeda", collection: "Art Déco", categorie: "matelas",
    confort: "accueil ferme, soutien très ferme", fabriqueEnFrance: true,
    description: `700 ${ressortsArtDeco}, 3 zones, 27 cm, laine du Limousin et Mérinos d'Arles / lin et chanvre. Le plus ferme de la collection, ferme au sens noble.`,
    prix: grilleArtDeco([925, 925, 1006, 1274, 1274, 1341, 1677], [1006, 1073, 1341, 1341, 1408, 1677, 1945, 2347]),
  },
  {
    ref: "molitor", nom: "Molitor", marque: "Epeda", collection: "Art Déco", categorie: "matelas",
    confort: "accueil enveloppant, soutien équilibré", fabriqueEnFrance: true,
    description: `650 ${ressortsArtDeco}, 3 zones, 29 cm, 6 cm de mémoire de forme. Épouse la morphologie, sans point d'appui, avec la ventilation des ressorts dessous. Si le client a très chaud la nuit, préférer Perséides.`,
    prix: grilleArtDeco([1054, 1054, 1145, 1450, 1450, 1527, 1909], [1145, 1222, 1527, 1527, 1604, 1909, 2214, 2672]),
  },
  {
    ref: "bassinot", nom: "Bassinot", marque: "Epeda", collection: "Art Déco", categorie: "matelas",
    confort: "accueil équilibré, soutien ferme", fabriqueEnFrance: true,
    description: `720 ${ressortsArtDeco}, 3 zones, 29 cm, capitonnage fait main, Plumil et laine Mérinos d'Arles / lin et chanvre. Meilleure vente : le confort polyvalent de qualité hôtelière. « Si on a peur de se tromper, c'est ça qu'il faut prendre. »`,
    prix: grilleArtDeco([1212, 1212, 1317, 1668, 1668, 1756, 2195], [1317, 1405, 1756, 1756, 1844, 2195, 2546, 3073]),
  },
  {
    ref: "macassar", nom: "Macassar", marque: "Epeda", collection: "Art Déco", categorie: "matelas",
    confort: "accueil moelleux, soutien équilibré", fabriqueEnFrance: true,
    description: `800 ${ressortsArtDeco}, 5 zones, 31 cm, 3 cm de latex naturel, capitonnage fait main, deux faces Plumil et Mérinos. Le sommet de la collection : moelleux et latex naturel.`,
    prix: grilleArtDeco([1418, 1418, 1543, 1954, 1954, 2056, 2570], [1543, 1645, 2056, 2056, 2159, 2570, 2982, 3599]),
  },
  // ——— Matelas Dédicace ———
  {
    ref: "galactique", nom: "Galactique", marque: "Epeda", collection: "Dédicace", categorie: "matelas",
    confort: "accueil tonique, soutien très ferme", fabriqueEnFrance: true,
    description: `1 000 ressorts ensachés, 7 zones, 32 cm, faces été/hiver, ${ressortsDedicace}. Le meilleur très ferme : on sent que le matelas tient la colonne.`,
    prix: grilleDedicace([1872, 1872, 2035, 2577, 2577, 2577, 2713, 2713, 3499, 3499], [2035, 2170, 2713, 2713, 2849, 3499, 3499, 3934, 4748]),
  },
  {
    ref: "calliste", nom: "Calliste", marque: "Epeda", collection: "Dédicace", categorie: "matelas",
    confort: "accueil équilibré, soutien ferme", fabriqueEnFrance: true,
    description: `1 000 ressorts ensachés, 7 zones, 32 cm, 2 faces, ${ressortsDedicace}. Meilleure vente Dédicace : ferme sans être dur, équilibré sans être mou. La certitude de ne pas se tromper pour 10 ans.`,
    prix: grilleDedicace([1872, 1872, 2035, 2577, 2577, 2577, 2713, 2713, 3499, 3499], [2035, 2170, 2713, 2713, 2849, 3499, 3499, 3934, 4748]),
  },
  {
    ref: "morphee", nom: "Morphée", marque: "Epeda", collection: "Dédicace", categorie: "matelas",
    confort: "accueil équilibré (tendance moelleux), soutien ferme", fabriqueEnFrance: true,
    description: `1 000 ressorts ensachés, 7 zones, 33 cm, 3,5 cm de mémoire de forme à cœur, ${ressortsDedicace}. Épouse la morphologie sur un vrai soutien ferme ; la laine Mérinos thermorégule.`,
    prix: grilleDedicace([2374, 2374, 2581, 3269, 3269, 3269, 3441, 3441, 4427, 4427], [2581, 2752, 3441, 3441, 3613, 4427, 4427, 4990, 6022]),
  },
  {
    ref: "perseides", nom: "Perséides", marque: "Epeda", collection: "Dédicace", categorie: "matelas",
    confort: "accueil moelleux, soutien ferme", fabriqueEnFrance: true,
    description: `1 000 ressorts ensachés, 7 zones, 33 cm, 4 cm de latex naturel, faces été/hiver, ${ressortsDedicace}. Moelleux en surface, ferme en profondeur ; idéal si l'on a chaud.`,
    prix: grilleDedicace([2374, 2374, 2581, 3269, 3269, 3269, 3441, 3441, 4427, 4427], [2581, 2752, 3441, 3441, 3613, 4427, 4427, 4990, 6022]),
  },
  {
    ref: "lyrides", nom: "Lyrides", marque: "Epeda", collection: "Dédicace", categorie: "matelas",
    confort: "accueil équilibré, soutien équilibré", fabriqueEnFrance: true,
    description: `1 200 ressorts ensachés + micro-pockets, 7 zones, 32 cm, 5 cm de matière alvéolaire au graphite, 1 face, ${ressortsDedicace}. Le juste milieu ; absorbe les mouvements du partenaire.`,
    prix: grilleDedicace([2709, 2709, 2946, 3731, 3731, 3731, 3927, 3927, 5041, 5041], [2946, 3142, 3927, 3927, 4124, 5041, 5041, 5695, 6873]),
  },
  {
    ref: "astree", nom: "Astrée", marque: "Epeda", collection: "Dédicace", categorie: "matelas",
    confort: "accueil moelleux, soutien équilibré", fabriqueEnFrance: true,
    description: `1 350 ressorts ensachés + micro-pockets, 7 zones, 33 cm, 8 cm de matière Ultra Cocooning, 1 face, ${ressortsDedicace}. L'effet cocooning des grands hôtels, avec un maintien sérieux dessous.`,
    prix: grilleDedicace([3006, 3006, 3267, 4138, 4138, 4138, 4356, 4356, 5570, 5570], [3267, 3485, 4356, 4356, 4574, 5570, 5570, 6316, 7623]),
  },
  {
    ref: "cassiopee", nom: "Cassiopée", marque: "Epeda", collection: "Dédicace", categorie: "matelas",
    confort: "accueil moelleux, soutien équilibré", fabriqueEnFrance: true,
    description: `1 750 ressorts 2 en 1 + micro-pockets, 7 zones, 34 cm, 7,7 cm de latex naturel Talalay, 1 face, ${ressortsDedicace}. Le sommet de la gamme, sans compromis.`,
    prix: { "160x200": 8570 }, // autres dimensions : grille à intégrer
  },
  // ——— Sommiers ———
  {
    ref: "unic", nom: "Unic", marque: "Epeda", collection: "Sommiers Art Déco", categorie: "sommier",
    confort: "ferme, lattes rigides", fabriqueEnFrance: true,
    description: "Sommier tapissier à 12 lattes en bois massif, 14 cm, tissu gris foncé. L'essentiel, sans coloris au choix.",
    prix: grilleSommier([320, 320, 342, 433, 433, 456, 547, 639], [342, 365, 443, 443, 511, 547, 685, 730, 885]),
  },
  {
    ref: "noyer-ferme", nom: "Noyer Ferme", marque: "Epeda", collection: "Sommiers Art Déco", categorie: "sommier",
    confort: "ferme, lattes rigides", fabriqueEnFrance: true,
    description: "Sommier tapissier extra-plat 15 cm, 12 lattes bois massif, 21 coloris. Idéal pour garder son bois de lit ; option coins ronds pour les lits de style.",
    prix: grilleSommier([419, 419, 449, 569, 569, 599, 719, 838], [449, 479, 581, 581, 671, 778, 898, 958, 1162]),
  },
  {
    ref: "noyer-medium", nom: "Noyer Medium", marque: "Epeda", collection: "Sommiers Art Déco", categorie: "sommier",
    confort: "medium, lattes multiplis", fabriqueEnFrance: true,
    description: "Sommier tapissier 16 cm, lattes multiplis 3 zones, 21 coloris. Plus de souplesse pour les conforts qui tendent vers le moelleux.",
    prix: grilleSommier([449, 449, 481, 609, 609, 641, 769, 898], [481, 513, 622, 622, 718, 834, 962, 1026, 1244]),
  },
  {
    ref: "suite-ferme", nom: "Suite Ferme", marque: "Epeda", collection: "Sommiers Art Déco", categorie: "sommier",
    confort: "ferme, lattes rigides", fabriqueEnFrance: true,
    description: "Sommier tapissier 18 cm, coins ronds, pieds rentrés, 12 lattes rigides, 21 coloris. Le sommier à privilégier avec les matelas Art Déco aux conforts fermes et équilibrés fermes.",
    prix: grilleSommier([449, 449, 481, 609, 609, 641, 769, 898], [481, 513, 622, 622, 718, 834, 962, 1026, 1244]),
  },
  {
    ref: "suite-medium", nom: "Suite Medium", marque: "Epeda", collection: "Sommiers Art Déco", categorie: "sommier",
    confort: "medium, lattes multiplis", fabriqueEnFrance: true,
    description: "Sommier tapissier 18 cm, coins ronds, pieds rentrés, lattes multiplis 3 zones, 21 coloris. Pour les conforts plus moelleux.",
    prix: grilleSommier([549, 549, 589, 745, 745, 784, 941, 1098], [589, 627, 761, 761, 878, 1020, 1177, 1254, 1521]),
  },
  {
    ref: "celeste", nom: "Céleste", marque: "Epeda", collection: "Dédicace", categorie: "sommier",
    confort: "medium, lattes multiplis", fabriqueEnFrance: true,
    description: "Sommier Dédicace 22 cm, 2 × 20 lattes multiplis, 3 zones, 10 finitions assorties aux matelas Dédicace.",
    prix: {
      "80x190": 869, "90x190": 931, "140x190": 1241, "160x190": 1489, "2x80x190": 1738,
      "80x200": 931, "90x200": 993, "100x200": 1204, "140x200": 1390, "160x200": 1613,
      "2x80x200": 1862, "2x90x200": 1986, "2x100x200": 2408,
    },
  },
  {
    ref: "univers", nom: "Univers", marque: "Epeda", collection: "Dédicace", categorie: "sommier",
    confort: "équilibré, ressorts ensachés", fabriqueEnFrance: true,
    description: "Sommier Dédicace 22 cm à 690 ressorts (en 160 × 200), 3 zones. Le sommier à ressorts pour prolonger l'accueil des matelas Dédicace.",
    prix: {
      "80x190": 869, "90x190": 931, "140x190": 1241, "160x190": 1489, "2x80x190": 1738,
      "80x200": 931, "90x200": 993, "100x200": 1204, "140x200": 1390, "160x200": 1613,
      "2x80x200": 1862, "2x90x200": 1986, "2x100x200": 2408,
    },
  },
  {
    ref: "coffre-prodige", nom: "Coffre Prodige", marque: "Epeda", collection: "Sommiers coffres", categorie: "sommier",
    confort: "ferme, plateau à structure acier", fabriqueEnFrance: false,
    description: "Sommier coffre tapissé, hauteur 34 cm, 2 vérins, 5 coloris. Pour qui a besoin de rangement.",
    prix: { "140x190": 1427, "160x200": 1713, "2x80x200": 2056, "180x200": 2159 },
  },
  {
    ref: "coffre-elite", nom: "Coffre Élite", marque: "Epeda", collection: "Sommiers coffres", categorie: "sommier",
    confort: "très ferme, plateau rigide acier", fabriqueEnFrance: false,
    description: "Sommier coffre tapissé haut de gamme, 34 cm, poignée et angles en bois massif, 5 coloris.",
    prix: { "140x190": 1699, "160x200": 1956, "2x80x200": 2291 },
  },
  // ——— Surmatelas ———
  {
    ref: "actif-memo", nom: "Surmatelas Actif Mémo", marque: "Epeda", collection: "Origines", categorie: "surmatelas",
    confort: "doux et enveloppant, mémoire de forme 5 cm", fabriqueEnFrance: false,
    description: "5 cm de mousse à mémoire de forme 40 kg/m³, dessous antidérapant. Un surconfort enveloppant, moins de points de pression.",
    prix: { "90x190": 347, "140x190": 441, "80x200": 335, "90x200": 353, "140x200": 448, "160x200": 501, "180x200": 592 },
  },
  {
    ref: "sublime", nom: "Surmatelas Sublime", marque: "Epeda", collection: "Origines", categorie: "surmatelas",
    confort: "enveloppant, mémoire de forme 3 cm + fibres", fabriqueEnFrance: false,
    description: "6 cm : plaque de mémoire de forme 3 cm sous une enveloppe matelassée garnie de fibres, déhoussable, antidérapant.",
    prix: { "80x200": 445, "90x190": 467, "140x190": 584, "160x200": 657, "180x200": 784 },
  },
  {
    ref: "bruine", nom: "Surmatelas Bruine", marque: "Epeda", collection: "Dédicace", categorie: "surmatelas",
    confort: "moelleux, 9 cm Ultra Cocooning", fabriqueEnFrance: false,
    description: "9 cm de matière alvéolaire Ultra Cocooning, deux faces laine du Limousin et Mérinos d'Arles, assorti aux matelas Dédicace. Le vrai changement de confort vers le moelleux.",
    prix: { "80x190": 746, "90x190": 811, "120x190": 1027, "140x190": 1081, "80x200": 811, "90x200": 865, "100x200": 1081, "120x200": 1081, "140x200": 1135, "160x200": 1356, "180x200": 1567, "200x200": 1892 },
  },
  // ——— Oreillers ———
  {
    ref: "oreiller-percale", nom: "Oreiller Le Percale", marque: "Epeda", collection: "Origines", categorie: "oreiller",
    confort: "médium, synthétique", fabriqueEnFrance: false,
    description: "Enveloppe percale de coton, fibres creuses siliconées, lavable à 40 °C. Pour dormir sur le côté ou le dos ; convient aux allergiques.",
    prix: { "65x65": 99, "50x70": 99 },
  },
  {
    ref: "oreiller-plumelle", nom: "Oreiller Plumelle", marque: "Epeda", collection: "Origines", categorie: "oreiller",
    confort: "médium, 50 % duvet", fabriqueEnFrance: false,
    description: "50 % duvet, 50 % plumettes de canard, enveloppe coton sergé, lavable à 40 °C. Toutes positions ; le confort aérien des hôtels.",
    prix: { "65x65": 256, "50x70": 256 },
  },
  {
    ref: "oreiller-signature", nom: "Oreiller Signature", marque: "Epeda", collection: "Origines", categorie: "oreiller",
    confort: "moelleux, 70 % duvet", fabriqueEnFrance: false,
    description: "70 % duvet, 30 % plumettes de canard, enveloppe coton sergé. Le plus moelleux, l'oreiller « qu'on attend ».",
    prix: { "65x65": 284, "50x70": 284 },
  },
  // ——— Couettes ———
  {
    ref: "couette-minuit-mi-saison", nom: "Couette Minuit mi-saison", marque: "Epeda", collection: "Origines", categorie: "couette",
    confort: "tempérée, synthétique 300 g/m²", fabriqueEnFrance: false,
    description: "Percale de coton, fibres creuses siliconées 300 g/m², lavable à 40 °C.",
    prix: { "140x200": 156, "220x240": 256, "240x260": 299 },
  },
  {
    ref: "couette-minuit-hiver", nom: "Couette Minuit hiver", marque: "Epeda", collection: "Origines", categorie: "couette",
    confort: "chaude, synthétique 400 g/m²", fabriqueEnFrance: false,
    description: "Percale de coton, fibres creuses siliconées 400 g/m², lavable à 40 °C.",
    prix: { "140x200": 170, "220x240": 270, "240x260": 327 },
  },
  {
    ref: "couette-esprit-hotel-mi-saison", nom: "Couette Esprit Hôtel mi-saison", marque: "Epeda", collection: "Origines", categorie: "couette",
    confort: "tempérée, fibre soufflée gonflante 300 g/m²", fabriqueEnFrance: false,
    description: "Percale de coton 91 fils/cm², fibre soufflée très gonflante façon duvet, lavable à 40 °C.",
    prix: { "140x200": 227, "220x240": 356, "240x260": 427 },
  },
  {
    ref: "couette-esprit-hotel-hiver", nom: "Couette Esprit Hôtel hiver", marque: "Epeda", collection: "Origines", categorie: "couette",
    confort: "chaude, fibre soufflée gonflante 400 g/m²", fabriqueEnFrance: false,
    description: "Percale de coton 91 fils/cm², fibre soufflée très gonflante façon duvet, 400 g/m², lavable à 40 °C.",
    prix: { "140x200": 241, "220x240": 370, "240x260": 441 },
  },
  // ——— Protections ———
  {
    ref: "protege-absorbant", nom: "Protège-matelas coton absorbant", marque: "Epeda", collection: "Origines", categorie: "protection",
    confort: "absorbant, molleton 100 % coton", fabriqueEnFrance: false,
    description: "Molleton 100 % coton 220 g/m², traitement anti-acariens d'origine végétale, forme drap-housse (matelas de 26 à 36 cm). Le choix si l'on a chaud la nuit.",
    prix: { "80x200": 99, "90x200": 99, "140x200": 113, "160x200": 120, "180x200": 139 },
  },
  {
    ref: "protege-impermeable", nom: "Protège-matelas coton imperméable et respirant", marque: "Epeda", collection: "Origines", categorie: "protection",
    confort: "imperméable, respirant, silencieux", fabriqueEnFrance: false,
    description: "Molleton 100 % coton, envers polyuréthane étanche et respirant, ne fait pas de bruit. Protège le mieux le matelas (une tache peut faire refuser la garantie).",
    prix: { "80x200": 103, "90x200": 103, "100x200": 111, "140x200": 127, "160x200": 150, "180x200": 153, "200x200": 170 },
  },
  // ——— Têtes de lit ———
  {
    ref: "tdl-altesse", nom: "Tête de lit Altesse", marque: "Epeda", collection: "Têtes de lit déco", categorie: "tete_de_lit",
    fabriqueEnFrance: true,
    description: "Hauteur 120 cm, épaisseur 8 cm, repose au sol ou se fixe au mur, passage de plinthe. 21 coloris assortis aux sommiers.",
    prix: { "140": 552, "160": 613, "180": 674 },
  },
  {
    ref: "tdl-carre-chic", nom: "Tête de lit Carré Chic", marque: "Epeda", collection: "Têtes de lit déco", categorie: "tete_de_lit",
    fabriqueEnFrance: true,
    description: "Grands carrés cousus, hauteur 120 cm, épaisseur 6 cm, passage de plinthe. 21 coloris assortis aux sommiers.",
    prix: { "140": 552, "160": 613, "180": 674, "200": 736 },
  },
  {
    ref: "tdl-stellaire", nom: "Tête de lit Stellaire", marque: "Epeda", collection: "Dédicace", categorie: "tete_de_lit",
    fabriqueEnFrance: true,
    description: "Tête de lit Dédicace, hauteur 125 cm, épaisseur 12 cm, 10 finitions assorties aux sommiers Dédicace.",
    prix: { "140": 1536, "160": 1707, "180": 1756, "200": 2048, "220": 2219 },
  },
  {
    ref: "tdl-eclipse", nom: "Tête de lit Éclipse", marque: "Epeda", collection: "Dédicace", categorie: "tete_de_lit",
    fabriqueEnFrance: true,
    description: "Tête de lit Dédicace, hauteur 125 cm, épaisseur 8 cm, 10 finitions assorties.",
    prix: { "140": 1755, "160": 1950, "180": 2013, "200": 2340, "220": 2535 },
  },
  // ——— Pieds ———
  {
    ref: "pieds-cylindriques-17", nom: "Pieds cylindriques bois 17 cm (jeu de 4)", marque: "Epeda", collection: "Pieds", categorie: "pieds",
    fabriqueEnFrance: false, description: "Vernis clair, vernis foncé ou noyer. Pour sommiers tapissiers.",
    prix: { unique: 48 },
  },
  {
    ref: "pieds-coniques-15", nom: "Pieds coniques bois 15 cm (jeu de 4)", marque: "Epeda", collection: "Pieds", categorie: "pieds",
    fabriqueEnFrance: false, description: "Vernis clair ou noyer, style scandinave.",
    prix: { unique: 42 },
  },
  {
    ref: "pieds-centraux", nom: "2 pieds centraux réglables (10 à 20 cm)", marque: "Epeda", collection: "Pieds", categorie: "pieds",
    fabriqueEnFrance: false, description: "Obligatoires à partir de 160 cm de large (6 pieds au total).",
    prix: { unique: 40 },
  },
];

// Services Anne de Lys (décisions d'Alex, 16/12/2026)
export const SERVICES = {
  livraisonPiedImmeuble: { nom: "Livraison au pied de l'immeuble", prix: 0 },
  installationMatelas: { nom: "Installation dans la chambre + reprise (matelas seul)", prix: 79 },
  installationMatelasSommier: { nom: "Installation dans la chambre + reprise (matelas + sommier)", prix: 89 },
  installationComplete: { nom: "Installation dans la chambre + reprise (matelas + sommier + tête de lit)", prix: 99 },
} as const;

export function normaliserDimension(d: string) {
  return d.toLowerCase().replace(/\s/g, "").replace(/×/g, "x").replace(/cm/g, "");
}

export function prixPour(p: Produit, dimension?: string): number | undefined {
  if (p.prix.unique !== undefined) return p.prix.unique;
  if (!dimension) return undefined;
  const d = normaliserDimension(dimension);
  if (p.prix[d] !== undefined) return p.prix[d];
  // Largeur totale : « 2x80x200 » → 160
  const m = d.match(/^(?:(2)x)?(\d+)x(\d+)$/);
  if (!m) return undefined;
  const largeur = (m[1] ? 2 : 1) * Number(m[2]);
  const longueur = Number(m[3]);
  if (p.categorie === "tete_de_lit") return p.prix[String(largeur)];
  if (["protection", "surmatelas", "matelas"].includes(p.categorie)) {
    // un lit 2x80 se couvre d'un seul matelas / protège-matelas de 160
    const direct = p.prix[`${largeur}x${longueur}`];
    if (direct !== undefined) return direct;
    if (p.categorie === "protection" && longueur === 190) return p.prix[`${largeur}x200`];
  }
  return undefined;
}
