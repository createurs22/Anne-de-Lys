import { QUESTIONS_CONJOINT, type ReponsesConjoint } from "@/lib/conjoint";
import {
  creerInvitation,
  enregistrerReponses,
  invitationDuProjet,
  lireInvitation,
  marquerEnvoyee,
  vueClient,
} from "@/lib/serveur/conjoint";
import { envoyerReponseConjoint } from "@/lib/serveur/email";
import { emailConnecte } from "@/lib/serveur/session";
import { INVITATION_CONJOINT } from "@/lib/fonctionnalites";

// Invitation retirée du MVP (interrupteur éteint) : l'API ne répond plus.
const fermee = () => Response.json({ erreur: "Fonction indisponible." }, { status: 404 });

const court = (v: unknown, max = 40) => String(v ?? "").trim().slice(0, max);

// Créer une invitation (côté client qui invite).
export async function POST(req: Request) {
  if (!INVITATION_CONJOINT) return fermee();
  const corps = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const projetId = court(corps.projetId, 80);
  const prenomConjoint = court(corps.prenomConjoint);
  if (!/^p-[a-z0-9-]+$/.test(projetId)) return Response.json({ erreur: "Projet invalide." }, { status: 400 });
  // Plus de champ e-mail à l'invitation (test du 18/12) : on ne prévient par e-mail que le client déjà connecté.
  const emailClient = (await emailConnecte().catch(() => null)) ?? undefined;
  try {
    // Une seule invitation par projet : si elle existe déjà, on la renvoie.
    const deja = await invitationDuProjet(projetId);
    if (deja) return Response.json({ ...vueClient(deja), lien: `${new URL(req.url).origin}/conjoint/${deja.jeton}` });
    const inv = await creerInvitation({ projetId, prenomConjoint, prenomClient: court(corps.prenomClient) || undefined, emailClient });
    return Response.json({ ...vueClient(inv), lien: `${new URL(req.url).origin}/conjoint/${inv.jeton}`, prevenu: !!emailClient });
  } catch (e) {
    console.error("[conjoint] création", e);
    return Response.json({ erreur: "L'invitation n'a pas pu être créée." }, { status: 500 });
  }
}

// ?projet=… : état de l'invitation pour le client qui a invité (profil seulement).
// ?jeton=… : ce que voit le conjoint (prénoms, déjà répondu ou non).
export async function GET(req: Request) {
  if (!INVITATION_CONJOINT) return fermee();
  const u = new URL(req.url);
  const projet = u.searchParams.get("projet");
  const jeton = u.searchParams.get("jeton");
  try {
    if (projet) {
      const inv = await invitationDuProjet(projet);
      return Response.json(inv ? vueClient(inv) : null);
    }
    const inv = jeton ? await lireInvitation(jeton) : null;
    if (!inv) return Response.json({ erreur: "Invitation expirée ou introuvable." }, { status: 404 });
    return Response.json({ prenomConjoint: inv.prenomConjoint, prenomClient: inv.prenomClient, repondu: !!inv.reponses });
  } catch (e) {
    console.error("[conjoint] lecture", e);
    return Response.json({ erreur: "Lecture impossible." }, { status: 500 });
  }
}

// Le client a partagé (ou renvoyé) le lien : prénom et heure d'envoi gardés avec le projet.
export async function PATCH(req: Request) {
  if (!INVITATION_CONJOINT) return fermee();
  const corps = (await req.json().catch(() => ({}))) as { jeton?: string; prenomConjoint?: string };
  if (!corps.jeton) return Response.json({ erreur: "Invitation manquante." }, { status: 400 });
  try {
    const inv = await marquerEnvoyee(corps.jeton, corps.prenomConjoint === undefined ? undefined : court(corps.prenomConjoint));
    if (!inv) return Response.json({ erreur: "Invitation expirée ou introuvable." }, { status: 404 });
    return Response.json(vueClient(inv));
  } catch (e) {
    console.error("[conjoint] envoi", e);
    return Response.json({ erreur: "Enregistrement impossible." }, { status: 500 });
  }
}

// Le conjoint envoie ses trois réponses.
export async function PUT(req: Request) {
  if (!INVITATION_CONJOINT) return fermee();
  const corps = (await req.json().catch(() => ({}))) as { jeton?: string; reponses?: Record<string, unknown> };
  const reponses: ReponsesConjoint = {};
  for (const q of QUESTIONS_CONJOINT) {
    const v = court(corps.reponses?.[q.cle], 160);
    if (v) reponses[q.cle] = v;
  }
  if (!corps.jeton || !Object.keys(reponses).length) return Response.json({ erreur: "Réponses manquantes." }, { status: 400 });
  try {
    const inv = await enregistrerReponses(corps.jeton, reponses);
    if (!inv) return Response.json({ erreur: "Invitation expirée ou introuvable." }, { status: 404 });
    if (inv.emailClient) {
      const lien = `${new URL(req.url).origin}/chat?projet=${encodeURIComponent(inv.projetId)}`;
      await envoyerReponseConjoint(inv.emailClient, inv.prenomConjoint, lien).catch((e) => console.error("[conjoint] e-mail", e));
    }
    return Response.json({ ok: true });
  } catch (e) {
    console.error("[conjoint] réponses", e);
    return Response.json({ erreur: "Enregistrement impossible." }, { status: 500 });
  }
}
