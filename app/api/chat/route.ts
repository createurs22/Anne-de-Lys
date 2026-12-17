import {
  convertToModelMessages,
  createUIMessageStreamResponse,
  isStepCount,
  streamText,
  tool,
  toUIMessageStream,
  type UIMessage,
} from "ai";
import { z } from "zod";
import { ANNE_PROMPT } from "@/lib/anne-prompt";
import { CATALOGUE, normaliserDimension, prixPour, SERVICES } from "@/lib/catalogue";
import { categorie, etatMonLit } from "@/lib/mon-lit";

export const maxDuration = 60;

const MODELE = process.env.ANNE_MODEL ?? "anthropic/claude-sonnet-5.5";

export async function POST(req: Request) {
  const { messages }: { messages: UIMessage[] } = await req.json();

  const result = streamText({
    model: MODELE,
    instructions: ANNE_PROMPT,
    messages: await convertToModelMessages(messages),
    stopWhen: isStepCount(8),
    tools: {
      rechercher_produits: tool({
        description:
          "Cherche des produits dans le catalogue d'Anne de Lys et renvoie leur prix TTC pour une dimension. À utiliser avant de citer un produit ou un prix.",
        inputSchema: z.object({
          categorie,
          dimension: z.string().optional().describe("ex. 160x200, 140x190, 2x80x200 (sommiers jumelés), 65x65"),
          texte: z
            .string()
            .optional()
            .describe("Mots à chercher dans le confort, le nom ou la description, ex. « équilibré », « très ferme », « latex »"),
          budgetMax: z.number().optional(),
        }),
        execute: async ({ categorie, dimension, texte, budgetMax }) => {
          const mots = (texte ?? "")
            .toLowerCase()
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .split(/[\s,]+/)
            .filter((m) => m.length > 2);
          const dim = dimension ? normaliserDimension(dimension) : undefined;
          const resultats = CATALOGUE.filter((p) => p.categorie === categorie)
            .map((p) => {
              const prix = prixPour(p, dim);
              const corpus = `${p.nom} ${p.confort ?? ""} ${p.description} ${p.collection}`
                .toLowerCase()
                .normalize("NFD")
                .replace(/[\u0300-\u036f]/g, "");
              const score = mots.filter((m) => corpus.includes(m)).length;
              return { p, prix, score };
            })
            .filter((r) => (mots.length ? r.score > 0 : true))
            .filter((r) => (budgetMax && r.prix !== undefined ? r.prix <= budgetMax * 1.25 : true))
            .sort((a, b) => b.score - a.score || (a.prix ?? 0) - (b.prix ?? 0))
            .slice(0, 8)
            .map(({ p, prix }) => ({
              ref: p.ref,
              nom: p.nom,
              collection: `${p.marque} ${p.collection}`,
              confort: p.confort,
              fabriqueEnFrance: p.fabriqueEnFrance,
              description: p.description,
              dimension: dim ?? null,
              prixTTC: prix ?? null,
              dimensionsDisponibles: Object.keys(p.prix),
            }));
          return {
            resultats,
            note:
              "Prix de vente TTC, éco-participation incluse. Si prixTTC est null, la dimension n'existe pas pour ce produit : propose une dimension disponible.",
          };
        },
      }),
      services_livraison: tool({
        description: "Renvoie les prix des services de livraison et d'installation avec reprise.",
        inputSchema: z.object({}),
        execute: async () => SERVICES,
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
        return e instanceof Error ? e.message : String(e);
      },
    }),
  });
}
