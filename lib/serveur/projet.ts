// Options du mode projet pour un matelas et une dimension : sommiers associés par Epeda, pieds Epeda par hauteur,
// coloris, têtes de lit disponibles dans chaque coloris, protège-matelas absorbant. Tout vient du catalogue,
// prix calculés ici (prix d'Anne, ou prix Epeda pour les pieds et les protections).
import { CATALOGUE, normaliserDimension, produitParRef, type Produit } from "@/lib/catalogue";
import { vueProduit } from "@/lib/serveur/produits";
import {
  HAUTEURS_PIEDS,
  PROTECTION_OFFERTE,
  SOMMIERS_ASSOCIES,
  SOMMIERS_INFO,
  SOMMIERS_MOELLEUX,
  type OptionsProjet,
  type OptionSommier,
} from "@/lib/projet";

// Le sommier dans la dimension du matelas, ou deux sommiers jumelés (2 × 80 pour un 160) quand il n'existe pas d'un bloc.
const COFFRES = ["sommier-aurore", "sommier-elite"];

function dimensionSommier(p: Produit, dim: string) {
  if (p.prix[dim] !== undefined) return dim;
  const m = dim.match(/^(\d+)x(\d+)$/);
  if (!m) return null;
  const jumeles = `2x${Number(m[1]) / 2}x${m[2]}`;
  return p.prix[jumeles] !== undefined ? jumeles : null;
}

const confortSommier = (p: Produit) => p.description?.match(/confort\s+(\p{L}+)/iu)?.[1]?.toLowerCase() ?? null;
const hauteurSommier = (p: Produit) => {
  const h = p.description?.match(/hauteur\s*:?\s*(\d+)/i)?.[1];
  return h ? Number(h) : (p.epaisseurCm ?? null);
};

export function optionsProjet(matelasRef: string, dimension: string, aimeMoelleux = false): OptionsProjet | null {
  const dim = normaliserDimension(dimension);
  const m = produitParRef(matelasRef);
  if (!m) return null;
  const matelas = vueProduit(m, dim);

  let refs = SOMMIERS_ASSOCIES[matelasRef] ?? [];
  if (aimeMoelleux && refs.length === 2 && SOMMIERS_MOELLEUX.includes(refs[1])) refs = [refs[1], refs[0]];
  // Le sommier à lattes toujours en premier (toutes collections).
  refs = [...refs].sort((a, b) => Number(SOMMIERS_INFO[a]?.suspension === "ressorts") - Number(SOMMIERS_INFO[b]?.suspension === "ressorts"));
  const sommiers: OptionSommier[] = refs.flatMap((ref, i) => {
    const p = produitParRef(ref);
    const d = p && dimensionSommier(p, dim);
    if (!p || !d) return [];
    // Deux sommiers jumelés, quand le format d'un bloc existe aussi (ex. 2 × 80 × 200 pour un 160 × 200).
    const m2 = dim.match(/^(\d+)x(\d+)$/);
    const jum = m2 && d === dim ? `2x${Number(m2[1]) / 2}x${m2[2]}` : null;
    const vueJumeles = jum && p.prix[jum] !== undefined ? vueProduit(p, jum) : undefined;
    return [
      {
        vue: vueProduit(p, d),
        vueJumeles,
        role: i === 0 ? ("concu" as const) : ("aussi" as const),
        confort: confortSommier(p),
        hauteurCm: hauteurSommier(p),
        coloris: [...new Set(p.coloris)],
        collection: p.collection,
      },
    ];
  });
  // Les sommiers coffres (Alex, 20/12/2026) : toujours proposés à la composition du sommier, après les sommiers associés.
  // Aurore en bois (3 coloris), Élite tapissé (5 coloris). Un seul bloc, posé au sol : pas de pieds, pas de « deux sommiers ».
  for (const ref of COFFRES) {
    const p = produitParRef(ref);
    if (!p || p.prix[dim] === undefined) continue;
    sommiers.push({
      vue: vueProduit(p, dim),
      role: "coffre",
      confort: null,
      hauteurCm: hauteurSommier(p),
      coloris: [...new Set(p.coloris)],
      collection: p.collection,
    });
  }
  const jumeles = sommiers[0]?.vue.dimension?.startsWith("2x") ?? false;

  const pieds = CATALOGUE.filter((p) => p.categorie === "pieds" && /jeu de 4/.test(p.nom)).flatMap((p) => {
    const h = Number(p.nom.match(/(\d+(?:\.\d+)?) cm/)?.[1]);
    if (!(HAUTEURS_PIEDS as readonly number[]).includes(h)) return [];
    return [{ vue: vueProduit(p), hauteur: h, teinte: p.coloris[0] ?? "" }];
  });

  const collection = produitParRef(refs[0] ?? "")?.collection ?? m.collection;
  const coloris = [...new Set(produitParRef(refs[0] ?? "")?.coloris ?? [])];
  const largeur = dim.match(/^(\d+)x/)?.[1] ?? dim;
  // La tête de lit à fleur du lit, et avec un débord d'environ 10 cm de chaque côté (largeur + 20) quand elle existe.
  const plusLarge = String(Number(largeur) + 20);
  // Têtes de lit de la gamme du sommier associé, et de celle des coffres (filtrées ensuite par le sommier choisi).
  const gammes = new Set([collection, ...sommiers.filter((s) => s.role === "coffre").map((s) => s.collection)]);
  const tetes = CATALOGUE.filter((p) => p.categorie === "tete_de_lit" && gammes.has(p.collection) && p.prix[largeur] !== undefined).map(
    (p) => ({
      vue: vueProduit(p, dim),
      vueDebord: p.prix[plusLarge] !== undefined ? { ...vueProduit(p, plusLarge), dimension: plusLarge } : undefined,
      coloris: [...new Set(p.coloris)],
      hauteurCm: Number(p.description?.match(/hauteur\s*:?\s*(\d+)/i)?.[1]) || null,
      collection: p.collection,
    })
  );

  const prot = produitParRef(PROTECTION_OFFERTE);
  const protection = prot ? vueProduit(prot, dim) : null;

  return {
    dimension: dim,
    matelas,
    sommiers,
    quantitePieds: jumeles ? 2 : 1,
    pieds,
    coloris,
    tetes,
    protection: protection && protection.prix !== null ? protection : null,
  };
}
