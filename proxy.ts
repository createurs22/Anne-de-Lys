import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

// Site privé : tout le site est protégé par un identifiant et un mot de passe
// (authentification HTTP « Basic »). Le mot de passe est dans la variable
// d'environnement SITE_MOT_DE_PASSE (Vercel). Sans elle, le site reste fermé.
// Pour rouvrir le site au public : supprimer ce fichier.
const IDENTIFIANT = "anne";

function refuser() {
  return new NextResponse("Site privé.", {
    status: 401,
    headers: {
      "WWW-Authenticate": 'Basic realm="Anne de Lys (privé)", charset="UTF-8"',
      "X-Robots-Tag": "noindex, nofollow",
    },
  });
}

export function proxy(request: NextRequest) {
  const attendu = process.env.SITE_MOT_DE_PASSE;
  if (!attendu) return refuser();

  const entete = request.headers.get("authorization") ?? "";
  if (!entete.startsWith("Basic ")) return refuser();
  let decode = "";
  try {
    decode = atob(entete.slice(6));
  } catch {
    return refuser();
  }
  const sep = decode.indexOf(":");
  const id = decode.slice(0, sep);
  const mdp = decode.slice(sep + 1);
  if (sep < 0 || id !== IDENTIFIANT || mdp !== attendu) return refuser();

  const reponse = NextResponse.next();
  reponse.headers.set("X-Robots-Tag", "noindex, nofollow");
  return reponse;
}
