// « Mon lit » côté serveur (19/12/2026, 23 h 30) : rien n'y entre sans un clic du client sur un bouton qui nomme
// la pièce, et les cadeaux supposent le matelas (protège-matelas = matelas + sommier ; livraison = + tête de lit).
import type { EtatMonLit } from "@/lib/mon-lit";
import { PROTECTION_OFFERTE, REF_LIVRAISON } from "@/lib/projet";

export function filtrerMonLit(etat: EtatMonLit, autorisees: Set<string>): EtatMonLit {
  const produits = etat.lignes.filter(
    (l) => l.categorie === "service" || autorisees.has(l.ref) || (l.ref === PROTECTION_OFFERTE && l.prixUnitaire === 0)
  );
  const a = (c: string) =>
    produits.some((l) => (l.categorie === c || (l.categorie === "pack" && (c === "matelas" || c === "sommier"))) && l.prixUnitaire > 0);
  const protegeOffert = a("matelas") && a("sommier");
  const livraisonOfferte = protegeOffert && a("tete_de_lit");
  return {
    ...etat,
    lignes: produits.filter(
      (l) => l.prixUnitaire > 0 || (l.ref === PROTECTION_OFFERTE ? protegeOffert : l.ref === REF_LIVRAISON ? livraisonOfferte : l.categorie === "service")
    ),
  };
}
