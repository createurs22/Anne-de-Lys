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

export type Visuel = "aucun" | "hotels" | "zones" | "coupe" | "revelation" | "produit" | "reassurance" | "preuves" | "montee" | "choix" | "eventail";

// Rythme de la déballe (décisions d'Alex du 18-19/12/2026) : c'est le client qui fait avancer,
// avec trois pauses au plus, chacune avec un seul bouton.
//   « voir »      : après la marque, « Voir comment il est fait »
//   « decouvrir » : après le teasing, « Découvrir mon matelas »
//   la révélation ouvre la fiche complète : rien n'arrive tant que le client n'a pas atteint le bas de la fiche ;
//   la troisième pause est le choix dans l'éventail (visuel « eventail », 19/12/2026).
export type Pause = "voir" | "continuer" | "decouvrir";

export type MessageDeballe = { n: number; titre: string; texte: string; visuel: Visuel; pause?: Pause };

export type Deballe = {
  ok: true;
  dimension: string;
  produit: VueProduit;
  montee?: VueProduit;
  moinsCher?: VueProduit; // « Le même confort, moins cher » (éventail)
  monteeAutre?: VueProduit; // « Voir un autre confort » : la deuxième montée en gamme pertinente
  pourquoi?: Raison[]; // « Pourquoi lui, pour vous » : « Vous avez dit « … » » → ce que le matelas apporte
  zones: { produit: number; montee?: number; moinsCher?: number; monteeAutre?: number };
  capitonneMain: { produit: boolean; montee?: boolean };
  label: { produit?: string; montee?: string };
  differences?: string; // une ligne : ce que la montée en gamme apporte de plus
  differencesMoinsCher?: string; // une ligne : ce que le moins cher garde, et ce qu'il n'a pas
  differencesAutre?: string;
  resumeReponses?: string; // sous « Découvrir mon matelas » : « chaleur, à deux, confort équilibré »
  messages: MessageDeballe[];
};

export type Presentation = "deballe" | "revelation";
