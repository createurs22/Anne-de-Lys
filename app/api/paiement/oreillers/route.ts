// Le second paiement (oreillers, et protège-matelas en option sans sommier) : une session Stripe de TEST séparée,
// qui ne touche jamais à la commande du lit. Prix recalculés ici depuis le catalogue.
import { produitParRef } from "@/lib/catalogue";
import { vueProduit } from "@/lib/serveur/produits";
import { stripeTest } from "@/lib/serveur/paiement";
import { lireCommande } from "@/lib/serveur/commande";
import { OREILLERS_PAR_POSITION, tailleOreiller } from "@/lib/oreillers";
import { PROTECTION_OFFERTE } from "@/lib/projet";

const PERMIS = new Set(Object.values(OREILLERS_PAR_POSITION).flat());

export async function POST(req: Request) {
  const stripe = stripeTest();
  if (!stripe) return Response.json({ erreur: "Le paiement de démonstration n'est pas encore branché." }, { status: 503 });
  const corps = (await req.json().catch(() => ({}))) as { commande?: string; session?: string; refs?: unknown; protection?: boolean };
  const commande = typeof corps.commande === "string" ? await lireCommande(corps.commande).catch(() => null) : null;
  if (!commande?.payee) return Response.json({ erreur: "Commande introuvable." }, { status: 404 });
  const refs = Array.isArray(corps.refs) ? [...new Set(corps.refs.filter((r): r is string => typeof r === "string" && PERMIS.has(r)))] : [];
  const lignes: { nom: string; prix: number }[] = [];
  for (const ref of refs) {
    const p = produitParRef(ref);
    const v = p && vueProduit(p, tailleOreiller(p.prix));
    if (v?.prix) lignes.push({ nom: `Oreiller ${v.nom} (${(v.dimension ?? "").replace(/x/g, " × ")})`, prix: v.prix });
  }
  const sansSommier = !commande.etat.lignes.some((l) => l.categorie === "sommier");
  if (corps.protection && sansSommier) {
    const dim = commande.etat.lignes.find((l) => l.categorie === "matelas")?.dimension;
    const p = produitParRef(PROTECTION_OFFERTE);
    const v = p && vueProduit(p, dim);
    if (v?.prix) lignes.push({ nom: `Protège-matelas ${v.nom}`, prix: v.prix });
  }
  if (!lignes.length) return Response.json({ erreur: "Rien à payer." }, { status: 400 });
  const origine = new URL(req.url).origin;
  const s = await stripe.checkout.sessions.create({
    mode: "payment",
    locale: "fr",
    currency: "eur",
    customer_email: commande.coordonnees.email,
    line_items: lignes.map((l) => ({ quantity: 1, price_data: { currency: "eur", unit_amount: Math.round(l.prix * 100), product_data: { name: l.nom } } })),
    custom_text: { submit: { message: "Paiement de démonstration : aucun débit. Utilisez une carte de test Stripe." } },
    metadata: { demonstration: "oui", commande: commande.id, complement: "oreillers" },
    success_url: `${origine}/paiement/merci?session=${encodeURIComponent(corps.session ?? "")}&complement={CHECKOUT_SESSION_ID}`,
    cancel_url: `${origine}/paiement/merci?session=${encodeURIComponent(corps.session ?? "")}`,
  });
  return Response.json({ url: s.url });
}
