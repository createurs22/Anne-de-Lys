import {
  convertToModelMessages,
  hasToolCall,
  createUIMessageStreamResponse,
  isStepCount,
  streamText,
  tool,
  toUIMessageStream,
  type UIMessage,
} from "ai";
import { z } from "zod";
import { ANNE_PROMPT } from "@/lib/anne-prompt";
import { CATALOGUE, normaliserDimension, prixPour } from "@/lib/catalogue";
import { compterPieces, prixLivraison, supplementChambreMemeJour } from "@/lib/livraison";
import { categorie, etatMonLit } from "@/lib/mon-lit";

export const maxDuration = 60;

const MODELE = process.env.ANNE_MODEL ?? "anthropic/claude-sonnet-5.5";

export async function POST(req: Request) {
  const { messages }: { messages: UIMessage[] } = await req.json();

  const result = streamText({
    model: MODELE,
    instructions: ANNE_PROMPT,
    messages: await convertToModelMessages(messages),
    // Anne s'arrête dès qu'elle a posé sa question : le client répond en cliquant.
    stopWhen: [isStepCount(8), hasToolCall("poser_question")],
    tools: {
      rechercher_produits: tool({
        description:
          "Cherche dans le catalogue (référentiel Epeda et Drouault) et renvoie les prix TTC pour une dimension. À utiliser avant de citer un produit, une épaisseur ou un prix. Si la catégorie est inconnue, l'omettre et chercher par texte.",
        inputSchema: z.object({
          categorie: categorie.optional(),
          dimension: z.string().optional().describe("ex. 160x200, 140x190, 2x80x200 (sommiers jumelés), 65x65"),
          texte: z
            .string()
            .optional()
            .describe("Mots à chercher dans le confort, le nom ou la description, ex. « équilibré », « très ferme », « latex »"),
          budgetMax: z.number().optional(),
          epaisseurMaxCm: z
            .number()
            .optional()
            .describe("Épaisseur maximale, ex. 16 pour un sommier extra-plat ou semi-extra-plat, 23 pour un lit encastrable"),
        }),
        execute: async ({ categorie, dimension, texte, budgetMax, epaisseurMaxCm }) => {
          const mots = (texte ?? "")
            .toLowerCase()
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .split(/[\s,]+/)
            .filter((m) => m.length > 2);
          const dim = dimension ? normaliserDimension(dimension) : undefined;
          const resultats = CATALOGUE.filter((p) => !categorie || p.categorie === categorie)
            .map((p) => {
              const prix = prixPour(p, dim);
              const corpus = `${p.nom} ${p.marque} ${p.confort ?? ""} ${p.description ?? ""} ${p.collection} ${p.categorie}`
                .toLowerCase()
                .normalize("NFD")
                .replace(/[\u0300-\u036f]/g, "");
              const score = mots.filter((m) => corpus.includes(m)).length;
              return { p, prix, score };
            })
            .filter((r) => (mots.length ? r.score > 0 : true))
            .filter((r) => (epaisseurMaxCm ? (r.p.epaisseurCm ?? 99) <= epaisseurMaxCm : true))
            .filter((r) => (budgetMax && r.prix !== undefined ? r.prix <= budgetMax * 1.25 : true))
            .sort((a, b) => b.score - a.score || (a.prix ?? 0) - (b.prix ?? 0))
            .slice(0, 8)
            .map(({ p, prix }) => ({
              ref: p.ref,
              nom: p.nom,
              collection: `${p.marque} ${p.collection}`,
              categorie: p.categorie,
              confort: p.confort,
              epaisseurCm: p.epaisseurCm,
              fabriqueEnFrance: p.fabriqueEnFrance,
              coloris: p.coloris.length ? `${p.coloris.length} coloris (ex. ${p.coloris.slice(0, 4).join(", ")})` : null,
              description: p.description,
              dimension: dim ?? null,
              prixTTC: prix ?? null,
              dimensionsDisponibles: Object.keys(p.prix),
            }));
          return {
            resultats,
            note: resultats.length
              ? "Prix de vente TTC, éco-participation incluse. Si prixTTC est null, la dimension n'existe pas pour ce produit."
              : "Aucun produit ne correspond dans le catalogue. Ne l'invente pas : dis-le en une phrase et propose le produit le plus proche (refais une recherche plus large).",
          };
        },
      }),
      poser_question: tool({
        description:
          "Pose UNE question au client avec des réponses toutes prêtes, affichées en boutons cliquables. À utiliser pour chaque question. Une seule information par question. Appeler en dernier : la conversation s'arrête jusqu'à la réponse du client.",
        inputSchema: z.object({
          question: z.string().describe("Une seule question, courte (15 mots max), sur une seule information"),
          reponses: z
            .array(
              z.object({
                libelle: z.string().describe("Réponse courte, à la première personne, ex. « Trop mou, je m'enfonce »"),
                detail: z.string().optional().describe("Précision facultative en quelques mots, ex. « le plus courant »"),
              })
            )
            .min(2)
            .max(5)
            .describe("2 à 5 réponses probables, de la plus courante à la plus rare"),
        }),
        execute: async () => ({ ok: true, note: "Question affichée. Attends la réponse du client." }),
      }),
      inviter_conjoint: tool({
        description:
          "Affiche la carte d'invitation du conjoint (il répondra aux mêmes trois questions depuis son téléphone). À appeler UNE fois, quand le client dit dormir à deux, avant ta question suivante.",
        inputSchema: z.object({}),
        execute: async () => ({ ok: true, note: "Carte d'invitation affichée. Continue le cadrage sans attendre la réponse du conjoint." }),
      }),
      services_livraison: tool({
        description:
          "Calcule le prix de la livraison avec installation dans la chambre et reprise de l'ancienne literie, d'après les pièces du lit (matelas, sommiers, tête de lit). Donner les lignes du projet. Pour une chambre supplémentaire commandée le même jour, donner aussi piecesDejaCommandees.",
        inputSchema: z.object({
          lignes: z
            .array(z.object({ categorie: z.string(), dimension: z.string().optional(), quantite: z.number().optional() }))
            .describe("Lignes du projet (les compléments sans pièce sont ignorés)"),
          piecesDejaCommandees: z
            .number()
            .optional()
            .describe("Pièces de la chambre déjà commandée AUJOURD'HUI, si le client ajoute une chambre le même jour"),
        }),
        execute: async ({ lignes, piecesDejaCommandees }) => {
          const pieces = compterPieces(lignes);
          const base = {
            pieces,
            livraisonPiedImmeuble: 0,
            installationAvecReprise: prixLivraison(pieces),
            regle:
              "1 pièce 79 €, 2 pièces 89 €, 3 pièces 99 €, puis +10 € par pièce. Une pièce = un matelas, un sommier ou une tête de lit ; deux sommiers de 80 pour un même lit (2x80x200) = une pièce. Livraison au pied de l'immeuble offerte.",
          };
          if (piecesDejaCommandees === undefined) return base;
          return {
            ...base,
            supplementChambreMemeJour: supplementChambreMemeJour(piecesDejaCommandees, pieces),
            note: "Valable si la commande est passée aujourd'hui avant minuit : les deux chambres partent ensemble. Sinon, livraison séparée au tarif normal.",
          };
        },
      }),
      mettre_a_jour_mon_lit: tool({
        description:
          "Met à jour le panneau « Mon lit » affiché au client. Envoyer l'état COMPLET du projet à chaque appel.",
        inputSchema: etatMonLit,
        execute: async () => ({ ok: true }),
      }),
    },
  });

  return createUIMessageStreamResponse({
    stream: toUIMessageStream({
      stream: result.stream,
      onError: (e) => {
        console.error("[anne] erreur", e);
        return "Anne est momentanément indisponible.";
      },
    }),
  });
}
