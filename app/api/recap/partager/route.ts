import { etatAffiche } from "@/lib/mon-lit";
import { corrigerEtat } from "@/lib/serveur/produits";
import { creerRecap } from "@/lib/serveur/recap";
import { envoyerPartageLit } from "@/lib/serveur/email";
import { redis } from "@/lib/serveur/redis";

const valide = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e);

// Partage au conjoint : deux adresses ; le lien du lit (lecture seule) part au conjoint, et seulement à lui.
export async function POST(req: Request) {
  const corps = (await req.json().catch(() => ({}))) as { etat?: unknown; vous?: unknown; conjoint?: unknown };
  const vous = String(corps.vous ?? "").trim().toLowerCase();
  const conjoint = String(corps.conjoint ?? "").trim().toLowerCase();
  if (!valide(vous) || !valide(conjoint)) return Response.json({ erreur: "Vérifiez les deux adresses e-mail." }, { status: 400 });
  const etat = etatAffiche.safeParse(corps.etat);
  if (!etat.success || !etat.data.lignes?.length) return Response.json({ erreur: "Votre lit est encore vide." }, { status: 400 });
  try {
    const r = redis();
    const n = await r.incr(`adl:limite-partage:${vous}`);
    if (n === 1) await r.expire(`adl:limite-partage:${vous}`, 3600);
    if (n > 5) return Response.json({ erreur: "Trop d'envois. Réessayez dans une heure." }, { status: 429 });
    const recap = await creerRecap(corrigerEtat(etat.data));
    await envoyerPartageLit(conjoint, vous, `${new URL(req.url).origin}/mon-lit/${recap.jeton}`);
    return Response.json({ ok: true });
  } catch (e) {
    console.error("[partage]", e);
    return Response.json({ erreur: "L'envoi a échoué. Réessayez dans un instant." }, { status: 500 });
  }
}
