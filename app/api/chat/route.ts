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
import { ANNE_PROMPT, CONSIGNES_INVITATION_CONJOINT } from "@/lib/anne-prompt";
import { INVITATION_CONJOINT } from "@/lib/fonctionnalites";
import { CATALOGUE, normaliserDimension } from "@/lib/catalogue";
import { compterPieces, prixLivraison, supplementChambreMemeJour } from "@/lib/livraison";
import { categorie, etatMonLit } from "@/lib/mon-lit";
import { corrigerEtat, prixProduit, vueParRef } from "@/lib/serveur/produits";
import { euros } from "@/lib/vue-produit";
import type { Deballe, Presentation, Recommandation } from "@/lib/recommandation";

// Références acceptées pour une recommandation : les matelas et ensembles du catalogue (le modèle ne peut pas en inventer).
const REFS_MATELAS = CATALOGUE.filter((p) => ["matelas", "pack", "matelas_relaxation"].includes(p.categorie)).map((p) => p.ref) as [
  string,
  ...string[],
];
const refMatelas = z.enum(REFS_MATELAS);

const CONSIGNE_PRESENTATION: Record<Presentation, string> = {
  deballe:
    "\n\n# Présentation de la recommandation (mode du site : déballe)\nPour présenter ta recommandation, appelle presenter_deballe (jamais presenter_recommandation), sans texte avant : l'outil joue ta présentation message par message.",
  revelation:
    "\n\n# Présentation de la recommandation (mode du site : révélation)\nPour présenter ta recommandation, appelle presenter_recommandation (jamais presenter_deballe), sans texte avant : l'outil affiche l'analyse, la révélation et le trio.",
};

const N_PHRASE_PRIX = 43;

export const maxDuration = 60;

const MODELE = process.env.ANNE_MODEL ?? "anthropic/claude-sonnet-5.5";

export async function POST(req: Request) {
  const { messages, presentation: demandee }: { messages: UIMessage[]; presentation?: string } = await req.json();
  const presentation: Presentation = demandee === "revelation" ? "revelation" : "deballe";
  // La phrase sur le prix n'est dite qu'une fois par conversation, même si le client change de matelas.
  const phrasePrixDite = messages.some((m) =>
    m.parts.some(
      (p) =>
        p.type === "tool-presenter_deballe" &&
        ((p as { output?: { messages?: { n: number }[] } }).output?.messages ?? []).some((x) => x.n === N_PHRASE_PRIX)
    )
  );

  const result = streamText({
    model: MODELE,
    instructions: ANNE_PROMPT + (INVITATION_CONJOINT ? CONSIGNES_INVITATION_CONJOINT : "") + CONSIGNE_PRESENTATION[presentation],
    messages: await convertToModelMessages(messages),
    // Anne s'arrête dès qu'elle a posé sa question : le client répond en cliquant.
    // Elle s'arrête aussi après une présentation : le client répond avec les boutons de la présentation.
    stopWhen: [isStepCount(8), hasToolCall("poser_question"), hasToolCall("presenter_recommandation"), hasToolCall("presenter_deballe")],
    tools: {
      rechercher_produits: tool({
        description:
          "Cherche dans le catalogue (référentiel Epeda et Drouault) et renvoie les prix TTC pour une dimension : prixTTC est le prix que paie le client (le prix d'Anne), prixConseilleMarque le prix conseillé par la marque. À utiliser avant de citer un produit, une épaisseur ou un prix. Si la catégorie est inconnue, l'omettre et chercher par texte.",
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
              const { prix, prixConseille } = prixProduit(p, dim);
              const corpus = `${p.nom} ${p.marque} ${p.confort ?? ""} ${p.description ?? ""} ${p.collection} ${p.categorie}`
                .toLowerCase()
                .normalize("NFD")
                .replace(/[\u0300-\u036f]/g, "");
              const score = mots.filter((m) => corpus.includes(m)).length;
              return { p, prix, prixConseille, score };
            })
            .filter((r) => (mots.length ? r.score > 0 : true))
            .filter((r) => (epaisseurMaxCm ? (r.p.epaisseurCm ?? 99) <= epaisseurMaxCm : true))
            .filter((r) => (budgetMax && r.prix !== null ? r.prix <= budgetMax * 1.25 : true))
            .sort((a, b) => b.score - a.score || (a.prix ?? 0) - (b.prix ?? 0))
            .slice(0, 8)
            .map(({ p, prix, prixConseille }) => ({
              ref: p.ref,
              nom: p.nom,
              collection: `${p.marque} ${p.collection}`,
              categorie: p.categorie,
              confort: p.confort,
              epaisseurCm: p.epaisseurCm,
              fabriqueEnFrance: p.fabriqueEnFrance,
              ...(p.categorie === "matelas" || p.categorie === "pack" ? { capitonne: !!p.capitonne } : {}),
              coloris: p.coloris.length ? `${p.coloris.length} coloris (ex. ${p.coloris.slice(0, 4).join(", ")})` : null,
              description: p.description,
              dimension: dim ?? null,
              prixTTC: prix,
              ...(prixConseille ? { prixConseilleMarque: prixConseille } : {}),
              dimensionsDisponibles: Object.keys(p.prix),
            }));
          return {
            resultats,
            note: resultats.length
              ? "prixTTC = prix payé par le client, TTC, éco-participation incluse : c'est le seul prix que tu cites et compares. prixConseilleMarque n'est qu'une référence. Jamais de pourcentage, de remise ni de prix barré. Si prixTTC est null, la dimension n'existe pas pour ce produit."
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
      presenter_recommandation: tool({
        description:
          "Présente la recommandation : l'analyse (tirée des vraies réponses du client), la révélation du choix d'Anne, puis le trio (même confort moins cher, choix d'Anne, pour aller plus loin). Les trois produits viennent de rechercher_produits. Appeler en dernier, sans texte avant.",
        inputSchema: z.object({
          dimension: z.string().describe("ex. 160x200"),
          prenom: z.string().optional().describe("Prénom du client s'il l'a donné"),
          analyse: z
            .array(z.object({ dit: z.string().describe("Ce que le client a dit, avec ses mots, ex. « Vous sentez un creux au réveil »"), donc: z.string().describe("Ce que ça implique, ex. « Il vous faut un soutien ferme »") }))
            .min(2)
            .max(4),
          choix: z.object({
            ref: refMatelas,
            raisons: z
              .array(z.object({ vousAvezDit: z.string().describe("Citation courte du client, sans guillemets"), benefice: z.string().describe("Le bénéfice du produit qui y répond, en une phrase") }))
              .min(2)
              .max(3),
            pointsCoupe: z.array(z.string()).max(3).describe("3 points courts sur ce qu'on voit en coupe, seulement ce qui est vrai pour ce produit").default([]),
          }),
          moinsCher: z.object({ ref: refMatelas, phrase: z.string().describe("« Le même confort, moins cher » : ce qu'on garde") }).optional(),
          plusLoin: z.object({ ref: refMatelas, phrase: z.string().describe("« Pour aller plus loin » : ce qu'il apporte de plus") }).optional(),
          phraseMonteeGamme: z.string().optional().describe("Une phrase qui relie la montée en gamme au problème du client"),
        }),
        execute: async (e): Promise<Recommandation | { ok: false; note: string }> => {
          const choix = vueParRef(e.choix.ref, e.dimension);
          if (!choix) return { ok: false, note: "Produit introuvable." };
          const moinsCher = e.moinsCher && vueParRef(e.moinsCher.ref, e.dimension);
          const plusLoin = e.plusLoin && vueParRef(e.plusLoin.ref, e.dimension);
          return {
            ok: true,
            dimension: e.dimension,
            prenom: e.prenom,
            analyse: e.analyse,
            choix: { produit: choix, raisons: e.choix.raisons, pointsCoupe: e.choix.pointsCoupe ?? [] },
            moinsCher: moinsCher && e.moinsCher ? { produit: moinsCher, phrase: e.moinsCher.phrase } : undefined,
            plusLoin: plusLoin && e.plusLoin ? { produit: plusLoin, phrase: e.plusLoin.phrase } : undefined,
            phraseMonteeGamme: e.phraseMonteeGamme,
          };
        },
      }),
      presenter_deballe: tool({
        description:
          "Présente la recommandation comme en boutique, en messages courts joués l'un après l'autre (50 mots max chacun, un seul visuel par message). Tu écris les textes ; les visuels et les données produit viennent du catalogue. Appeler en dernier, sans texte avant.",
        inputSchema: z.object({
          dimension: z.string(),
          produitRef: refMatelas.describe("Le choix d'Anne"),
          monteeRef: refMatelas.optional().describe("La montée en gamme"),
          zones: z.object({ produit: z.number().int(), montee: z.number().int().optional() }).describe("Nombre de zones de confort (catalogue)"),
          resumeReponses: z.string().describe("3 à 4 mots-clés des réponses du client, ex. « chaleur, à deux, confort équilibré »"),
          label: z.object({ produit: z.string().optional(), montee: z.string().optional() }).describe("Label, ex. « Origine France Garantie », seulement s'il existe"),
          textes: z.object({
            analyse: z.string().describe("M1 : ce que le client a dit → ce qu'il lui faut, avec SES mots. Finir par « Voici ce que je vous conseille. » (jamais « J'ai votre lit »)"),
            marque: z.string().optional().describe("M2 : seulement si la marque n'est pas Epeda (pour Epeda, le site a son texte)"),
            pedagogie: z.string().describe("M3 : les zones de confort, zone bassin renforcée"),
            teasing: z
              .string()
              .describe("Le teasing, 50 mots max : tu décris le matelas SANS le montrer, sans son nom, sans prix ; chaque caractéristique reprend le problème du client (ex. « Celui que j'ai choisi pour vous garde votre dos droit, avec une zone bassin renforcée. Ses ressorts laissent circuler l'air : vous qui avez chaud, vous le sentirez. »). Capitonnage seulement si le modèle est capitonné."),
            reassurance: z.string().describe("M6 : une phrase courte qui introduit la tranquillité (100 nuits, c'est toi qui t'occupes de l'échange)"),
            montee: z.string().optional().describe("M7 : UNE ligne sur le modèle « le même confort, en plus… », ex. « Le même soutien très ferme, en plus épais (32 cm), 7 zones, capitonné à la main ». Jamais « le meilleur »."),
          }),
        }),
        execute: async (e): Promise<Deballe | { ok: false; note: string }> => {
          const produit = vueParRef(e.produitRef, e.dimension);
          if (!produit) return { ok: false, note: "Produit introuvable." };
          const montee = e.monteeRef ? (vueParRef(e.monteeRef, e.dimension) ?? undefined) : undefined;
          const t = e.textes;
          const epeda = produit.marque.toLowerCase() === "epeda";
          // Le capitonnage vient du catalogue, pas du modèle (règle du 18/12/2026).
          const capitonneMain = { produit: produit.capitonne, montee: montee?.capitonne };
          // La phrase sur le prix, une seule fois par conversation, juste après la carte révélée (montants du catalogue).
          const phrasePrix =
            !phrasePrixDite && produit.prix !== null && produit.prixConseille
              ? `J'ai négocié nos prix directement avec les fabricants. Pour vous, ce sera ${euros(produit.prix)}, au lieu des ${euros(produit.prixConseille)} conseillés par ${produit.marque}.`
              : null;
          const reassurance = epeda && ["matelas", "pack", "sommier"].includes(produit.categorie);
          const messages = [
            { n: 1, titre: "L'analyse", texte: t.analyse, visuel: "aucun" as const },
            ...(epeda
              ? [{ n: 2, titre: "La marque", texte: "Je vous emmène chez Epeda. C'est la literie de nombreux grands hôtels : vous dormirez chez vous sur le lit d'un bel hôtel.", visuel: "hotels" as const, pause: "voir" as const }]
              : t.marque
                ? [{ n: 2, titre: "La marque", texte: t.marque, visuel: "aucun" as const, pause: "voir" as const }]
                : []),
            { n: 3, titre: "La pédagogie", texte: t.pedagogie, visuel: "zones" as const },
            { n: 4, titre: "La technologie", texte: "Voici comment est fait un matelas à ressorts ensachés.", visuel: "coupe" as const },
            { n: 41, titre: "Le teasing", texte: t.teasing, visuel: "aucun" as const, pause: "decouvrir" as const },
            { n: 42, titre: "La révélation", texte: "Le voici.", visuel: "revelation" as const },
            ...(phrasePrix ? [{ n: N_PHRASE_PRIX, titre: "Le prix d'Anne", texte: phrasePrix, visuel: "aucun" as const }] : []),
            { n: 6, titre: "La réassurance", texte: t.reassurance, visuel: reassurance ? ("reassurance" as const) : ("aucun" as const) },
            ...(montee
              ? [{ n: 7, titre: "La montée en gamme", texte: `Le ${produit.nom} est le bon choix pour vous : il répond à tout ce que vous m'avez dit.`, visuel: "montee" as const }]
              : []),
            {
              n: 8,
              titre: "Le choix",
              texte: montee ? "Les deux vous iront. Lequel vous ressemble ?" : `Le ${produit.nom} vous ressemble ?`,
              visuel: "choix" as const,
            },
          ];
          return {
            ok: true,
            dimension: e.dimension,
            produit,
            montee,
            zones: e.zones,
            capitonneMain: { produit: capitonneMain.produit, montee: capitonneMain.montee },
            label: e.label,
            differences: t.montee,
            resumeReponses: e.resumeReponses,
            messages,
          };
        },
      }),
      proposer_garder_lit: tool({
        description:
          "Affiche « Je vous garde votre lit ? » (e-mail pour retrouver son lit). Seulement quand le client dit qu'il va réfléchir et qu'il a déjà choisi au moins un produit. Jamais pendant les questions.",
        inputSchema: z.object({}),
        execute: async () => ({ ok: true }),
      }),
      envoyer_recapitulatif: tool({
        description:
          "Affiche le bouton d'envoi du récapitulatif de « Mon lit » (lien en lecture seule, valable 30 jours) que le client transmet lui-même, par exemple à son conjoint. À appeler quand il doit en parler à quelqu'un ou demande le récapitulatif, après ta phrase courte.",
        inputSchema: z.object({}),
        execute: async () => ({ ok: true, note: "Bouton d'envoi affiché." }),
      }),
      // L'outil d'invitation n'existe que si l'interrupteur est allumé.
      ...(INVITATION_CONJOINT
        ? {
          inviter_conjoint: tool({
            description:
              "Affiche la carte d'invitation du conjoint (il répondra aux mêmes trois questions depuis son téléphone). À appeler UNE fois, quand le client dit dormir à deux, avant ta question suivante.",
            inputSchema: z.object({}),
            execute: async () => ({ ok: true, note: "Carte d'invitation affichée. Continue le cadrage sans attendre la réponse du conjoint." }),
          }),
          }
        : {}),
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
        // Les prix affichés viennent du catalogue (prix d'Anne et prix conseillé), pas du texte d'Anne.
        execute: async (etat) => ({ ok: true, etat: corrigerEtat(etat) }),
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
