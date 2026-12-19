// Données du moment de la recommandation (outil presenter_recommandation, maquettes du 18/12/2026, page 2)
// et de la déballe (outil presenter_deballe, page 3). Les produits viennent toujours du catalogue.
import type { VueProduit } from "@/lib/vue-produit";

export type Raison = { vousAvezDit: string; benefice: string };

export type Recommandation = {
  ok: true;
  dimension: string;
  prenom?: string;
  analyse: { dit: string; donc: string }[];
  choix: { produit: VueProduit; raisons: Raison[]; pointsCoupe: string[] };
  moinsCher?: { produit: VueProduit; phrase: string };
  plusLoin?: { produit: VueProduit; phrase: string };
  phraseMonteeGamme?: string;
};

export type Visuel = "aucun" | "hotels" | "zones" | "coupe" | "revelation" | "produit" | "reassurance" | "preuves" | "montee" | "choix";

// Rythme de la déballe (décisions d'Alex du 18-19/12/2026) : c'est le client qui fait avancer,
// avec trois pauses au plus, chacune avec un seul bouton.
//   « voir »      : après la marque, « Voir comment il est fait »
//   « decouvrir » : après le teasing, « Découvrir mon matelas »
//   la troisième pause est le choix en touchant une carte (visuel « choix »).
export type Pause = "voir" | "decouvrir";

export type MessageDeballe = { n: number; titre: string; texte: string; visuel: Visuel; pause?: Pause };

export type Deballe = {
  ok: true;
  dimension: string;
  produit: VueProduit;
  montee?: VueProduit;
  zones: { produit: number; montee?: number };
  capitonneMain: { produit: boolean; montee?: boolean };
  label: { produit?: string; montee?: string };
  differences?: string; // une ligne : ce que la montée en gamme apporte de plus
  resumeReponses?: string; // sous « Découvrir mon matelas » : « chaleur, à deux, confort équilibré »
  messages: MessageDeballe[];
};

export type Presentation = "deballe" | "revelation";
