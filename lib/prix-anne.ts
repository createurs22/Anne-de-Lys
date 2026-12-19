// « Le prix d'Anne » (décision d'Alex du 18/12/2026, règle du prompt CTO du 19/12/2026).
// Prix affiché = prix catalogue moins 30 %, arrondi à l'euro, puis porté au prochain prix qui finit par 9.
// Le prix catalogue reste la seule donnée stockée : le prix d'Anne est toujours calculé ici, jamais saisi.
// Ni le taux ni le calcul ne sortent de ce fichier : Anne et l'écran ne reçoivent que les deux prix.

// Calcul en centimes pour éviter les erreurs d'arrondi.
export function prixAnne(prixCatalogueCentimes: number): number {
  const euros = Math.round((prixCatalogueCentimes * 70) / 10000); // arrondi à l'euro
  return euros + ((9 - (euros % 10) + 10) % 10); // fin en 9, vers le haut
}

// Périmètre (paramètre) : matelas et sommiers Epeda, et les ensembles matelas + sommier Epeda.
// Les autres produits (protections, oreillers, linge, têtes de lit, pieds) gardent leur prix actuel
// tant qu'Alex n'a pas tranché.
export const MARQUES_PRIX_ANNE = ["epeda"];
export const CATEGORIES_PRIX_ANNE = ["matelas", "sommier", "pack"];

export const regleAnne = (marque: string, categorie: string) =>
  MARQUES_PRIX_ANNE.includes(marque.toLowerCase()) && CATEGORIES_PRIX_ANNE.includes(categorie);

// Les deux prix à afficher pour un produit : celui que le client paie, et le prix conseillé par la marque
// (null quand la règle ne s'applique pas : le produit garde son prix, sans référence).
export function prixAffiches(prixCatalogue: number, marque: string, categorie: string) {
  if (!regleAnne(marque, categorie) || prixCatalogue <= 0) return { prix: prixCatalogue, prixConseille: null };
  return { prix: prixAnne(Math.round(prixCatalogue * 100)), prixConseille: prixCatalogue };
}
