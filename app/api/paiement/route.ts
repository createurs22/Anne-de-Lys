// Crée une session de paiement Stripe (mode test) pour le lit composé, et renvoie l'adresse de la page Stripe.
import { etatAffiche } from "@/lib/mon-lit";
import { lignesAPayer, stripeTest } from "@/lib/serveur/paiement";

export async function POST(req: Request) {
  const stripe = stripeTest();
  if (!stripe)
    return Response.json(
      { erreur: "Le paiement de démonstration n'est pas encore branché : il manque la clé de test Stripe." },
      { status: 503 }
    );
  const corps = (await req.json().catch(() => ({}))) as { etat?: unknown; conversation?: string };
  const etat = etatAffiche.safeParse(corps.etat);
  if (!etat.success) return Response.json({ erreur: "Lit invalide." }, { status: 400 });
  try {
    const lignes = lignesAPayer(etat.data).filter((l) => l.prixUnitaire > 0);
    if (!lignes.length) return Response.json({ erreur: "Rien à payer." }, { status: 400 });
    const origine = new URL(req.url).origin;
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
      metadata: { conversation: corps.conversation ?? "", demonstration: "oui" },
      success_url: `${origine}/paiement/merci?session={CHECKOUT_SESSION_ID}&c=${c}`,
      cancel_url: `${origine}/chat?c=${c}`,
    });
    return Response.json({ url: session.url });
  } catch (e) {
    console.error("[paiement]", e);
    return Response.json({ erreur: "Le paiement n'a pas pu démarrer. Réessayez dans un instant." }, { status: 500 });
  }
}
