import { redis } from "@/lib/serveur/redis";
import { envoyerLienConnexion } from "@/lib/serveur/email";

// Demande d'un lien de connexion : jeton aléatoire valable 15 minutes, envoyé par e-mail.
export async function POST(req: Request) {
  const { email, retour, projet } = (await req.json().catch(() => ({}))) as { email?: string; retour?: string; projet?: { id?: unknown } };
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
    // Le lit gardé voyage avec le lien : à l'ouverture, sur n'importe quel appareil, il rejoint le compte
    // (avant, il n'était que sur l'appareil d'origine : « aucun projet » ailleurs, 19/12/2026).
    if (projet && typeof projet.id === "string") {
      const brut = JSON.stringify(projet);
      if (brut.length <= 900_000) await r.set(`adl:attente:${jeton}`, brut, { ex: 15 * 60 });
    }
    const lien = `${new URL(req.url).origin}/api/auth/verifier?jeton=${jeton}`;
    await envoyerLienConnexion(adresse, lien);
    return Response.json({ ok: true });
  } catch (e) {
    console.error("[auth] envoi du lien", e);
    return Response.json({ erreur: "L'envoi a échoué. Réessayez dans un instant." }, { status: 500 });
  }
}
