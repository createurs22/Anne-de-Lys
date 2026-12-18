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

export type Visuel = "aucun" | "atelier" | "zones" | "coupe" | "produit" | "preuves" | "face_a_face" | "choix";

export type MessageDeballe = { n: number; titre: string; texte: string; visuel: Visuel };

export type Deballe = {
  ok: true;
  dimension: string;
  produit: VueProduit;
  montee?: VueProduit;
  zones: { produit: number; montee?: number };
  capitonneMain: { produit: boolean; montee?: boolean };
  label: { produit?: string; montee?: string };
  messages: MessageDeballe[];
};

export type Presentation = "deballe" | "revelation";
