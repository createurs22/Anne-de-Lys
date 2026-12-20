// Livraison sur une île (décision d'Alex, 20/12/2026) : pas de paiement ; la demande (lit + coordonnées relues)
// est enregistrée et signalée à l'équipe (liste adl:commandes-hors-zone), qui rappelle le client.
import { coordonnees } from "@/lib/coordonnees";
import { zoneDe } from "@/lib/livraison-config";
import { etatAffiche } from "@/lib/mon-lit";
import { corrigerEtat } from "@/lib/serveur/produits";
import { creerCommande } from "@/lib/serveur/commande";

export async function POST(req: Request) {
  const corps = (await req.json().catch(() => ({}))) as { etat?: unknown; coordonnees?: unknown; conversation?: string };
  const co = coordonnees.safeParse(corps.coordonnees);
  if (!co.success) return Response.json({ erreur: "Il manque vos coordonnées." }, { status: 400 });
  if (zoneDe(co.data.codePostal)) return Response.json({ erreur: "Cette adresse est dans la zone de livraison." }, { status: 400 });
  const etat = etatAffiche.safeParse(corps.etat);
  if (!etat.success || !etat.data.lignes?.length) return Response.json({ erreur: "Votre lit est encore vide." }, { status: 400 });
  try {
    const c = await creerCommande(corrigerEtat(etat.data), co.data, corps.conversation);
    return Response.json({ ok: true, id: c.id });
  } catch (e) {
    console.error("[demande île]", e);
    return Response.json({ erreur: "L'envoi a échoué." }, { status: 500 });
  }
}
