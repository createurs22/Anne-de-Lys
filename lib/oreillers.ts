// Les oreillers proposés après le paiement (prompt complet de la DA, 19/12/2026, 18 h, section 8.1 ; Cerveau, section 3) :
// sur le ventre → un oreiller allégé ; sur le côté → mi-ferme ou moelleux ; sur le dos → selon le ressenti.
// Choix et phrases de sensation : proposition CTO, à valider par Alex (les modèles « fin de série » sont écartés).
export type Position = "dos" | "cote" | "ventre" | "depend";
export const POSITIONS: { id: Position; libelle: string }[] = [
  { id: "dos", libelle: "Sur le dos" },
  { id: "cote", libelle: "Sur le côté" },
  { id: "ventre", libelle: "Sur le ventre" },
  { id: "depend", libelle: "Ça dépend des nuits" },
];

export const SENSATIONS: Record<string, string> = {
  "oreiller-drouault-palladium-light": "Allégé : la tête reste basse, la nuque dans l'axe.",
  "oreiller-drouault-galaxie-light": "Allégé et très souple : on s'y enfonce à peine.",
  "oreiller-rosee": "Trois chambres : un cœur qui tient la nuque, des côtés souples.",
  "oreiller-plumelle": "En plume, généreux et moelleux, il garde sa forme.",
  "oreiller-aloe-ferme": "Ferme et léger : il comble l'espace entre l'épaule et la tête.",
};

export const OREILLERS_PAR_POSITION: Record<Position, string[]> = {
  ventre: ["oreiller-drouault-palladium-light", "oreiller-drouault-galaxie-light"],
  cote: ["oreiller-rosee", "oreiller-aloe-ferme", "oreiller-plumelle"],
  dos: ["oreiller-rosee", "oreiller-plumelle", "oreiller-aloe-ferme"],
  depend: ["oreiller-rosee", "oreiller-plumelle"],
};

export function tailleOreiller(prix: Record<string, number>) {
  return Object.keys(prix).find((k) => k === "65x65") ?? Object.keys(prix)[0];
}
