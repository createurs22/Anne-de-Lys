// Garantie d'alignement (décisions d'Alex du 18 et 19/12/2026, Cerveau d'Anne, section 13).
// Anne s'aligne seule si le prix vu reste dans la fourchette normale du marché (remise jusqu'à environ -45 %
// sur le prix conseillé) ET si le taux de marque reste au moins à 35 %. Sinon : l'équipe, réponse sous 24 h.
// Côté serveur uniquement : ni le coût ni la marge ne sortent d'ici (Anne ne reçoit que la décision).
import { normaliserDimension, prixPour, produitParRef } from "@/lib/catalogue";
import { prixProduit } from "@/lib/serveur/produits";

export const REMISE_MAX_MARCHE = 0.45;
export const TAUX_MARQUE_MIN = 0.35;

// Coût d'achat TTC rapporté au prix conseillé TTC, par marque (ex. 0,40 = le produit coûte 40 % du prix conseillé).
// À RENSEIGNER par Alex (variable d'environnement ALIGNEMENT_COUT_EPEDA) : tant qu'il manque, la marge ne peut pas être
// vérifiée et Anne transmet toujours à l'équipe.
function ratioCout(marque: string): number | null {
  const v = process.env[`ALIGNEMENT_COUT_${marque.toUpperCase().replace(/[^A-Z]/g, "")}`];
  const n = v ? Number(v.replace(",", ".")) : NaN;
  return Number.isFinite(n) && n > 0 && n < 1 ? n : null;
}

export function alignement(ref: string, dimension: string, prixVu: number) {
  const p = produitParRef(ref);
  const conseille = p ? prixPour(p, normaliserDimension(dimension)) : undefined;
  if (!p || conseille === undefined)
    return { decision: "transmettre", note: "Produit ou dimension introuvable : transmets à l'équipe, réponse sous 24 h." };
  const { prix } = prixProduit(p, dimension);
  if (prix !== null && prixVu >= prix)
    return { decision: "deja_moins_cher", prixAnne: prix, note: "Ton prix est déjà le plus bas : dis-le simplement, sans chiffre concurrent." };
  const dansLeMarche = prixVu >= conseille * (1 - REMISE_MAX_MARCHE);
  const r = ratioCout(p.marque);
  const margeOk = r !== null && (prixVu - conseille * r) / prixVu >= TAUX_MARQUE_MIN;
  if (dansLeMarche && margeOk)
    return { decision: "aligner", prixAligne: Math.floor(prixVu), note: "Tu peux t'aligner toi-même, après avoir vérifié que c'est le même produit." };
  return { decision: "transmettre", note: "Remercie, transmets à l'équipe, et promets une réponse sous 24 h." };
}
