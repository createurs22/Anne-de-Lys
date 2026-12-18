import { vueParRef } from "@/lib/serveur/produits";

// Fiche d'un produit pour l'interface (« Mon lit », fiche complète) : données du catalogue seulement.
export async function GET(req: Request) {
  const u = new URL(req.url);
  const ref = u.searchParams.get("ref");
  const vue = ref ? vueParRef(ref, u.searchParams.get("dimension") ?? undefined) : null;
  if (!vue) return Response.json({ erreur: "Produit introuvable." }, { status: 404 });
  return Response.json(vue);
}
