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
  prix: number | null; // TTC pour la dimension : le prix d'Anne pour les matelas et sommiers Epeda
  prixConseille: number | null; // prix conseillé par la marque, affiché en référence (null hors règle du prix d'Anne)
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
  // « Laine du Limousin, Laine Mérinos d'Arles » → « laine du Limousin, laine Mérinos d'Arles » (noms communs en minuscules)
  const doux = (t: string) => t.replace(/\b(Laine|Lin|Chanvre|Mousse|Fibres)\b/g, (m) => m.toLowerCase());
  const phrase = g.deuxFaces
    ? `${doux(g.deuxFaces)}, sur les deux faces`
    : [g.hiver && `${doux(g.hiver)} côté hiver`, g.ete && `${doux(g.ete)} côté été`].filter(Boolean).join(", ");
  return phrase.charAt(0).toUpperCase() + phrase.slice(1);
}

export const dimensionLisible = (d?: string | null) => (d ? d.replace(/x/g, " × ") : "");

export const euros = (n: number) =>
  new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(n);

// L'article devant le nom d'un modèle (« la Calliste », « le Bassinot »). Masculin par défaut.
const FEMININS = ["Calliste", "Marquette", "Cassiopée", "Astrée"];
export function avecArticle(nom: string) {
  if (FEMININS.includes(nom)) return /^[AEIOUÉ]/.test(nom) ? `l'${nom}` : `la ${nom}`;
  return /^[AEIOUÉ]/.test(nom) ? `l'${nom}` : `le ${nom}`;
}

// Une mesure en centimètres, à la française (« 13,5 cm »).
export const cm = (n: number) => `${String(n).replace(".", ",")} cm`;
