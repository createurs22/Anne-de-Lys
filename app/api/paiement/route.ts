// Crée une session de paiement Stripe (mode test) pour le lit composé, et renvoie l'adresse de la page Stripe.
import { etatAffiche } from "@/lib/mon-lit";
import { lignesAPayer, stripeTest } from "@/lib/serveur/paiement";
import { coordonnees } from "@/lib/coordonnees";
import { zoneDe } from "@/lib/livraison-config";
import { corrigerEtat } from "@/lib/serveur/produits";
import { creerCommande, majCommande } from "@/lib/serveur/commande";

export async function POST(req: Request) {
  const stripe = stripeTest();
  if (!stripe) {
    // 7.4 (21/12/2026) : le client ne lit jamais la cause technique, elle reste dans les journaux.
    console.error("[paiement] clé de test Stripe absente");
    return Response.json({ erreur: "Le paiement en ligne ouvre très bientôt. Je vous garde votre lit : vous le retrouverez tel quel." }, { status: 503 });
  }
  const corps = (await req.json().catch(() => ({}))) as { etat?: unknown; conversation?: string; coordonnees?: unknown };
  const etat = etatAffiche.safeParse(corps.etat);
  if (!etat.success) return Response.json({ erreur: "Lit invalide." }, { status: 400 });
  // A4 (21/12/2026) : aucune commande sans coloris. Un sommier ou une tête de lit porte son tissu dans son nom (« · Chenillé grège »).
  const sansColoris = etat.data.lignes.some((l) => (l.categorie === "sommier" || l.categorie === "tete_de_lit") && !/ · /.test(l.nom));
  if (sansColoris) return Response.json({ erreur: "Choisissez le coloris de votre sommier et de votre tête de lit." }, { status: 400 });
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
