// Options du mode projet (sommiers, pieds, coloris, têtes de lit, protection) pour un matelas et une dimension.
import { optionsProjet } from "@/lib/serveur/projet";

export async function GET(req: Request) {
  const u = new URL(req.url);
  const matelas = u.searchParams.get("matelas") ?? "";
  const dimension = u.searchParams.get("dimension") ?? "";
  const o = optionsProjet(matelas, dimension, u.searchParams.get("moelleux") === "1");
  if (!o) return Response.json({ erreur: "Matelas introuvable." }, { status: 404 });
  return Response.json(o);
}
