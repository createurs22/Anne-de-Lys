// Ce que l'interface affiche d'un produit (carte, révélation, fiche). Construit côté serveur
// depuis le catalogue : jamais de prix, d'épaisseur ou de nombre de ressorts écrits à la main.

export type VueProduit = {
  ref: string;
  nom: string;
  marque: string;
  collection: string;
  categorie: string;
  confort: string | null;
  epaisseurCm: number | null;
  description: string | null;
  fabriqueEnFrance: boolean;
  dimension: string | null; // « 160x200 »
  prix: number | null; // TTC pour la dimension
  photo: string | null;
  photoCoupe: string | null;
  photoAmbiance: string | null;
  logoMarque: string | null; // /marques/<marque>.png
  capitonne: boolean;
  garnissage: { hiver?: string; ete?: string; deuxFaces?: string } | null;
};

// Le garnissage en une phrase : « laine du Limousin… côté hiver, lin et chanvre de France côté été ».
export function phraseGarnissage(g: VueProduit["garnissage"]) {
  if (!g) return null;
  if (g.deuxFaces) return `${g.deuxFaces}, sur les deux faces`;
  return [g.hiver && `${g.hiver} côté hiver`, g.ete && `${g.ete} côté été`].filter(Boolean).join(", ");
}

export const dimensionLisible = (d?: string | null) => (d ? d.replace(/x/g, " × ") : "");

export const euros = (n: number) =>
  new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(n);
