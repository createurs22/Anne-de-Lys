// Catalogue d'Anne de Lys = export public du référentiel data Epeda (Epeda_DB_Product V53.1 du 26/11/2026,
// onglets COFEL, SELLSY et FOURNISSEURS_EXT). Seule source de vérité pour les produits et les prix.
// Prix = prix de vente TTC du référentiel (tarif en vigueur, éco-participation incluse). Aucun prix d'achat ici.
// Pour mettre à jour : relancer scripts/build_catalogue.py sur la dernière version du référentiel.
import donnees from "./catalogue-epeda.json";

export type Categorie =
  | "matelas"
  | "sommier"
  | "surmatelas"
  | "oreiller"
  | "couette"
  | "protection"
  | "tete_de_lit"
  | "pieds"
  | "pack"
  | "matelas_relaxation"
  | "sommier_relaxation";

export type Produit = {
  ref: string;
  nom: string;
  marque: string;
  collection: string;
  categorie: Categorie;
  confort?: string | null;
  epaisseurCm?: number | null;
  fabriqueEnFrance: boolean;
  description: string | null;
  coloris: string[];
  prix: Record<string, number>; // « 160x200 », « 2x80x200 », « 65x65 », « 160 » (tête de lit), « unique »
};

export const CATALOGUE = donnees as unknown as Produit[];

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
  const cles = Object.keys(p.prix);
  if (cles.length === 1 && (cles[0] === "unique" || !dimension)) return p.prix[cles[0]];
  if (!dimension) return undefined;
  const d = normaliserDimension(dimension);
  if (p.prix[d] !== undefined) return p.prix[d];
  const m = d.match(/^(?:(2)x)?(\d+)x(\d+)$/);
  if (!m) return undefined;
  const largeur = (m[1] ? 2 : 1) * Number(m[2]);
  const longueur = Number(m[3]);
  if (p.categorie === "tete_de_lit") return p.prix[String(largeur)];
  // Un lit 2 × 80 se couvre d'un seul matelas, surmatelas ou protège-matelas de 160.
  if (["matelas", "surmatelas", "protection"].includes(p.categorie)) {
    const direct = p.prix[`${largeur}x${longueur}`];
    if (direct !== undefined) return direct;
    if (p.categorie === "protection") return p.prix[`${largeur}x${longueur === 190 ? 200 : 190}`];
  }
  return undefined;
}
