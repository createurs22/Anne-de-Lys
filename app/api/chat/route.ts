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
import { ANNE_PROMPT, CONSIGNES_INVITATION_CONJOINT, RAPPEL_REGLES } from "@/lib/anne-prompt";
import { consignesBudget } from "@/lib/budget";
import { alignement } from "@/lib/serveur/alignement";
import { differences, epaisseurMaxEncastrable, voisinsEventail, zonesDe } from "@/lib/serveur/eventail";
import { produitParRef } from "@/lib/catalogue";
import { libelleAjout } from "@/lib/piece";
import { filtrerMonLit } from "@/lib/filtre-lit";
import { MOTS_SANTE, PHRASE_CONSEILLER, PHRASE_SANTE } from "@/lib/sante";
import { normaliserTel, telMobile } from "@/lib/coordonnees";
import { redis } from "@/lib/serveur/redis";
import { cause, modeleAnne, noterErreur, noterSucces } from "@/lib/serveur/modele";
import { INVITATION_CONJOINT } from "@/lib/fonctionnalites";
import { CATALOGUE, normaliserDimension } from "@/lib/catalogue";
import { compterPieces, prixLivraison, supplementChambreMemeJour } from "@/lib/livraison";
import { categorie, etatAffiche, etatMonLit, type EtatMonLit } from "@/lib/mon-lit";
import { corrigerEtat, prixProduit, vueParRef } from "@/lib/serveur/produits";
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

// L'état du lit composé en mode projet, résumé pour Anne (elle répond aux questions sans le redemander).
function resumeProjet(etat: EtatMonLit) {
  const lignes = etat.lignes
    .filter((l) => l.choisi)
    .map((l) => `${l.nom}${l.dimension ? ` (${l.dimension})` : ""} : ${l.prixUnitaire === 0 ? "offert" : `${l.prixUnitaire * (l.quantite ?? 1)} €`}`);
  return lignes.length ? `Le client compose son lit en mode projet. Son lit pour l'instant : ${lignes.join(" ; ")}.` : "";
}

export const maxDuration = 60;

// Modèle principal + secours + alerte : lib/serveur/modele.ts (panne du 20/12/2026).

export async function POST(req: Request) {
  const corps: { messages: UIMessage[]; presentation?: string; projet?: unknown } = await req.json();
  const { presentation: demandee } = corps;
  // Conversation réparée avant de repartir chez le modèle (test d'Alex du 20/12/2026, 2 h 55) : une réponse coupée net
  // laissait un outil sans résultat dans l'historique, et TOUTES les saisies suivantes échouaient (« Anne n'a pas pu répondre »).
  // On retire les appels d'outil inachevés et les messages d'Anne restés vides.
  const messages = (corps.messages ?? [])
    .map((m) =>
      m.role !== "assistant"
        ? m
        : {
            ...m,
            parts: m.parts.filter((p) => {
              if (!p.type.startsWith("tool-") && p.type !== "dynamic-tool") return true;
              const st = (p as { state?: string }).state;
              return st === "output-available" || st === "output-error";
            }),
          }
    )
    .filter((m) => m.role !== "assistant" || m.parts.some((p) => (p.type === "text" && p.text.trim()) || p.type.startsWith("tool-")));
  const presentation: Presentation = demandee === "revelation" ? "revelation" : "deballe";
  const projet = etatAffiche.safeParse(corps.projet);
  // Le profil du client tel qu'Anne l'a noté (dernier « Mon lit »), pour choisir les voisins de l'éventail.
  const profilClient =
    messages
      .flatMap((m) => m.parts)
      .filter((p) => p.type === "tool-mettre_a_jour_mon_lit")
      .map((p) => (p as { input?: { profil?: Record<string, string> } }).input?.profil)
      .filter(Boolean)
      .at(-1) ?? {};
  // Lit encastrable : un matelas plus épais que le cadre est refusé, avec une consigne claire pour Anne (pas de tunnel).
  const maxEncastrable = epaisseurMaxEncastrable(profilClient);
  const neRentrePas = (ref: string) => {
    const p = produitParRef(ref);
    return maxEncastrable !== null && p?.epaisseurCm != null && p.epaisseurCm > maxEncastrable
      ? {
          ok: false as const,
          note: `Le ${p.nom} fait ${p.epaisseurCm} cm : il ne rentre pas dans le cadre de ${maxEncastrable} cm. Cherche avec rechercher_produits (epaisseurMaxCm ${maxEncastrable}) et recommande un matelas qui rentre, même s'il ne coche pas tout : l'épaisseur passe avant le reste. Ne repose pas la question de l'épaisseur.`,
        }
      : null;
  };

  // Ce que le client vient d'écrire : une question, ou un mot de santé (garde-fous A1 et A2 du 21/12/2026).
  const dernierClient = (messages.filter((m) => m.role === "user").at(-1)?.parts ?? [])
    .map((p) => (p.type === "text" ? p.text : ""))
    .join(" ");
  const sante = MOTS_SANTE.test(dernierClient);
  // 1.8 (21/12/2026) : au dernier mot, « accès difficile », « encastrable » ou « pas d'accord » déclenche d'abord la question de suite,
  // jamais le résumé directement : le premier pas est forcé sur poser_question.
  const suiteDernierMot = /^(L'accès est difficile|Mon lit est encastrable|On n'est pas d'accord sur le confort)/i.test(dernierClient.trim());
  const clientDemande = sante || /\?/.test(dernierClient) || /^(est-ce|combien|pourquoi|comment|quel|quelle|qui|où|quand|c'est quoi|dites|expliquez)/i.test(dernierClient.trim());
  let refusQuestion = 0;

  // Rien n'entre dans « Mon lit » sans un clic du client sur un bouton qui nomme la pièce (19/12/2026, 23 h 30).
  // Pièces autorisées : celles que le client a cliquées (métadonnée « ajouts » de ses messages), celles du mode projet,
  // et celles déjà validées par le site dans un « Mon lit » précédent.
  const autorisees = new Set<string>([
    ...messages.filter((m) => m.role === "user").flatMap((m) => (m.metadata as { ajouts?: string[] } | undefined)?.ajouts ?? []),
    ...(projet.success ? projet.data.lignes.map((l) => l.ref) : []),
    ...messages
      .flatMap((m) => m.parts)
      .filter((p) => p.type === "tool-mettre_a_jour_mon_lit")
      .flatMap((p) => (p as { output?: { etat?: EtatMonLit } }).output?.etat?.lignes.map((l) => l.ref) ?? []),
  ]);
  const filtrerLit = (etat: EtatMonLit) => filtrerMonLit(etat, autorisees);
  // B1 (21/12/2026) : un geste, une action. Le client vient de toucher « Ajouter… » : la pièce entre tout de suite
  // (premier pas forcé sur mettre_a_jour_mon_lit), sans second bouton ni doublon.
  const ajoutsDuTour = ((messages.at(-1)?.role === "user" && (messages.at(-1)?.metadata as { ajouts?: string[] } | undefined)?.ajouts) || []) as string[];
  const dernierLit = messages
    .flatMap((m) => m.parts)
    .filter((p) => p.type === "tool-mettre_a_jour_mon_lit")
    .map((p) => (p as { output?: { etat?: EtatMonLit } }).output?.etat)
    .filter(Boolean)
    .at(-1);
  const dejaDansLeLit = new Set<string>([...(dernierLit?.lignes.map((l) => l.ref) ?? []), ...(projet.success ? projet.data.lignes.map((l) => l.ref) : [])]);

  // Tenir sur la durée (test du 19/12/2026) : les règles « répondre d'abord » sont rappelées à la fin du contexte,
  // dans le dernier message du client, à chaque tour (et l'état du mode projet s'il est en cours).
  const modeles = await convertToModelMessages(messages, { ignoreIncompleteToolCalls: true });
  const dernier = modeles.findLastIndex((m) => m.role === "user");
  if (dernier >= 0) {
    const m = modeles[dernier];
    const rappel = [RAPPEL_REGLES, projet.success ? resumeProjet(projet.data) : ""].filter(Boolean).join(" ");
    const contenu = typeof m.content === "string" ? [{ type: "text" as const, text: m.content }] : m.content;
    modeles[dernier] = { ...m, content: [...contenu, { type: "text" as const, text: `<rappel_du_site>${rappel}</rappel_du_site>` }] } as typeof m;
  }

  const result = streamText({
    model: modeleAnne(),
    onFinish: () => void noterSucces(),
    instructions:
      ANNE_PROMPT + (INVITATION_CONJOINT ? CONSIGNES_INVITATION_CONJOINT : "") + consignesBudget() + CONSIGNE_PRESENTATION[presentation],
    messages: modeles,
    prepareStep: ({ stepNumber }) =>
      stepNumber === 0 && ajoutsDuTour.length
        ? { toolChoice: { type: "tool" as const, toolName: "mettre_a_jour_mon_lit" as const } }
        : stepNumber === 0 && suiteDernierMot
          ? { toolChoice: { type: "tool" as const, toolName: "poser_question" as const } }
          : undefined,
    // Anne s'arrête dès qu'elle a posé sa question : le client répond en cliquant.
    // Elle s'arrête aussi après une présentation : le client répond avec les boutons de la présentation.
    stopWhen: [
      isStepCount(8),
      // On ne s'arrête sur poser_question que si l'outil l'a accepté (garde-fou A1).
      ({ steps }) =>
        !!steps.at(-1)?.toolResults.some((t) => t.toolName === "poser_question" && (t.output as { ok?: boolean } | undefined)?.ok !== false), hasToolCall("choisir_confort"), hasToolCall("montrer_piece"), hasToolCall("resumer_profil"), hasToolCall("presenter_recommandation"), hasToolCall("presenter_deballe")],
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
          reponse: z
            .string()
            .optional()
            .describe(
              "OBLIGATOIRE si le client vient de poser une question ou de parler de santé : ta réponse, 1 à 3 phrases (50 mots ; 100 pour une question technique). Affichée avant la question. Ne l'écris pas aussi en texte avant l'outil. Jamais « Reprenons » à la place d'une réponse."
            ),
          reaction: z
            .string()
            .optional()
            .describe("Ta réaction courte (15 mots au plus) à la réponse précédente du client, avec ses mots : affichée dans la même bulle, au-dessus de la question"),
          rassurer: z
            .boolean()
            .optional()
            .describe("true UNE seule fois par conversation, juste après la première réponse du client sur son problème : le site affiche la réassurance sur le choix en ligne"),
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
        // Garde-fou du 21/12/2026 (A1, A2) : le modèle sautait une question sur deux (« Reprenons : … » sans réponse).
        // Si le client a posé une question ou parlé de santé, une réponse est obligatoire ; sinon l'outil refuse et le modèle
        // se relance. Deuxième échec : la phrase du conseiller. La santé reçoit toujours la phrase de référence.
        execute: async ({ reponse, reaction }) => {
          let r = (reponse ?? "").trim();
          if (sante && !/médecin|kiné/i.test(r)) r = `${PHRASE_SANTE}${r ? ` ${r}` : ""}`;
          const vide = !r || (/^reprenons\b/i.test(r) && r.length < 40);
          if (clientDemande && vide) {
            refusQuestion += 1;
            if (refusQuestion === 1)
              return {
                ok: false,
                erreur:
                  "Le client t'a posé une question : réponds-y d'abord dans le champ reponse (1 à 3 phrases), puis repose ta question. Jamais « Reprenons » seul.",
              };
            r = PHRASE_CONSEILLER;
          }
          if (/^reprenons\b/i.test((reaction ?? "").trim()) && !r) return { ok: true, reponse: null, reaction: null, note: "Question affichée." };
          return { ok: true, reponse: r || null, note: "Question affichée. Attends la réponse du client." };
        },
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
          const refus = neRentrePas(e.choix.ref);
          if (refus) return refus;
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
          // Les deux voisins de l'éventail (une marche en dessous, une marche au-dessus) sont choisis par le site,
          // d'après le catalogue et le profil du client : Anne ne les donne pas (19/12/2026, 2 h 10).
          resumeReponses: z.string().describe("3 à 4 mots-clés des réponses du client, ex. « chaleur, à deux, confort équilibré »"),
          label: z.object({ produit: z.string().optional(), montee: z.string().optional() }).describe("Label, ex. « Origine France Garantie », seulement s'il existe"),
          textes: z.object({
            analyse: z.string().describe("M1 : ce que le client a dit → ce qu'il lui faut, avec SES mots. Finir par « Voici ce que je vous conseille. » (jamais « J'ai votre lit »)"),
            marque: z.string().optional().describe("M2 : seulement si la marque n'est pas Epeda (pour Epeda, le site a son texte)"),
            pedagogie: z.string().describe("M3 : les zones de confort, zone bassin renforcée"),
            teasing: z
              .string()
              .describe("Le teasing, 50 mots max : tu décris le matelas SANS le montrer, sans son nom, sans prix ; chaque caractéristique reprend le problème du client (ex. « Celui que j'ai choisi pour vous garde votre dos droit, avec une zone bassin renforcée. Ses ressorts laissent circuler l'air : vous qui avez chaud, vous le sentirez. »). Capitonnage seulement si le modèle est capitonné."),
            pourquoi: z
              .array(z.object({ vousAvezDit: z.string().describe("Les mots du client, ex. « J'ai trop chaud la nuit »"), benefice: z.string().describe("Ce que le matelas lui apporte, une phrase") }))
              .min(1)
              .max(3)
              .describe("« Pourquoi lui, pour vous » sur la fiche révélée : trois lignes, chacune partant d'une VRAIE réponse du client"),

          }),
        }),
        execute: async (e): Promise<Deballe | { ok: false; note: string }> => {
          const refus = neRentrePas(e.produitRef);
          if (refus) return refus;
          const produit = vueParRef(e.produitRef, e.dimension);
          if (!produit) return { ok: false, note: "Produit introuvable." };
          const voisins3 = voisinsEventail(e.produitRef, e.dimension, profilClient);
          const vue = (p?: { ref: string }) => (p ? (vueParRef(p.ref, e.dimension) ?? undefined) : undefined);
          const montee = vue(voisins3.montee);
          const moinsCher = vue(voisins3.moinsCher);
          const monteeAutre = vue(voisins3.monteeAutre);
          const choixP = produitParRef(e.produitRef)!;
          const t = e.textes;
          const epeda = produit.marque.toLowerCase() === "epeda";
          // Le capitonnage vient du catalogue, pas du modèle (règle du 18/12/2026).
          const capitonneMain = { produit: produit.capitonne, montee: montee?.capitonne };
          // Après la révélation (19/12/2026, 1 h 25) : ni phrase sur le prix (elle vient juste avant le paiement),
          // ni 100 nuits (le bloc de réassurance vient juste avant le paiement). La fiche, puis l'éventail.
          const voisins = !!(montee || moinsCher);
          const messages = [
            { n: 1, titre: "L'analyse", texte: t.analyse, visuel: "aucun" as const },
            ...(epeda
              ? [{ n: 2, titre: "La marque", texte: "Je vous emmène chez Epeda. C'est la literie de nombreux grands hôtels : vous dormirez chez vous sur le lit d'un bel hôtel.", visuel: "hotels" as const, pause: "voir" as const }]
              : t.marque
                ? [{ n: 2, titre: "La marque", texte: t.marque, visuel: "aucun" as const, pause: "voir" as const }]
                : []),
            // Après les zones, Anne attend le client (« Continuer ») ; la coupe quitte la déballe pour la fiche (19/12/2026, 18 h).
            { n: 3, titre: "La pédagogie", texte: t.pedagogie, visuel: "zones" as const, pause: "continuer" as const },
            {
              n: 41,
              titre: "Le teasing",
              texte: `${t.teasing.trim().replace(/\s*Touchez ci-dessous pour le découvrir\.?$/i, "")} Touchez ci-dessous pour le découvrir.`,
              visuel: "aucun" as const,
              pause: "decouvrir" as const,
            },
            { n: 42, titre: "La révélation", texte: "Le voici.", visuel: "revelation" as const },
            {
              n: 44,
              titre: "Le choix",
              texte: voisins
                ? `Le ${produit.nom} reste mon conseil. Si vous voulez comparer, je vous montre ses deux voisins.`
                : `Le ${produit.nom} reste mon conseil.`,
              visuel: "eventail" as const,
            },
          ];
          return {
            ok: true,
            dimension: e.dimension,
            produit,
            montee,
            moinsCher,
            monteeAutre,
            pourquoi: t.pourquoi,
            zones: {
              produit: zonesDe(choixP),
              montee: voisins3.montee && zonesDe(voisins3.montee),
              moinsCher: voisins3.moinsCher && zonesDe(voisins3.moinsCher),
              monteeAutre: voisins3.monteeAutre && zonesDe(voisins3.monteeAutre),
            },
            capitonneMain: { produit: capitonneMain.produit, montee: capitonneMain.montee },
            label: e.label,
            differences: voisins3.montee && differences(choixP, voisins3.montee),
            differencesMoinsCher: voisins3.moinsCher && differences(choixP, voisins3.moinsCher),
            differencesAutre: voisins3.monteeAutre && differences(choixP, voisins3.monteeAutre),
            resumeReponses: e.resumeReponses,
            messages,
          };
        },
      }),
      choisir_confort: tool({
        description:
          "Le client ne sait pas quel confort il aime : après l'avoir aidé avec ses repères, propose 3 sensations de l'échelle des conforts et ta proposition. Le site affiche le sélecteur des conforts ; le client valide (« C'est ça ») ou fait glisser. Appeler en dernier.",
        inputSchema: z.object({
          proposition: z.number().int().min(1).max(7).describe("La position que tu proposes sur l'échelle de 1 (très ferme) à 7 (ultra-moelleux)"),
          sensations: z.array(z.number().int().min(1).max(7)).min(2).max(3).describe("Les 2 ou 3 positions que tu as décrites au client"),
        }),
        execute: async () => ({ ok: true, note: "Sélecteur affiché. Attends le choix du client." }),
      }),
      resumer_profil: tool({
        description:
          "Le dernier mot du client avant la recommandation : le site affiche « Voici ce que je retiens. », la carte écrite à partir du profil de « Mon lit », puis « y a-t-il autre chose d'important pour vous ? » avec ses boutons. À appeler juste après la réponse au budget (profil à jour), et après chaque correction ou précision du client, sans texte avant (sauf ta phrase de confirmation d'une correction).",
        inputSchema: z.object({
          corrige: z
            .enum(["probleme", "dormeurs", "confort", "dimension", "budget"])
            .optional()
            .describe("La ligne que le client vient de corriger, s'il y en a une"),
        }),
        execute: async () => ({ ok: true, note: "Carte affichée. Attends la réponse du client." }),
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
      verifier_alignement: tool({
        description:
          "Le client a vu le même produit moins cher ailleurs : vérifie si tu peux t'aligner toi-même. Donner la référence, la dimension et le prix TTC vu (livraison comprise s'il l'a donné).",
        inputSchema: z.object({ ref: z.string(), dimension: z.string(), prixVu: z.number() }),
        execute: async ({ ref, dimension, prixVu }) => alignement(ref, dimension, prixVu),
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
      demander_rappel: tool({
        description:
          "Le client veut parler à un conseiller : transmet sa demande à l'équipe, qui le rappelle (jamais de visio). Avec son prénom et son numéro de portable, donnés par lui dans la conversation.",
        inputSchema: z.object({
          prenom: z.string().min(1).max(60),
          telephone: z.string().min(6).max(20),
          motif: z.string().max(300).optional().describe("En quelques mots, ce dont il veut parler"),
        }),
        execute: async ({ prenom, telephone, motif }) => {
          if (!telMobile(telephone)) return { ok: false, note: "Numéro de portable invalide : redemande-le (06 ou 07)." };
          try {
            const id = crypto.randomUUID();
            await redis().set(
              `adl:rappel:${id}`,
              JSON.stringify({ id, prenom, telephone: normaliserTel(telephone), motif: motif ?? "", profil: profilClient, le: new Date().toISOString() }),
              { ex: 30 * 24 * 3600 }
            );
            await redis().sadd("adl:rappels-a-faire", id);
            return { ok: true, note: "Demande transmise. Dis au client qu'un conseiller le rappelle, sans promettre d'heure." };
          } catch (e) {
            console.error("[rappel]", e);
            return { ok: false, note: "La demande n'a pas pu être transmise : dis-le simplement et propose de réessayer." };
          }
        },
      }),
      montrer_piece: tool({
        description:
          "Montre au client UNE pièce du catalogue (photo, nom, prix) avec le bouton « Ajouter la tête de lit Prestige » (un seul toucher l'ajoute). Ne la montre pas si elle est déjà dans « Mon lit ». C'est la seule façon de faire entrer une pièce dans « Mon lit » : rien n'y entre sans ce clic. À utiliser quand le client demande d'ajouter une pièce (« ajoute la Prestige ») ou quand tu lui proposes une pièce.",
        inputSchema: z.object({
          ref: z.string().describe("Référence du produit dans le catalogue (rechercher_produits)"),
          dimension: z.string().optional().describe("Dimension du lit, ex. 160x200"),
          phrase: z.string().optional().describe("Une phrase courte qui nomme la pièce, catégorie avant le nom"),
        }),
        execute: async ({ ref, dimension, phrase }) => {
          const p = produitParRef(ref);
          if (!p) return { erreur: "Référence inconnue : refais rechercher_produits." };
          if (dejaDansLeLit.has(ref)) return { erreur: "Cette pièce est déjà dans « Mon lit » : ne la remontre pas, passe à la suite." };
          const vue = vueParRef(ref, dimension ? normaliserDimension(dimension) : undefined);
          if (!vue) return { erreur: "Référence inconnue : refais rechercher_produits." };
          return { produit: vue, bouton: libelleAjout(p.categorie, p.nom), phrase: phrase ?? null };
        },
      }),
      mettre_a_jour_mon_lit: tool({
        description:
          "Met à jour le panneau « Mon lit » affiché au client. Envoyer l'état COMPLET du projet à chaque appel.",
        inputSchema: etatMonLit,
        // Les prix affichés viennent du catalogue (prix d'Anne et prix conseillé), pas du texte d'Anne.
        execute: async (etat) => {
          const filtre = filtrerLit(corrigerEtat(etat));
          const refusees = etat.lignes.filter((l) => !filtre.lignes.some((f) => f.ref === l.ref)).map((l) => l.nom);
          return {
            ok: true,
            etat: filtre,
            ...(refusees.length
              ? { note: `Non ajouté (le client ne l'a pas encore choisi par un clic) : ${refusees.join(", ")}. Montre la pièce avec montrer_piece.` }
              : {}),
          };
        },
      }),
    },
  });

  return createUIMessageStreamResponse({
    stream: toUIMessageStream({
      stream: result.stream,
      onError: (e) => {
        console.error("[anne] erreur", cause(e));
        void noterErreur(cause(e));
        // En préprod seulement, la cause renvoyée par le fournisseur s'affiche, pour diagnostiquer une panne.
        return process.env.VERCEL_ENV === "production" ? "Anne est momentanément indisponible." : `Anne est momentanément indisponible. Cause : ${cause(e)}`;
      },
    }),
  });
}
