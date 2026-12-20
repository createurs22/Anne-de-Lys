// Deux ou trois oreillers selon la position de sommeil, avec leur prix (calculé ici, jamais par le navigateur).
import { produitParRef } from "@/lib/catalogue";
import { vueProduit } from "@/lib/serveur/produits";
import { OREILLERS_PAR_POSITION, SENSATIONS, tailleOreiller, type Position } from "@/lib/oreillers";

export async function GET(req: Request) {
  const pos = new URL(req.url).searchParams.get("position") as Position | null;
  const refs = pos ? OREILLERS_PAR_POSITION[pos] : undefined;
  if (!refs) return Response.json({ erreur: "Position inconnue." }, { status: 400 });
  const oreillers = refs.flatMap((ref) => {
    const p = produitParRef(ref);
    if (!p) return [];
    const v = vueProduit(p, tailleOreiller(p.prix));
    return v.prix === null ? [] : [{ vue: v, sensation: SENSATIONS[ref] ?? "" }];
  });
  return Response.json({ oreillers });
}
