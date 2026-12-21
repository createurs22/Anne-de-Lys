// La pièce toujours nommée, catégorie avant le nom (Cerveau, section 19) : « le sommier Suite », « la tête de lit Prestige ».
const CATEGORIES: Record<string, [string, string]> = {
  matelas: ["le", "matelas"],
  pack: ["l'", "ensemble"],
  sommier: ["le", "sommier"],
  tete_de_lit: ["la", "tête de lit"],
  pieds: ["les", "pieds"],
  protection: ["le", "protège-matelas"],
  oreiller: ["l'", "oreiller"],
  couette: ["la", "couette"],
  matelas_relaxation: ["le", "matelas"],
  sommier_relaxation: ["le", "sommier de relaxation"],
};

export function pieceNommee(categorie: string, nom: string) {
  const [art, cat] = CATEGORIES[categorie] ?? ["le", ""];
  const n = nom.replace(/^Pieds\s+/i, "").replace(/\s*\(jeu de 4\)$/i, "");
  const c = cat ? `${cat} ${n}` : n;
  return art.endsWith("'") ? `${art}${c}` : `${art} ${c}`;
}

// Le bouton qui fait entrer une pièce dans « Mon lit » : un geste, une action (21/12/2026). « Ajouter la tête de lit Prestige ».
export const libelleAjout = (categorie: string, nom: string) => `Ajouter ${pieceNommee(categorie, nom)}`;
