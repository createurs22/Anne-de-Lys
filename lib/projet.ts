// Le mode projet (prompt CTO du 19/12/2026, 1 h 25, sections 4 à 6) : le client compose son lit, étape par étape,
// dès que son matelas est choisi. Ce fichier ne contient ni prix ni produit inventé : les options viennent du
// catalogue (lib/serveur/projet.ts), les prix sont calculés côté serveur (prix d'Anne).
import type { EtatMonLit, LigneMonLit } from "@/lib/mon-lit";
import { compterPieces, prixLivraison } from "@/lib/livraison";
import { avecArticle, type VueProduit } from "@/lib/vue-produit";

// Les sommiers qu'Epeda associe à chaque matelas (catalogues Epeda 2025). Le premier est « le sommier conçu pour
// ce matelas » ; le second « aussi associé ». Le plus moelleux passe devant si le client aime le moelleux.
export const SOMMIERS_ASSOCIES: Record<string, string[]> = {
  "matelas-macassar": ["sommier-suite", "sommier-laiton"],
  "matelas-gaya": ["sommier-suite", "sommier-laiton"],
  "matelas-bassinot": ["sommier-suite", "sommier-laiton"],
  "matelas-chaillot": ["sommier-suite", "sommier-laiton"],
  "matelas-zephyr": ["sommier-suite", "sommier-laiton"],
  "matelas-molitor": ["sommier-suite", "sommier-rotin"],
  "matelas-nymphe": ["sommier-suite", "sommier-rotin"],
  "matelas-dauphine": ["sommier-suite", "sommier-rotin"],
  "matelas-flore": ["sommier-suite", "sommier-rotin"],
  "matelas-orpheon": ["sommier-suite", "sommier-rotin"],
  "matelas-brume": ["sommier-suite", "sommier-rotin"],
  "matelas-marquette": ["sommier-noyer", "sommier-suite"],
  "matelas-broadway": ["sommier-noyer", "sommier-suite"],
  "matelas-embrun": ["sommier-noyer", "sommier-suite"],
  "matelas-gatsby": ["sommier-noyer", "sommier-suite"],
  "matelas-atoll": ["sommier-noyer", "sommier-suite"],
  "matelas-galactique": ["sommier-celeste", "sommier-terrestre"],
  "matelas-perseides": ["sommier-celeste", "sommier-terrestre"],
  "matelas-calliste": ["sommier-celeste", "sommier-univers"],
  "matelas-morphee": ["sommier-celeste", "sommier-univers"],
  "matelas-cassiopee": ["sommier-celeste", "sommier-univers"],
  // Lyrides et Astrée (une face) : sommiers sans cuvette. Le sommier à lattes passe en premier (Alex, 19/12/2026, 15 h).
  "matelas-lyrides": ["sommier-terrestre", "sommier-lunaire"],
  "matelas-astree": ["sommier-terrestre", "sommier-lunaire"],
};

// Ce qu'est chaque sommier (catalogues Epeda 2025) : la description de chaque carte vient d'ici, jamais d'un autre modèle.
// Terrestre = Céleste sans cuvette (lattes) ; Lunaire = Univers sans cuvette (ressorts).
export const SOMMIERS_INFO: Record<string, { suspension: "lattes" | "ressorts"; texte: string }> = {
  "sommier-suite": { suspension: "lattes", texte: "Lattes massives · confort ferme" },
  "sommier-noyer": { suspension: "lattes", texte: "Lattes massives · confort ferme" },
  "sommier-laiton": { suspension: "lattes", texte: "Lattes multiplis, 5 zones · confort moelleux" },
  "sommier-rotin": { suspension: "lattes", texte: "Lattes multiplis, 3 zones · confort médium" },
  "sommier-celeste": { suspension: "lattes", texte: "Lattes multiplis, 3 zones · confort médium" },
  "sommier-terrestre": { suspension: "lattes", texte: "Lattes multiplis, 3 zones · confort médium · sans cuvette (le Céleste sans cuvette)" },
  "sommier-univers": { suspension: "ressorts", texte: "Suspension à ressorts, 3 zones · confort médium" },
  "sommier-lunaire": { suspension: "ressorts", texte: "Suspension à ressorts, 3 zones · confort médium · sans cuvette (l'Univers sans cuvette)" },
};
export const SOMMIERS_MOELLEUX = ["sommier-laiton", "sommier-rotin"];

export const HAUTEURS_PIEDS = [10, 15, 17, 20] as const;
export const PROTECTION_OFFERTE = "protection-coton-absorb"; // le protège-matelas absorbant (décision du 19/12/2026)
export const REF_LIVRAISON = "livraison-installation";
export const REF_PIED_IMMEUBLE = "livraison-pied-immeuble";
export const LIBELLE_INSTALLATION = "Livraison dans votre chambre, installation et reprise de l'ancien lit";

// Le sommier choisi, dans le format choisi.
export function sommierChoisi(c: Compo, o: OptionsProjet) {
  const s = c.sommierRef ? o.sommiers.find((x) => x.vue.ref === c.sommierRef) : undefined;
  if (!s) return undefined;
  const vue = c.sommierFormat === "deux" && s.vueJumeles ? s.vueJumeles : s.vue;
  return { ...s, vue, deux: (vue.dimension ?? "").startsWith("2x"), coffre: s.role === "coffre" };
}

// Un sommier dans le format du matelas (vue), et en deux sommiers jumelés quand ce format existe aussi
// (en 160 × 200 : un sommier 160 × 200, ou deux sommiers 80 × 200 ; le matelas reste un 160 × 200).
export type OptionSommier = {
  vue: VueProduit;
  vueJumeles?: VueProduit;
  role: "concu" | "aussi" | "coffre";
  confort: string | null;
  hauteurCm: number | null;
  coloris: string[];
  collection: string;
};
export type OptionPieds = { vue: VueProduit; hauteur: number; teinte: string };
// vueDebord : la même tête dans la largeur au-dessus (environ 10 cm de débord de chaque côté), quand elle existe.
export type OptionTete = { vue: VueProduit; vueDebord?: VueProduit; coloris: string[]; hauteurCm: number | null; collection: string };
export type OptionsProjet = {
  dimension: string;
  matelas: VueProduit;
  sommiers: OptionSommier[];
  quantitePieds: number; // 2 jeux sous deux sommiers jumelés (format par défaut)
  pieds: OptionPieds[];
  coloris: string[];
  tetes: OptionTete[];
  protection: VueProduit | null;
};

export type Compo = {
  matelasRef: string;
  dimension: string;
  sommierRef?: string | null;
  sommierFormat?: "un" | "deux"; // un sommier d'un bloc, ou deux sommiers jumelés
  gardeSommier?: boolean; // undefined : question pas encore posée ; true : il garde le sien (on ne vend que le matelas)
  installation?: boolean; // livraison dans la chambre, installation et reprise : cochée par le client (offerte avec le lit complet)
  hauteurPieds?: number;
  piedsRef?: string | null;
  coloris?: string | null;
  teteRef?: string | null;
  teteDebord?: boolean; // tête plus large que le lit (environ 10 cm de chaque côté)
  colorisTete?: string | null; // un autre coloris pour la tête de lit (sinon, celui de l'ensemble)
  pasDeTete?: boolean;
  protection?: boolean; // ajoutée par le client (sans sommier, elle est payante)
  alerteHauteur?: boolean; // l'alerte de hauteur a été dite (une seule fois par lit)
  budgetVu?: boolean; // la phrase du budget dépassé a été dite (une seule fois)
  etape: number; // 1 matelas, 2 sommier, 3 tête de lit, 4 coloris, 5 pieds (nouvel ordre du 21/12/2026)
};

// Nouvel ordre (prompt CTO du 21/12/2026, 5.1) : les pieds en dernier, accordés au tissu et au sol.
export const ETAPES = ["Matelas", "Sommier", "Tête de lit", "Coloris", "Pieds"] as const;
export const TITRES_ETAPES = ["le matelas", "le sommier", "la tête de lit", "le coloris", "les pieds"] as const;

// La hauteur du lit : pieds + sommier + matelas (6). null si on ne la connaît pas encore.
export function hauteurLit(c: Compo, o: OptionsProjet): number | null {
  const s = sommierChoisi(c, o);
  if (!s?.hauteurCm) return null;
  const pieds = s.coffre ? 0 : o.pieds.find((p) => p.vue.ref === c.piedsRef)?.hauteur;
  if (pieds === undefined) return null;
  return Math.round(pieds + s.hauteurCm + (o.matelas.epaisseurCm ?? 0));
}

// « 8 pieds Cylindriques wengé, 17 cm » (5.7, 5.8).
export function libellePieds(p: OptionPieds, deux: boolean) {
  const modele = p.vue.nom.replace(/^Pieds /, "").replace(/ \(jeu de 4\)$/, "").replace(/\s*\d+(\.\d+)?\s*cm$/, "");
  const [premier, ...reste] = modele.split(" ");
  const pluriel = /s$/.test(premier) ? premier : `${premier}s`;
  return `${deux ? 8 : 4} pieds ${[pluriel, ...reste].join(" ")}, ${p.hauteur} cm`;
}

export function teteChoisie(c: Compo, o: OptionsProjet) {
  const t = c.teteRef ? o.tetes.find((x) => x.vue.ref === c.teteRef) : undefined;
  if (!t) return undefined;
  return { ...t, vue: c.teteDebord && t.vueDebord ? t.vueDebord : t.vue };
}
export const colorisDeLaTete = (c: Compo) => c.colorisTete ?? c.coloris ?? null;

// Coloris de l'ensemble : ceux du sommier choisi, et de la tête de lit si elle existe dans ce coloris.
export function colorisEnsemble(c: Compo, o: OptionsProjet) {
  const s = sommierChoisi(c, o);
  const t = teteChoisie(c, o);
  const base = s ? s.coloris : t ? t.coloris : o.coloris;
  if (!(t && s)) return base;
  const communs = base.filter((x) => t.coloris.includes(x));
  return communs.length ? communs : base; // ex. coffre en bois : le coffre a ses coloris, la tête les siens
}
export function ensemblePossible(c: Compo, o: OptionsProjet) {
  const s = sommierChoisi(c, o);
  const t = teteChoisie(c, o);
  return !s || !t || s.coloris.some((x) => t.coloris.includes(x));
}

// Noms des tissus tels qu'on les lit (le catalogue les donne sans accents) et une teinte pour la pastille.
export const TISSUS: Record<string, { nom: string; teinte: string }> = {
  "Chenille Ocre": { nom: "Chenillé ocre", teinte: "#C08B3E" },
  "Chenille Gris": { nom: "Chenillé gris", teinte: "#8E8C88" },
  "Chenille Fougere": { nom: "Chenillé fougère", teinte: "#6E7B55" },
  "Chenille Grege": { nom: "Chenillé grège", teinte: "#B7AA94" },
  "Chenille Lin": { nom: "Chenillé lin", teinte: "#D8CCB4" },
  "Jersey Galet": { nom: "Jersey galet", teinte: "#A59C8E" },
  "Jersey Gris Fonce": { nom: "Jersey gris foncé", teinte: "#4D4D4F" },
  "Trame Gris Clair": { nom: "Tramé gris clair", teinte: "#BDBDBA" },
  "Trame Jeans": { nom: "Tramé jeans", teinte: "#4F6379" },
  "Trame Marron": { nom: "Tramé marron", teinte: "#6B5343" },
  "Chevron Lin": { nom: "Tramé chevron lin", teinte: "#CFC4AE" },
  "Chine Gris Urbain": { nom: "Chiné gris urbain", teinte: "#77787A" },
  "Chine Naturel": { nom: "Chiné naturel", teinte: "#CBC1AE" },
  "Tisse Gris Fume": { nom: "Tissé gris fumé", teinte: "#62615F" },
  "Tisse Taupe": { nom: "Tissé taupe", teinte: "#8A7B6C" },
  "Enduit Moka": { nom: "Enduit moka", teinte: "#5A4336" },
  "Gris Anthracite": { nom: "Gris anthracite", teinte: "#3F4043" },
  "Gris Perle": { nom: "Gris perle", teinte: "#BFBDB8" },
  Sable: { nom: "Sable", teinte: "#CDB894" },
  Terracotta: { nom: "Terracotta", teinte: "#B4653F" },
  "Trame Argente": { nom: "Tramé argenté", teinte: "#A9A9A6" },
  "Trame Denim": { nom: "Tramé denim", teinte: "#3E5470" },
  "Trame Mordore": { nom: "Tramé mordoré", teinte: "#9C7A45" },
  "Velours Bleu": { nom: "Velours bleu", teinte: "#25395E" },
  "Vert D'Eau": { nom: "Vert d'eau", teinte: "#A9C1B4" },
  "Vieux Rose": { nom: "Vieux rose", teinte: "#C59A94" },
  // Sommiers coffres en bois (Aurore)
  "Bois Blanchi": { nom: "Bois blanchi", teinte: "#E6DCCB" },
  Chene: { nom: "Chêne", teinte: "#B8925F" },
  Wenge: { nom: "Wengé", teinte: "#3B2A20" },
  Blanc: { nom: "Blanc", teinte: "#F4F2EC" },
};

// Sur un sommier coffre, un matelas Dédicace se prend en blanc, d'office (Alex, 20/12/2026).
export const matelasBlancDOffice = (c: Compo, o: OptionsProjet) => !!sommierChoisi(c, o)?.coffre && o.matelas.collection === "Dédicace";
export const nomTissu = (c: string) => TISSUS[c]?.nom ?? c;

// La phrase d'Anne pour le sommier, d'après le sommier proposé en premier et le confort du client.
export function phraseSommier(matelas: string, s: OptionSommier, aimeMoelleux: boolean) {
  const confort = (s.confort ?? "").toLowerCase();
  const raison =
    aimeMoelleux && /moelleux|m[ée]dium/.test(confort)
      ? "Vous aimez le moelleux : c'est celui que je vous conseille."
      : !aimeMoelleux && /ferme/.test(confort)
        ? "Vous aimez le ferme : c'est celui que je vous conseille."
        : "C'est celui que je vous conseille.";
  return `Pour ${avecArticle(matelas)}, Epeda a conçu le sommier ${s.vue.nom}. ${raison}`;
}

const ligne = (v: VueProduit, extra: Partial<LigneMonLit> = {}): LigneMonLit => ({
  ref: v.ref,
  nom: v.nom,
  categorie: v.categorie as LigneMonLit["categorie"],
  dimension: v.dimension ?? undefined,
  quantite: 1,
  prixUnitaire: v.prix ?? 0,
  prixConseille: v.prixConseille,
  pourquoi: "",
  choisi: true,
  ...extra,
});

// Le lit composé, en lignes de « Mon lit » (prix d'Anne venus du serveur), avec les cadeaux :
// sommier → protège-matelas absorbant offert (envoi 1, avant le lit) ;
// sommier + tête de lit → livraison avec installation dans la chambre et reprise offerte.
export function lignesProjet(c: Compo, o: OptionsProjet): LigneMonLit[] {
  const sommier = sommierChoisi(c, o);
  const lignes: LigneMonLit[] = [ligne(o.matelas, matelasBlancDOffice(c, o) ? { nom: `Matelas ${o.matelas.nom} · Blanc` } : {})];
  // Un coffre se pose au sol : pas de pieds.
  const pieds = sommier && !sommier.coffre && c.piedsRef ? o.pieds.find((p) => p.vue.ref === c.piedsRef) : undefined;
  const tete = teteChoisie(c, o);
  const tissu = c.coloris ? ` · ${nomTissu(c.coloris)}` : "";
  const ct = c.colorisTete ?? (ensemblePossible(c, o) ? c.coloris : null);
  const tissuTete = ct ? ` · ${nomTissu(ct)}` : "";
  // Ordre du récapitulatif : matelas, sommier, tête de lit, pieds, livraison (19/12/2026, 18 h).
  if (sommier) lignes.push(ligne(sommier.vue, { nom: `Sommier ${sommier.coffre ? "coffre " : ""}${sommier.vue.nom}${tissu}` }));
  if (tete)
    lignes.push(
      ligne(tete.vue, {
        nom: `Tête de lit ${tete.vue.nom}${tissuTete}${c.teteDebord ? ` · ${tete.vue.dimension} cm de large` : ""}`,
        dimension: c.teteDebord ? undefined : (tete.vue.dimension ?? undefined),
      })
    );
  if (pieds)
    lignes.push(
      ligne(pieds.vue, {
        // Deux sommiers : « 8 pieds (2 jeux de 4) », comptés dans le prix (19/12/2026, 23 h 30).
        nom: `Pieds ${pieds.vue.nom.replace(/^Pieds /, "").replace(/ \(jeu de 4\)$/, "")}${sommier?.deux ? " · 8 pieds (2 jeux de 4)" : ""}`,
        quantite: sommier?.deux ? 2 : 1,
        prixConseille: null,
      })
    );
  const avecMatelas = !!c.matelasRef;
  if (o.protection && ((avecMatelas && sommier) || c.protection)) {
    lignes.push(
      avecMatelas && sommier
        ? ligne(o.protection, { prixUnitaire: 0, prixConseille: null, offertAuLieuDe: o.protection.prix ?? undefined, envoi: 1 })
        : ligne(o.protection, { prixConseille: null, envoi: 1 })
    );
  }
  // La livraison (19/12/2026, 2 h 10) : par défaut au pied de l'immeuble, gratuite. L'installation dans la chambre
  // avec reprise est une option que le client coche ; avec le lit complet, elle s'ajoute d'elle-même, offerte.
  // Jamais un ajout payant non choisi (vente à distance).
  const pieces = compterPieces(lignes);
  const prixLiv = prixLivraison(Math.max(1, pieces));
  const offerte = !!(avecMatelas && sommier && tete);
  if (offerte || c.installation) {
    lignes.push({
      ref: REF_LIVRAISON,
      nom: LIBELLE_INSTALLATION,
      categorie: "service",
      quantite: 1,
      prixUnitaire: offerte ? 0 : prixLiv,
      offertAuLieuDe: offerte ? prixLiv : undefined,
      pourquoi: "",
      choisi: true,
    });
  } else {
    lignes.push({ ref: REF_PIED_IMMEUBLE, nom: "Livraison au pied de l'immeuble", categorie: "service", quantite: 1, prixUnitaire: 0, pourquoi: "", choisi: true });
  }
  return lignes;
}

export function etatProjet(c: Compo, o: OptionsProjet, profil: EtatMonLit["profil"] = {}): EtatMonLit {
  return { profil: { ...profil, dimension: profil.dimension ?? c.dimension }, lignes: lignesProjet(c, o) };
}

// Les cadeaux (version simplifiée d'Alex du 19/12/2026, 1 h 23) : seulement les cadeaux acquis, puis une phrase.
export function prixInstallation(c: Compo, o: OptionsProjet) {
  return prixLivraison(compterPieces(lignesProjet({ ...c, installation: false }, o)));
}

// Les cadeaux supposent le matelas acheté ici (décision d'Alex, 19/12/2026, 19 h 37) :
// protège-matelas offert = matelas + sommier ; livraison dans la chambre offerte = matelas + sommier + tête de lit.
export function cadeaux(c: Compo, o: OptionsProjet) {
  if (!c.matelasRef) return { acquis: [], prochain: null };
  const sommier = sommierChoisi(c, o);
  const tete = !!c.teteRef;
  const valeurProtection = o.protection?.prix ?? null;
  const conseille = o.sommiers[0]?.vue.nom;
  const pieces = 1 + (sommier ? 1 : 0) + (tete ? 1 : 0);
  const acquis: { nom: string; valeur: number | null; offert: string }[] = [];
  if (sommier) acquis.push({ nom: "Protège-matelas absorbant", valeur: valeurProtection, offert: "offert" });
  if (sommier && tete) acquis.push({ nom: LIBELLE_INSTALLATION, valeur: prixLivraison(pieces), offert: "offerte" });
  const prochain = !sommier
    ? `Ajoutez le sommier ${conseille ?? ""} : votre protège-matelas est offert.`.replace("  ", " ")
    : !tete
      ? `Ajoutez une tête de lit : la livraison dans votre chambre, l'installation et la reprise de l'ancien lit (${prixLivraison(3)} €) sont offertes.`
      : "Votre lit est complet : vos deux cadeaux sont acquis.";
  return { acquis, prochain };
}

export const COUCHES = ["Matelas", "Sommier", "Tête", "Pieds", "Protection"] as const;
// Ce que compte chaque couche (19/12/2026, 15 h) : Matelas = le matelas choisi ; Sommier = un sommier Epeda ajouté ;
// Pieds = un jeu de pieds choisi (étape à part depuis le 19/12/2026, 18 h) ; Tête = une tête de lit ajoutée ;
// Protection = le protège-matelas (offert avec le sommier, ou ajouté). Matelas + sommier + tête + protège = 5 sur 5.
export function couchesRemplies(c: Compo) {
  return {
    Matelas: !!c.matelasRef,
    Sommier: !!c.sommierRef,
    Pieds: !!(c.sommierRef && (c.piedsRef || c.sommierRef === "sommier-aurore" || c.sommierRef === "sommier-elite")),
    Tête: !!c.teteRef,
    Protection: !!((c.matelasRef && c.sommierRef) || c.protection),
  } as Record<(typeof COUCHES)[number], boolean>;
}
