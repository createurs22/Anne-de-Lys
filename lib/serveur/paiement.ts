// Paiement Stripe, en MODE TEST seulement (prompt CTO du 19/12/2026, 15 h) : page de paiement hébergée par Stripe
// (jamais un formulaire de carte maison), cartes de test officielles de Stripe, aucun débit.
// Le passage en mode réel attend le go d'Alex : une clé « sk_live_ » est refusée ici.
import Stripe from "stripe";
import { PAGES_LEGALES_PRETES } from "@/lib/legal";
import type { EtatMonLit } from "@/lib/mon-lit";
import { estPiste } from "@/lib/mon-lit";
import { compterPieces, prixLivraison } from "@/lib/livraison";
import { REF_LIVRAISON, REF_PIED_IMMEUBLE } from "@/lib/projet";
import { corrigerEtat } from "@/lib/serveur/produits";

export function stripeTest() {
  const cle = process.env.STRIPE_SECRET_KEY ?? "";
  // Absente, ou clé réelle : refusée tant qu'Alex n'a pas donné son go ET que les pages légales (CGV, mentions,
  // confidentialité) ne sont pas rédigées par le juriste (garde-fou du bêta test du 20/12/2026).
  if (/^(sk|rk)_live_/.test(cle) && !PAGES_LEGALES_PRETES) {
    console.error("[paiement] clé réelle refusée : les pages légales ne sont pas encore rédigées");
    return null;
  }
  if (!/^(sk|rk)_test_/.test(cle)) return null;
  return new Stripe(cle);
}

// Les lignes à payer, revérifiées côté serveur : prix du catalogue, cadeaux seulement s'ils sont mérités,
// livraison selon la grille. Le navigateur ne fixe aucun prix.
export function lignesAPayer(etatClient: EtatMonLit) {
  const etat = corrigerEtat(etatClient);
  const lignes = etat.lignes.filter((l) => !estPiste(l));
  const sommier = lignes.some((l) => l.categorie === "sommier");
  const tete = lignes.some((l) => l.categorie === "tete_de_lit");
  const matelas = lignes.some((l) => l.categorie === "matelas"); // A7 : les cadeaux supposent le matelas
  const produits = lignes.filter((l) => l.categorie !== "service");
  for (const l of produits) if (l.offertAuLieuDe !== undefined && !(sommier && matelas)) throw new Error("Cadeau sans sommier.");
  const grille = prixLivraison(Math.max(1, compterPieces(produits)));
  const services = lignes
    .filter((l) => l.categorie === "service")
    .map((l) => {
      if (l.ref === REF_PIED_IMMEUBLE) return { ...l, prixUnitaire: 0 };
      if (l.ref === REF_LIVRAISON) return { ...l, prixUnitaire: matelas && sommier && tete ? 0 : grille };
      throw new Error(`Service inconnu : ${l.ref}`);
    });
  return [...produits, ...services];
}
