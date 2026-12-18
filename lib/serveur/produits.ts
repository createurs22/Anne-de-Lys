// Vues produit construites depuis le catalogue (côté serveur seulement : le catalogue reste hors du navigateur).
import { normaliserDimension, prixPour, produitParRef, type Produit } from "@/lib/catalogue";
import type { VueProduit } from "@/lib/vue-produit";

export function vueProduit(p: Produit, dimension?: string): VueProduit {
  const dim = dimension ? normaliserDimension(dimension) : null;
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
    prix: prixPour(p, dim ?? undefined) ?? null,
    photo: p.photo ?? null,
    photoCoupe: p.photoCoupe ?? null,
    photoAmbiance: p.photoAmbiance ?? null,
  };
}

export function vueParRef(ref: string, dimension?: string): VueProduit | null {
  const p = produitParRef(ref);
  return p ? vueProduit(p, dimension) : null;
}

