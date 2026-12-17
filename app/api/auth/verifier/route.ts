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
  return Response.redirect(new URL(`${retour}${retour.includes("?") ? "&" : "?"}connecte=1`, url.origin), 303);
}
