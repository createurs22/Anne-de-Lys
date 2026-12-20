// Le modèle d'Anne, avec un modèle de secours et une alerte (panne du 20/12/2026, 3 h : 100 % des appels en erreur).
// - Si le modèle principal refuse la requête (panne, quota, modèle retiré…), la MÊME requête repart sur le modèle de secours.
// - Dès 3 erreurs d'affilée, un e-mail part à Alex avec la cause renvoyée par le fournisseur (au plus un par heure).
import { gateway, wrapLanguageModel } from "ai";
import { redis } from "@/lib/serveur/redis";

const PRINCIPAL = process.env.ANNE_MODEL ?? "anthropic/claude-sonnet-5.5";
const SECOURS = process.env.ANNE_MODEL_SECOURS ?? "anthropic/claude-sonnet-5";
const ALERTE_A = process.env.ANNE_ALERTE_EMAIL ?? "alexandre@epeda-boutique.fr";

export const cause = (e: unknown) => {
  const x = e as { message?: string; statusCode?: number; responseBody?: string; cause?: unknown };
  return [x?.statusCode && `HTTP ${x.statusCode}`, x?.message, x?.responseBody?.slice(0, 500)].filter(Boolean).join(" · ") || String(e);
};

export function modeleAnne() {
  const secours = gateway(SECOURS);
  return wrapLanguageModel({
    model: gateway(PRINCIPAL),
    middleware: {
      wrapStream: async ({ doStream, params }) => {
        try {
          return await doStream();
        } catch (e) {
          console.error(`[anne] modèle principal (${PRINCIPAL}) en erreur, bascule sur ${SECOURS} :`, cause(e));
          await noterErreur(`Modèle principal ${PRINCIPAL} : ${cause(e)}`);
          return await secours.doStream(params as Parameters<typeof secours.doStream>[0]);
        }
      },
    },
  });
}

export async function noterErreur(raison: string) {
  try {
    const r = redis();
    const n = await r.incr("adl:chat:erreurs-de-suite");
    await r.expire("adl:chat:erreurs-de-suite", 6 * 3600);
    if (n >= 3 && (await r.set("adl:chat:alerte-envoyee", "1", { nx: true, ex: 3600 }))) await envoyerAlerte(n, raison);
  } catch (e) {
    console.error("[anne] alerte impossible :", cause(e));
  }
}

export async function noterSucces() {
  try {
    await redis().del("adl:chat:erreurs-de-suite");
  } catch {}
}

async function envoyerAlerte(n: number, raison: string) {
  const cle = process.env.RESEND_API_KEY;
  if (!cle) return console.error("[anne] alerte non envoyée : RESEND_API_KEY manquante");
  const echap = (s: string) => s.replace(/[<>&]/g, "");
  await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${cle}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: process.env.EMAIL_EXPEDITEUR ?? "Anne de Lys <anne@annedelys.fr>",
      to: [ALERTE_A],
      subject: `Alerte Anne de Lys : ${n} erreurs d'affilée sur le chat`,
      text: `Anne n'a pas pu répondre ${n} fois d'affilée.\n\nDernière cause renvoyée :\n${raison}\n\nVérifier dans Vercel : solde et clé de l'AI Gateway, nom du modèle (ANNE_MODEL = ${PRINCIPAL}, secours ${SECOURS}), logs de /api/chat.\nProchaine alerte au plus tôt dans une heure.`,
      html: `<p>Anne n'a pas pu répondre <b>${n} fois d'affilée</b>.</p><p>Dernière cause renvoyée :<br/><code>${echap(raison)}</code></p><p>Vérifier dans Vercel : solde et clé de l'AI Gateway, nom du modèle (ANNE_MODEL = ${PRINCIPAL}, secours ${SECOURS}), logs de /api/chat.</p>`,
    }),
  }).catch((e) => console.error("[anne] alerte non envoyée :", cause(e)));
}
