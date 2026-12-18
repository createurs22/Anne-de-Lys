// Invitations du conjoint, stockées dans Redis avec le projet. Le jeton expire après 30 jours.
import { profilDepuisReponses, type ReponsesConjoint } from "@/lib/conjoint";
import { redis } from "@/lib/serveur/redis";

export const DUREE_INVITATION_S = 60 * 60 * 24 * 30;
const cle = (jeton: string) => `adl:conjoint:${jeton}`;
const cleProjet = (projetId: string) => `adl:conjoint-projet:${projetId}`;

export type Invitation = {
  jeton: string;
  projetId: string;
  prenomConjoint: string;
  prenomClient?: string;
  emailClient?: string; // pour prévenir le client quand le conjoint a répondu (jamais montré au conjoint)
  creeLe: string;
  envoyeeLe?: string;
  reponses?: ReponsesConjoint;
  reponduLe?: string;
};

const lire = (v: unknown) => (typeof v === "string" ? JSON.parse(v) : v) as Invitation | null;

export async function creerInvitation(i: Omit<Invitation, "jeton" | "creeLe">) {
  const jeton = Buffer.from(crypto.getRandomValues(new Uint8Array(18))).toString("base64url");
  const inv: Invitation = { ...i, jeton, creeLe: new Date().toISOString() };
  const r = redis();
  await r.set(cle(jeton), JSON.stringify(inv), { ex: DUREE_INVITATION_S });
  await r.set(cleProjet(i.projetId), jeton, { ex: DUREE_INVITATION_S });
  return inv;
}

export async function lireInvitation(jeton: string) {
  if (!/^[A-Za-z0-9_-]{10,64}$/.test(jeton)) return null;
  return lire(await redis().get(cle(jeton)));
}

export async function invitationDuProjet(projetId: string) {
  const jeton = await redis().get<string>(cleProjet(projetId));
  return jeton ? lireInvitation(String(jeton)) : null;
}

// Le client a partagé le lien (ou l'a renvoyé) : on garde le prénom et l'heure avec le projet.
export async function marquerEnvoyee(jeton: string, prenomConjoint?: string) {
  const inv = await lireInvitation(jeton);
  if (!inv) return null;
  const maj: Invitation = {
    ...inv,
    prenomConjoint: prenomConjoint ?? inv.prenomConjoint,
    envoyeeLe: new Date().toISOString(),
  };
  const r = redis();
  const ttl = await r.ttl(cle(jeton));
  await r.set(cle(jeton), JSON.stringify(maj), { ex: ttl > 0 ? ttl : DUREE_INVITATION_S });
  return maj;
}

export async function enregistrerReponses(jeton: string, reponses: ReponsesConjoint) {
  const inv = await lireInvitation(jeton);
  if (!inv) return null;
  const maj: Invitation = { ...inv, reponses, reponduLe: new Date().toISOString() };
  const r = redis();
  const ttl = await r.ttl(cle(jeton));
  await r.set(cle(jeton), JSON.stringify(maj), { ex: ttl > 0 ? ttl : DUREE_INVITATION_S });
  return maj;
}

// Ce que voit le client qui a invité : le profil, pas le détail des réponses (règle de confidentialité de la maquette).
export function vueClient(inv: Invitation) {
  return {
    jeton: inv.jeton,
    prenomConjoint: inv.prenomConjoint,
    prenomClient: inv.prenomClient,
    repondu: !!inv.reponses,
    envoyeeLe: inv.envoyeeLe,
    profil: inv.reponses ? profilDepuisReponses(inv.reponses) : undefined,
  };
}
