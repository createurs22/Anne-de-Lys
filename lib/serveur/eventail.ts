// L'éventail : une marche d'écart, pas plus (retours du test du 19/12/2026, 2 h 10).
// - « Le même confort, moins cher » : le modèle juste en dessous du choix d'Anne, même accueil et même soutien si possible.
// - « Si vous voulez vous faire plaisir » : le modèle juste au-dessus, choisi d'après ce que le client a dit ;
//   jamais le sommet de la gamme par défaut. « Voir un autre confort » montre la deuxième montée pertinente.
// La même logique est écrite dans lib/anne-prompt.ts, pour qu'Anne et l'écran proposent les mêmes modèles.
import { CATALOGUE, type Produit } from "@/lib/catalogue";
import { prixProduit } from "@/lib/serveur/produits";
import { avecArticle } from "@/lib/vue-produit";

// Les jumeaux Origines et les doublons de nom ne sont jamais proposés : on garde les noms Art Déco (exclusivités).
const JUMEAUX = ["matelas-atoll", "matelas-brume", "matelas-embrun", "matelas-flore", "matelas-gaya", "matelas-nymphe", "matelas-zephyr", "matelas-chaillot", "matelas-broadway"];
const GAMMES = ["Art Déco", "Dédicace"];

export type Profil = { probleme?: string; dormeurs?: string; confort?: string; encastrable?: string };

// Lit encastrable : l'épaisseur maximale du matelas, lue dans ce que le client a dit (« 23 cm ») ; 23 cm par défaut.
export function epaisseurMaxEncastrable(profil: Profil): number | null {
  if (!profil.encastrable) return null;
  const n = Number(profil.encastrable.replace(",", ".").match(/(\d+(?:\.\d+)?)\s*cm/i)?.[1] ?? NaN);
  return n >= 10 && n <= 40 ? n : 23;
}

const normal = (s?: string | null) => (s ?? "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
const soutien = (p: Produit) => normal(p.confort).split("soutien")[1]?.trim() ?? "";

function candidats(dimension: string) {
  return CATALOGUE.filter((p) => p.categorie === "matelas" && GAMMES.includes(p.collection) && !JUMEAUX.includes(p.ref))
    .map((p) => ({ p, prix: prixProduit(p, dimension).prix }))
    .filter((x): x is { p: Produit; prix: number } => x.prix !== null);
}

// Ce que le client a dit oriente la montée en gamme (dans cet ordre de priorité).
function envies(profil: Profil) {
  const dit = normal([profil.probleme, profil.dormeurs, profil.confort].join(" "));
  return {
    moelleux: /moelleux|enveloppant|cocoon|douceur/.test(dit),
    tresFerme: /tres ferme|porte|futon|tonique/.test(dit),
    aDeux: /deux|couple|conjoint|bouge|chaud|chaleur|transpir/.test(dit),
  };
}

// Fermeté de l'accueil et du soutien, pour trouver le confort le plus proche quand le même n'existe pas.
const RANG: [RegExp, number][] = [[/moelleux|enveloppant/, 0], [/equilibre/, 1], [/tonique|tres ferme/, 3], [/ferme/, 2]];
const rang = (s: string) => RANG.find(([r]) => r.test(s))?.[1] ?? 1;
const accueil = (p: Produit) => normal(p.confort).split("soutien")[0];
const distance = (a: Produit, b: Produit) => Math.abs(rang(accueil(a)) - rang(accueil(b))) + Math.abs(rang(soutien(a)) - rang(soutien(b)));

export function voisinsEventail(choixRef: string, dimension: string, profil: Profil = {}) {
  // Lit encastrable : jamais un voisin qui ne rentre pas dans le cadre (test du 20/12/2026, 2 h 55).
  const max = epaisseurMaxEncastrable(profil);
  const tous = candidats(dimension).filter((x) => max === null || x.p.ref === choixRef || (x.p.epaisseurCm ?? 99) <= max);
  const choix = tous.find((x) => x.p.ref === choixRef);
  if (!choix) return { moinsCher: undefined, montee: undefined, monteeAutre: undefined };

  // En dessous : le confort le plus proche, puis le plus cher (la marche juste en dessous).
  const moinsCher = tous
    .filter((x) => x.prix < choix.prix)
    .sort((a, b) => distance(a.p, choix.p) - distance(b.p, choix.p) || b.prix - a.prix)[0]?.p;

  // Au-dessus : les modèles plus chers, et ceux du même prix dans une autre gamme (Galactique pour la Calliste).
  // Un modèle qui n'apporte rien de plus (même confort, épaisseur, zones, capitonnage et gamme) n'est pas une montée en gamme.
  const sommet = Math.max(...tous.map((x) => x.prix));
  const apporte = (p: Produit) =>
    p.confort !== choix.p.confort ||
    zonesDe(p) > zonesDe(choix.p) ||
    p.collection !== choix.p.collection ||
    (p.epaisseurCm ?? 0) > (choix.p.epaisseurCm ?? 0) ||
    (!!p.capitonne && !choix.p.capitonne);
  const dessus = tous
    .filter((x) => x.p.ref !== choix.p.ref && x.prix >= choix.prix && x.prix < sommet && apporte(x.p))
    .sort((a, b) => a.prix - b.prix);
  const e = envies(profil);
  // B19 (21/12/2026) : la montée en gamme garde le soutien du choix d'Anne ; l'accueil suit ce que le client a dit.
  const memeSoutien = dessus.filter((x) => rang(soutien(x.p)) === rang(soutien(choix.p)));
  const base = memeSoutien.length ? memeSoutien : dessus;
  const pertinents = [
    ...base.filter((x) => x.p.confort === choix.p.confort && x.prix > choix.prix),
    ...(e.tresFerme ? base.filter((x) => /tres ferme/.test(soutien(x.p))) : []),
    ...(e.moelleux ? base.filter((x) => /moelleux/.test(normal(x.p.confort))) : []),
    ...(e.aDeux ? base.filter((x) => /equilibre/.test(soutien(x.p))) : []),
    ...base.filter((x) => x.prix > choix.prix),
  ];
  const vus = new Set<string>();
  const suite = pertinents.filter((x) => (vus.has(x.p.ref) ? false : (vus.add(x.p.ref), true))).map((x) => x.p);
  const montee = suite[0];
  // « Voir un autre confort » : la montée suivante, avec un autre accueil que la première.
  const autres = [...suite, ...dessus.map((x) => x.p).filter((p) => !suite.includes(p))];
  const monteeAutre = montee ? (autres.find((p) => p !== montee && accueil(p) !== accueil(montee)) ?? autres.find((p) => p !== montee)) : undefined;
  return { moinsCher, montee, monteeAutre };
}

// Zones et label (catalogues Epeda 2025) : Dédicace 7 zones et Origine France Garantie ; Macassar 5 ; Art Déco 3.
import { labelDe, zonesDe } from "@/lib/gamme";
export { labelDe, zonesDe };

const cm = (n: number) => `${String(n).replace(".", ",")} cm`;

// La ligne de différences, écrite à partir du catalogue (jamais par le modèle), sur le modèle validé :
// « tout le confort du Bassinot, en plus épais (33 cm), avec 7 zones au lieu de 3 et le label Origine France Garantie ».
export function differences(choix: Produit, autre: Produit) {
  const memeConfort = autre.confort === choix.confort;
  const morceaux: string[] = [];
  const ea = autre.epaisseurCm ?? 0;
  const ec = choix.epaisseurCm ?? 0;
  if (ea !== ec) morceaux.push(ea > ec ? `en plus épais (${cm(ea)})` : `un peu moins épais (${cm(ea)})`);
  if (zonesDe(autre) !== zonesDe(choix)) morceaux.push(`avec ${zonesDe(autre)} zones au lieu de ${zonesDe(choix)}`);
  if (autre.capitonne && !choix.capitonne) morceaux.push("capitonné à la main");
  if (!autre.capitonne && choix.capitonne) morceaux.push("sans capitonnage");
  if (labelDe(autre) && !labelDe(choix)) morceaux.push("le label Origine France Garantie");
  const nom = avecArticle(choix.nom).replace(/^le /, "du ").replace(/^la /, "de la ").replace(/^l'/, "de l'");
  const debut = memeConfort ? (autre.epaisseurCm && ea < ec ? "le même confort" : `tout le confort ${nom}`) : `un ${autre.confort}`;
  if (!morceaux.length) return debut;
  const liste = morceaux.length > 1 ? `${morceaux.slice(0, -1).join(", ")} et ${morceaux.at(-1)}` : morceaux[0];
  return `${debut}, ${liste}`;
}
