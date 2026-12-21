// L'échelle des conforts (Cerveau d'Anne, section 2), du plus ferme au plus moelleux, pour le sélecteur (prompt CTO du 21/12/2026, 1.5).
// « nom » sert au profil et au catalogue ; « sensation » et « retient » sont les textes du psychologue, mot pour mot.
export const CONFORTS = [
  { nom: "Accueil ferme, soutien très ferme", sensation: "On est porté, bien droit : l'épaule ne s'enfonce pas.", retient: "un confort très ferme, bien droit" },
  { nom: "Accueil tonique, soutien très ferme", sensation: "Très ferme, avec une légère douceur en surface : on se sent tenu de partout.", retient: "très ferme, avec une légère douceur en surface" },
  { nom: "Accueil ferme, soutien ferme", sensation: "Ferme et droit, avec un peu de confort dessus.", retient: "un confort ferme" },
  { nom: "Accueil équilibré, soutien ferme", sensation: "Un léger moelleux au premier contact, puis un vrai soutien. Le confort que préfèrent la plupart des dormeurs.", retient: "un accueil équilibré, avec un vrai soutien" },
  { nom: "Accueil équilibré, soutien équilibré", sensation: "Le juste milieu : l'épaule s'enfonce un peu, le bassin reste tenu.", retient: "le juste milieu, ni trop ferme ni trop moelleux" },
  { nom: "Accueil moelleux, soutien ferme", sensation: "On s'enfonce doucement, puis le matelas vous soutient.", retient: "un accueil moelleux sur un soutien ferme" },
  { nom: "Accueil moelleux, soutien équilibré", sensation: "L'effet cocooning : on est enveloppé, sans point de pression.", retient: "l'effet cocooning" },
] as const;

export const LIBELLE_CONFORT = (i: number) => CONFORTS[Math.min(7, Math.max(1, i)) - 1];
