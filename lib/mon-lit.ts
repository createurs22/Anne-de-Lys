import { z } from "zod";

export const categorie = z.enum([
  "matelas", "sommier", "surmatelas", "oreiller", "couette", "protection", "tete_de_lit", "pieds", "pack", "matelas_relaxation", "sommier_relaxation",
]);

export const ligneMonLit = z.object({
  ref: z.string().describe("Référence du produit dans le catalogue, ou un code de service"),
  nom: z.string(),
  categorie: z.union([categorie, z.literal("service")]),
  dimension: z.string().optional().describe("ex. 160x200, 2x80x200, 65x65"),
  quantite: z.number().int().min(1).default(1),
  prixUnitaire: z.number().describe("Prix TTC unitaire renvoyé par rechercher_produits (prixTTC). Le site le vérifie dans le catalogue."),
  pourquoi: z.string().describe("En une phrase, pourquoi ce produit répond au problème du client"),
  choisi: z
    .boolean()
    .optional()
    .describe("true SEULEMENT quand le client a choisi ce produit (« C'est celui-là », bouton ou message clair). Avant, c'est une piste."),
});

export const etatMonLit = z.object({
  retient: z
    .string()
    .optional()
    .describe("Ce que tu retiens de la DERNIÈRE réponse du client, en quelques mots et avec SES mots, ex. « résidence secondaire, à deux ». Affiché sous sa réponse : « Anne retient : … »."),
  profil: z
    .object({
      probleme: z.string().optional().describe("Ce qui ne va pas avec la literie actuelle"),
      dormeurs: z.string().optional().describe("ex. seul, en couple"),
      dimension: z.string().optional(),
      confort: z.string().optional().describe("Confort validé par le client"),
      position: z.string().optional(),
      budget: z.string().optional().describe("La fourchette choisie, ex. « 2 500 à 3 500 € »"),
      budgetPour: z.enum(["literie", "matelas"]).optional().describe("« matelas » si le client garde son sommier"),
      encastrable: z.string().optional().describe("Lit encastrable : dimensions intérieures du cadre"),
      acces: z.string().optional().describe("Étage, ascenseur, escalier…"),
      logement: z.string().optional().describe("Résidence principale ou secondaire, si le client déménage"),
      chambres: z.string().optional().describe("Nombre de chambres à équiper, ex. « 2 chambres »"),
      chambre: z.string().optional().describe("La chambre de ce projet, ex. « chambre principale », « chambre d'amis »"),
      matelasActuel: z
        .string()
        .optional()
        .describe("Le matelas que le client garde (autre marque comprise), avec ses mots : marque, type, épaisseur, dimension, âge. Jamais une ligne de « Mon lit »."),
    })
    .describe("Ce qu'Anne a compris du client"),
  lignes: z.array(ligneMonLit).describe("Produits et services retenus dans le projet"),
  aVerifier: z.array(z.string()).optional().describe("Points à vérifier avant commande"),
});

// Ce que le site affiche et garde : les lignes portent en plus le prix conseillé par la marque,
// ajouté côté serveur depuis le catalogue (Anne ne le remplit pas).
export const ligneAffichee = ligneMonLit.extend({
  prixConseille: z.number().nullable().optional(),
  offertAuLieuDe: z.number().optional(), // cadeau : affiché « Offert · au lieu de 84 € »
  envoi: z.number().int().optional(), // 1 = envoyé avant le lit (protège-matelas offert)
});
export const etatAffiche = etatMonLit.extend({ lignes: z.array(ligneAffichee) });

export type EtatMonLit = z.infer<typeof etatAffiche>;

export type LigneMonLit = z.infer<typeof ligneAffichee>;

// Un produit n'entre dans le lit qu'au choix du client (« C'est celui-là ») : avant, c'est une piste.
// Même règle pour le matelas, le sommier, les pieds, la tête de lit et la protection (test du 18/12/2026).
// Les services (livraison, installation) ne sont pas des pistes.
export const estPiste = (l: LigneMonLit) => l.categorie !== "service" && !l.choisi;

// Total au prix conseillé : prix conseillé des produits au prix d'Anne, prix payé pour les autres (pieds, protection).
// Jamais la livraison ni les services (19/12/2026, 2 h 10). Affiché seulement si un produit du lit a un prix conseillé.
export function totalConseilleMonLit(etat?: EtatMonLit) {
  const lignes = (etat?.lignes ?? []).filter((l) => !estPiste(l) && l.categorie !== "service");
  if (!lignes.some((l) => l.prixConseille)) return null;
  return lignes.reduce((s, l) => s + (l.prixConseille ?? l.prixUnitaire) * (l.quantite ?? 1), 0);
}

// Total des produits seuls (sans livraison) : la phrase « vous revient à … au lieu de … » compare des produits.
export function totalProduitsMonLit(etat?: EtatMonLit) {
  return (etat?.lignes ?? []).filter((l) => !estPiste(l) && l.categorie !== "service").reduce((s, l) => s + l.prixUnitaire * (l.quantite ?? 1), 0);
}

export function totalMonLit(etat?: EtatMonLit) {
  return (etat?.lignes ?? []).filter((l) => !estPiste(l)).reduce((s, l) => s + l.prixUnitaire * (l.quantite ?? 1), 0);
}
