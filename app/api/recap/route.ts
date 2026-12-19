import { etatAffiche } from "@/lib/mon-lit";
import { corrigerEtat } from "@/lib/serveur/produits";
import { creerRecap } from "@/lib/serveur/recap";

// Le client demande le récapitulatif de son lit : on fige une copie et on renvoie le lien (valable 30 jours).
export async function POST(req: Request) {
  const corps = (await req.json().catch(() => ({}))) as { etat?: unknown; nom?: unknown };
  const etat = etatAffiche.safeParse(corps.etat);
  if (!etat.success || !etat.data.lignes?.length) return Response.json({ erreur: "Votre lit est encore vide." }, { status: 400 });
  const nom = typeof corps.nom === "string" ? corps.nom.trim().slice(0, 60) || undefined : undefined;
  try {
    const r = await creerRecap(corrigerEtat(etat.data), nom);
    return Response.json({ lien: `${new URL(req.url).origin}/mon-lit/${r.jeton}` });
  } catch (e) {
    console.error("[recap] création", e);
    return Response.json({ erreur: "Le récapitulatif n'a pas pu être créé." }, { status: 500 });
  }
}
