import { redis } from "@/lib/serveur/redis";
import { ouvrirSession } from "@/lib/serveur/session";

// Clic sur le lien reçu par e-mail : le jeton est à usage unique.
export async function GET(req: Request) {
  const url = new URL(req.url);
  const jeton = url.searchParams.get("jeton") ?? "";
  const brut = jeton ? await redis().getdel<string | { email: string; retour: string }>(`adl:jeton:${jeton}`) : null;
  if (!brut) return Response.redirect(new URL("/login?lien=expire", url.origin), 303);
  const { email, retour } = typeof brut === "string" ? JSON.parse(brut) : brut;
  await ouvrirSession(email);
  // Le lit gardé avant la connexion rejoint les projets du compte.
  const attente = await redis().getdel<string | { id: string }>(`adl:attente:${jeton}`);
  if (attente) {
    const projet = typeof attente === "string" ? (JSON.parse(attente) as { id: string }) : attente;
    await redis().hset(`adl:projets:${email}`, { [projet.id]: JSON.stringify(projet) });
  }
  return Response.redirect(new URL(`${retour}${retour.includes("?") ? "&" : "?"}connecte=1`, url.origin), 303);
}
