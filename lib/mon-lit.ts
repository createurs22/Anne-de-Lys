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
  prixUnitaire: z.number().describe("Prix TTC unitaire renvoyé par rechercher_produits"),
  pourquoi: z.string().describe("En une phrase, pourquoi ce produit répond au problème du client"),
});

export const etatMonLit = z.object({
  profil: z
    .object({
      probleme: z.string().optional().describe("Ce qui ne va pas avec la literie actuelle"),
      dormeurs: z.string().optional().describe("ex. seul, en couple"),
      dimension: z.string().optional(),
      confort: z.string().optional().describe("Confort validé par le client"),
      position: z.string().optional(),
      budget: z.string().optional(),
      acces: z.string().optional().describe("Étage, ascenseur, escalier…"),
      logement: z.string().optional().describe("Résidence principale ou secondaire, si le client déménage"),
      chambres: z.string().optional().describe("Nombre de chambres à équiper, ex. « 2 chambres »"),
      chambre: z.string().optional().describe("La chambre de ce projet, ex. « chambre principale », « chambre d'amis »"),
    })
    .describe("Ce qu'Anne a compris du client"),
  lignes: z.array(ligneMonLit).describe("Produits et services retenus dans le projet"),
  aVerifier: z.array(z.string()).optional().describe("Points à vérifier avant commande"),
});

export type EtatMonLit = z.infer<typeof etatMonLit>;
