// Vues produit construites depuis le catalogue (côté serveur seulement : le catalogue reste hors du navigateur).
import { normaliserDimension, prixPour, produitParRef, type Produit } from "@/lib/catalogue";
import type { EtatMonLit, LigneMonLit } from "@/lib/mon-lit";
import { prixAffiches } from "@/lib/prix-anne";
import type { VueProduit } from "@/lib/vue-produit";

const LOGOS: Record<string, string> = {
  epeda: "/marques/epeda.png",
  bultex: "/marques/bultex.png",
  "mérinos": "/marques/merinos.png",
  merinos: "/marques/merinos.png",
  drouault: "/marques/drouault.png",
};

// Les prix d'un produit dans une dimension : prix payé (prix d'Anne si la règle s'applique) et prix conseillé.
export function prixProduit(p: Produit, dimension?: string) {
  const catalogue = prixPour(p, dimension);
  if (catalogue === undefined) return { prix: null, prixConseille: null };
  return prixAffiches(catalogue, p.marque, p.categorie, p.ref, dimension ? normaliserDimension(dimension) : undefined);
}

export function vueProduit(p: Produit, dimension?: string): VueProduit {
  const dim = dimension ? normaliserDimension(dimension) : null;
  const { prix, prixConseille } = prixProduit(p, dim ?? undefined);
  return {
    ref: p.ref,
    nom: p.nom,
    marque: p.marque,
    collection: p.collection,
    categorie: p.categorie,
    confort: p.confort ?? null,
    epaisseurCm: p.epaisseurCm ?? null,
    description: p.description,
    fabriqueEnFrance: p.fabriqueEnFrance,
    dimension: dim,
    prix,
    prixConseille,
    photo: p.photo ?? null,
    photoCoupe: p.photoCoupe ?? null,
    photoAmbiance: p.photoAmbiance ?? null,
    logoMarque: LOGOS[p.marque.toLowerCase()] ?? null,
    capitonne: !!p.capitonne,
    garnissage: p.garnissage ?? null,
  };
}

export function vueParRef(ref: string, dimension?: string): VueProduit | null {
  const p = produitParRef(ref);
  return p ? vueProduit(p, dimension) : null;
}


// « Mon lit » : les prix viennent toujours du catalogue, jamais du texte d'Anne.
// Une ligne dont le produit ou la dimension est introuvable garde le prix qu'elle porte.
export function corrigerLigne(l: LigneMonLit): LigneMonLit {
  const p = l.categorie === "service" ? undefined : produitParRef(l.ref);
  if (!p) return l;
  const { prix, prixConseille } = prixProduit(p, l.dimension);
  if (prix === null) return l;
  // Un cadeau reste offert : on revérifie seulement sa valeur.
  if (l.offertAuLieuDe !== undefined) return { ...l, prixUnitaire: 0, prixConseille: null, offertAuLieuDe: prix };
  // Les pieds restent au prix Epeda, sans prix conseillé.
  return { ...l, prixUnitaire: prix, prixConseille };
}

export function corrigerEtat(etat: EtatMonLit): EtatMonLit {
  return { ...etat, lignes: etat.lignes.map(corrigerLigne) };
}
