// Récapitulatif de « Mon lit » en lecture seule, à transmettre par le client (remplace l'invitation du conjoint
// dans le MVP, décision du 18/12/2026). Une copie figée du lit, gardée 30 jours dans Redis.
import type { EtatMonLit } from "@/lib/mon-lit";
import { redis } from "@/lib/serveur/redis";

export const DUREE_RECAP_S = 60 * 60 * 24 * 30;
const cle = (jeton: string) => `adl:recap:${jeton}`;

export type Recapitulatif = { jeton: string; nom?: string; etat: EtatMonLit; creeLe: string };

export async function creerRecap(etat: EtatMonLit, nom?: string) {
  const jeton = Buffer.from(crypto.getRandomValues(new Uint8Array(18))).toString("base64url");
  const recap: Recapitulatif = { jeton, nom, etat, creeLe: new Date().toISOString() };
  await redis().set(cle(jeton), JSON.stringify(recap), { ex: DUREE_RECAP_S });
  return recap;
}

export async function lireRecap(jeton: string) {
  if (!/^[A-Za-z0-9_-]{10,64}$/.test(jeton)) return null;
  const v = await redis().get(cle(jeton));
  return (typeof v === "string" ? JSON.parse(v) : v) as Recapitulatif | null;
}
