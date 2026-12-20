// Données de gamme lisibles côté navigateur : zones, label, ressorts, et la comparaison « Par rapport au choix d'Anne »
// (éventail, « En savoir plus », 19/12/2026). Tout vient du catalogue ; les ressorts ne se comparent que sur une même taille.
import { accueilDe } from "@/lib/accueil";
import { cm, type VueProduit } from "@/lib/vue-produit";

type Modele = { ref: string; collection: string; epaisseurCm?: number | null; capitonne?: boolean; description?: string | null; confort?: string | null };

export const zonesDe = (p: Modele) => (p.collection === "Dédicace" ? 7 : ["matelas-macassar", "matelas-gaya"].includes(p.ref) ? 5 : 3);
export const labelDe = (p: Modele) => (p.collection === "Dédicace" ? "Origine France Garantie" : undefined);
// Taille de référence des ressorts : 140 × 190 en Art Déco / Origines, 160 × 200 en Dédicace.
const tailleRessorts = (p: Modele) => (p.collection === "Dédicace" ? "160 × 200" : "140 × 190");
export function ressortsDe(p: Modele) {
  const m = p.description?.match(/(\d[\d\s]{2,5})\*?\s*[Rr]essorts/);
  return m ? Number(m[1].replace(/\s/g, "")) : undefined;
}

export function comparer(choix: VueProduit, autre: VueProduit) {
  const plus: string[] = [];
  const moins: string[] = [];
  const ea = autre.epaisseurCm ?? 0;
  const ec = choix.epaisseurCm ?? 0;
  if (ea > ec) plus.push(`plus épais (${cm(ea)} au lieu de ${cm(ec)})`);
  if (ea && ec && ea < ec) moins.push(`moins épais (${cm(ea)} au lieu de ${cm(ec)})`);
  const za = zonesDe(autre);
  const zc = zonesDe(choix);
  if (za > zc) plus.push(`${za} zones de confort au lieu de ${zc}`);
  if (za < zc) moins.push(`${za} zones de confort au lieu de ${zc}`);
  if (autre.capitonne && !choix.capitonne) plus.push("capitonné à la main");
  if (!autre.capitonne && choix.capitonne) moins.push("pas de capitonnage fait main");
  const aa = accueilDe(autre.ref);
  const ac = accueilDe(choix.ref);
  if (aa && aa !== ac) plus.push(`en surface : ${aa}`);
  if (ac && !aa) moins.push(`pas de ${ac.replace(/^\d+(,\d+)? cm de /, "").replace(/ \(face hiver\)$/, "")} en surface`);
  if (labelDe(autre) && !labelDe(choix)) plus.push("le label Origine France Garantie");
  if (!labelDe(autre) && labelDe(choix)) moins.push("pas le label Origine France Garantie");
  const ra = ressortsDe(autre);
  const rc = ressortsDe(choix);
  if (ra && rc && tailleRessorts(autre) === tailleRessorts(choix) && ra !== rc)
    (ra > rc ? plus : moins).push(`${ra} ressorts au lieu de ${rc} (en ${tailleRessorts(autre)})`);
  if (autre.confort && autre.confort !== choix.confort) plus.push(`un autre confort : ${autre.confort.charAt(0).toLowerCase() + autre.confort.slice(1)}`);
  return { plus, moins };
}
