// « Le prix d'Anne » (décision d'Alex du 18/12/2026, règle du prompt CTO du 19/12/2026).
// Prix affiché = prix catalogue moins 30 %, arrondi à l'euro, puis porté au prochain prix qui finit par 9.
// Le prix catalogue reste la seule donnée stockée : le prix d'Anne est toujours calculé ici, jamais saisi.
// Ni le taux ni le calcul ne sortent de ce fichier : Anne et l'écran ne reçoivent que les deux prix.

// Calcul en centimes pour éviter les erreurs d'arrondi.
export function prixAnne(prixCatalogueCentimes: number): number {
  const euros = Math.round((prixCatalogueCentimes * 70) / 10000); // arrondi à l'euro
  return euros + ((9 - (euros % 10) + 10) % 10); // fin en 9, vers le haut
}

// Périmètre (paramètre) : matelas, sommiers, ensembles et têtes de lit Epeda (têtes de lit : décision d'Alex du 19/12/2026).
// Les pieds restent au prix Epeda, sans prix conseillé ; protections, oreillers et linge gardent leur prix actuel.
export const MARQUES_PRIX_ANNE = ["epeda"];
export const CATEGORIES_PRIX_ANNE = ["matelas", "sommier", "pack", "tete_de_lit"];

// Exceptions : un prix d'Anne imposé pour une référence dans une taille (le prix conseillé affiché reste celui d'Epeda).
// Céleste 160 × 200 à 1 050 € : l'ensemble Calliste ou Galactique + Céleste tombe à 3 499 € (décision d'Alex du 19/12/2026).
export const EXCEPTIONS_PRIX_ANNE: Record<string, number> = {
  "sommier-celeste|160x200": 1050,
};

export const regleAnne = (marque: string, categorie: string) =>
  MARQUES_PRIX_ANNE.includes(marque.toLowerCase()) && CATEGORIES_PRIX_ANNE.includes(categorie);

// Les deux prix à afficher pour un produit : celui que le client paie, et le prix conseillé par la marque
// (null quand la règle ne s'applique pas : le produit garde son prix, sans référence).
export function prixAffiches(prixCatalogue: number, marque: string, categorie: string, ref?: string, dimension?: string) {
  if (!regleAnne(marque, categorie) || prixCatalogue <= 0) return { prix: prixCatalogue, prixConseille: null };
  const impose = ref && dimension ? EXCEPTIONS_PRIX_ANNE[`${ref}|${dimension}`] : undefined;
  return { prix: impose ?? prixAnne(Math.round(prixCatalogue * 100)), prixConseille: prixCatalogue };
}
