// Crée une session de paiement Stripe (mode test) pour le lit composé, et renvoie l'adresse de la page Stripe.
import { etatAffiche } from "@/lib/mon-lit";
import { lignesAPayer, stripeTest } from "@/lib/serveur/paiement";
import { coordonnees } from "@/lib/coordonnees";
import { zoneDe } from "@/lib/livraison-config";
import { corrigerEtat } from "@/lib/serveur/produits";
import { creerCommande, majCommande } from "@/lib/serveur/commande";

export async function POST(req: Request) {
  const stripe = stripeTest();
  if (!stripe)
    return Response.json(
      { erreur: "Le paiement de démonstration n'est pas encore branché : il manque la clé de test Stripe." },
      { status: 503 }
    );
  const corps = (await req.json().catch(() => ({}))) as { etat?: unknown; conversation?: string; coordonnees?: unknown };
  const etat = etatAffiche.safeParse(corps.etat);
  if (!etat.success) return Response.json({ erreur: "Lit invalide." }, { status: 400 });
  try {
    const lignes = lignesAPayer(etat.data).filter((l) => l.prixUnitaire > 0);
    if (!lignes.length) return Response.json({ erreur: "Rien à payer." }, { status: 400 });
    const origine = new URL(req.url).origin;
    // La fiche commande : lit + coordonnées + consentement (les coordonnées viennent avant le paiement).
    const co = coordonnees.safeParse(corps.coordonnees);
    if (!co.success) return Response.json({ erreur: "Il manque vos coordonnées de livraison." }, { status: 400 });
    if (!zoneDe(co.data.codePostal)) return Response.json({ erreur: "Je ne livre pas encore les îles, j'en suis désolée." }, { status: 400 });
    const commande = await creerCommande(corrigerEtat(etat.data), co.data, corps.conversation);
    const c = typeof corps.conversation === "string" ? encodeURIComponent(corps.conversation) : "";
    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      locale: "fr",
      currency: "eur",
      line_items: lignes.map((l) => ({
        quantity: l.quantite ?? 1,
        price_data: {
          currency: "eur",
          unit_amount: Math.round(l.prixUnitaire * 100),
          product_data: { name: l.dimension && l.categorie !== "service" ? `${l.nom} (${l.dimension.replace(/x/g, " × ")})` : l.nom },
        },
      })),
      custom_text: { submit: { message: "Paiement de démonstration : aucun débit. Utilisez une carte de test Stripe." } },
      customer_email: co.data.email,
      metadata: { conversation: corps.conversation ?? "", demonstration: "oui", commande: commande.id },
      success_url: `${origine}/paiement/merci?session={CHECKOUT_SESSION_ID}&c=${c}`,
      cancel_url: `${origine}/chat?c=${c}`,
    });
    await majCommande(commande.id, { stripeSession: session.id });
    return Response.json({ url: session.url });
  } catch (e) {
    console.error("[paiement]", e);
    return Response.json({ erreur: "Le paiement n'a pas pu démarrer. Réessayez dans un instant." }, { status: 500 });
  }
}
