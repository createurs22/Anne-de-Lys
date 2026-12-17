import { redis } from "@/lib/serveur/redis";
import { envoyerLienConnexion } from "@/lib/serveur/email";

// Demande d'un lien de connexion : jeton aléatoire valable 15 minutes, envoyé par e-mail.
export async function POST(req: Request) {
  const { email, retour } = (await req.json().catch(() => ({}))) as { email?: string; retour?: string };
  const adresse = String(email ?? "").trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(adresse)) {
    return Response.json({ erreur: "Adresse e-mail invalide." }, { status: 400 });
  }
  try {
    const r = redis();
    // Anti-abus : 5 demandes par heure et par adresse
    const compteur = await r.incr(`adl:limite:${adresse}`);
    if (compteur === 1) await r.expire(`adl:limite:${adresse}`, 3600);
    if (compteur > 5) return Response.json({ erreur: "Trop de demandes. Réessayez dans une heure." }, { status: 429 });

    const jeton = Buffer.from(crypto.getRandomValues(new Uint8Array(32))).toString("base64url");
    const destination = typeof retour === "string" && retour.startsWith("/") && !retour.startsWith("//") ? retour : "/projets";
    await r.set(`adl:jeton:${jeton}`, JSON.stringify({ email: adresse, retour: destination }), { ex: 15 * 60 });
    const lien = `${new URL(req.url).origin}/api/auth/verifier?jeton=${jeton}`;
    await envoyerLienConnexion(adresse, lien);
    return Response.json({ ok: true });
  } catch (e) {
    console.error("[auth] envoi du lien", e);
    return Response.json({ erreur: "L'envoi a échoué. Réessayez dans un instant." }, { status: 500 });
  }
}
