// Livraison et installation dans la chambre, avec reprise (grille validée par Alex le 18/12/2026).
// Le prix se calcule sur le nombre de pièces d'une même livraison :
//   1 pièce 79 €, 2 pièces 89 €, 3 pièces 99 €, puis +10 € par pièce supplémentaire.
// Une pièce = un matelas, un sommier ou une tête de lit. Deux sommiers de 80 pour un même lit
// (dimension « 2x80x200 ») comptent pour une seule pièce.
// Deux chambres commandées le même jour (avant minuit) partent dans la même livraison :
// on recompte les pièces des deux commandes et la chambre 2 ne paie que la différence.

export type LigneLivrable = { categorie: string; dimension?: string; quantite?: number };

const PIECES: Record<string, number> = {
  matelas: 1,
  matelas_relaxation: 1,
  sommier: 1,
  sommier_relaxation: 1,
  tete_de_lit: 1,
  pack: 2, // ensemble matelas + sommier
};

export const TARIF_LIVRAISON = { premierePiece: 79, pieceSupplementaire: 10 } as const;

export function compterPieces(lignes: LigneLivrable[]): number {
  return lignes.reduce((n, l) => n + (PIECES[l.categorie] ?? 0) * Math.max(1, l.quantite ?? 1), 0);
}

export function prixLivraison(pieces: number): number {
  if (pieces <= 0) return 0;
  return TARIF_LIVRAISON.premierePiece + TARIF_LIVRAISON.pieceSupplementaire * (pieces - 1);
}

// Chambre supplémentaire commandée le même jour : ce qu'elle ajoute au prix de la livraison commune.
export function supplementChambreMemeJour(piecesDejaCommandees: number, piecesNouvelles: number): number {
  return prixLivraison(piecesDejaCommandees + piecesNouvelles) - prixLivraison(piecesDejaCommandees);
}

// Deux commandes sont groupables si elles sont passées le même jour calendaire (heure de Paris).
export function memeJourParis(a: Date, b: Date): boolean {
  const jour = (d: Date) => d.toLocaleDateString("fr-FR", { timeZone: "Europe/Paris" });
  return jour(a) === jour(b);
}
