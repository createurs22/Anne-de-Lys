// L'échelle des conforts (Cerveau d'Anne, section 2), du plus ferme au plus moelleux, pour le sélecteur des conforts.
// Les phrases de sensation sont des PROPOSITIONS du CTO, écrites à partir de la section 2 : à faire valider par Alex
// (et le psychologue) avant la mise en ligne. Jamais de soin ni de diagnostic.
export const CONFORTS = [
  { nom: "Accueil ferme, soutien très ferme", sensation: "Vous êtes porté, bien droit : l'épaule ne s'enfonce pas plus que le reste du corps." },
  { nom: "Accueil tonique, soutien très ferme", sensation: "Une légère douceur en surface, puis vous vous sentez tenu partout, bassin compris." },
  { nom: "Accueil ferme, soutien ferme", sensation: "Ferme et droit, sans sensation de moelleux, avec juste ce qu'il faut de confort." },
  { nom: "Accueil équilibré, soutien ferme", sensation: "Un léger moelleux au premier contact, puis un vrai soutien : le confort que préfèrent la plupart des dormeurs." },
  { nom: "Accueil équilibré, soutien équilibré", sensation: "Le juste milieu : l'épaule et la hanche se posent un peu plus, sans que vous vous enfonciez." },
  { nom: "Accueil moelleux, soutien ferme", sensation: "Un dessus moelleux qui vous enveloppe, sur un soutien qui reste ferme." },
  { nom: "Accueil moelleux, soutien équilibré", sensation: "L'effet cocooning : vous êtes enveloppé, épaules et hanches s'enfoncent doucement." },
] as const;

export const LIBELLE_CONFORT = (i: number) => CONFORTS[Math.min(7, Math.max(1, i)) - 1];
