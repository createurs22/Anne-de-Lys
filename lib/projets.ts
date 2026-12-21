"use client";

// Projets « Mon lit » : enregistrés en ligne quand le client est connecté (Login par lien e-mail),
// et toujours aussi sur l'appareil, pour ne rien perdre avant la connexion.
import type { UIMessage } from "ai";
import type { EtatMonLit } from "@/lib/mon-lit";

export type ProjetEnregistre = {
  id: string;
  titre: string;
  nom?: string; // nom donné au lit par le client (« Le lit de Claire et Julien »)
  enregistreLe: string; // ISO
  total: number;
  etat: EtatMonLit;
  messages: UIMessage[];
  compo?: unknown; // le lit en cours de composition (mode projet), pour le retrouver sur un autre appareil
};

const CLE = "anne-de-lys:projets";

// ——— Session ———
let emailCache: Promise<string | null> | null = null;
export function emailClient(forcer = false): Promise<string | null> {
  if (!emailCache || forcer)
    emailCache = fetch("/api/moi", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => (d.email as string | null) ?? null)
      .catch(() => null);
  return emailCache;
}

export async function seDeconnecter() {
  await fetch("/api/auth/deconnexion", { method: "POST" });
  emailCache = Promise.resolve(null);
}

// ——— Appareil ———
function lireLocal(): ProjetEnregistre[] {
  try {
    const brut = window.localStorage.getItem(CLE);
    return brut ? (JSON.parse(brut) as ProjetEnregistre[]) : [];
  } catch {
    return [];
  }
}
function ecrireLocal(projets: ProjetEnregistre[]) {
  try {
    window.localStorage.setItem(CLE, JSON.stringify(projets));
    return true;
  } catch {
    return false;
  }
}

// ——— API publique ———
export function titreProjet(etat: EtatMonLit) {
  const principaux = etat.lignes
    .filter((l) => ["matelas", "sommier", "pack"].includes(l.categorie))
    .map((l) => l.nom.replace(/\s*\(.*\)$/, ""));
  const dim = etat.profil?.dimension ? ` · ${etat.profil.dimension.replace(/x/g, " × ")}` : "";
  return (principaux.length ? principaux.join(" + ") : "Mon lit") + dim;
}

export async function lireProjets(): Promise<ProjetEnregistre[]> {
  if (await emailClient()) {
    const r = await fetch("/api/projets", { cache: "no-store" });
    if (r.ok) return ((await r.json()).projets as ProjetEnregistre[]) ?? [];
  }
  return lireLocal();
}

export async function lireProjet(id: string) {
  return (await lireProjets()).find((p) => p.id === id) ?? lireLocal().find((p) => p.id === id);
}

export async function enregistrerProjet(p: Omit<ProjetEnregistre, "enregistreLe" | "titre">) {
  const complet: ProjetEnregistre = { ...p, titre: p.nom || titreProjet(p.etat), enregistreLe: new Date().toISOString() };
  const localOk = ecrireLocal([complet, ...lireLocal().filter((x) => x.id !== p.id)]);
  let enLigne = false;
  if (await emailClient()) {
    const r = await fetch("/api/projets", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(complet),
    }).catch(() => null);
    enLigne = !!r?.ok;
  }
  return localOk || enLigne ? { projet: complet, enLigne } : null;
}

export async function supprimerProjet(id: string) {
  ecrireLocal(lireLocal().filter((p) => p.id !== id));
  if (await emailClient()) await fetch(`/api/projets?id=${encodeURIComponent(id)}`, { method: "DELETE" });
}

// À la connexion : les projets enregistrés sur l'appareil rejoignent le compte.
export async function synchroniserAppareil() {
  const locaux = lireLocal();
  if (!locaux.length || !(await emailClient(true))) return;
  await fetch("/api/projets", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(locaux),
  }).catch(() => null);
}

export function nouvelId() {
  return `p-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

// ——— La conversation en cours (19/12/2026) ———
// Gardée sur l'appareil à chaque message, pour qu'un rechargement de la page ne fasse jamais repartir de zéro.
// L'identifiant est aussi mis dans l'adresse (/chat?c=…) : recharger reprend la même conversation.
// Une conversation par identifiant (prompt CTO du 21/12/2026, A3) : /chat?c=[id] recharge toujours celle-là,
// et deux onglets ne s'écrasent plus. Un pointeur garde la dernière conversation, pour « Parler à Anne ».
const CLE_CONVERSATION = (id: string) => `anne-de-lys:conversation:${id}`;
const CLE_DERNIERE = "anne-de-lys:derniere-conversation";
const CLE_ANCIENNE = "anne-de-lys:conversation-en-cours"; // format d'avant le 21/12/2026
export type ConversationEnCours = { id: string; messages: UIMessage[]; nom?: string; majLe: string };

function lire(cle: string): ConversationEnCours | null {
  try {
    const v = localStorage.getItem(cle);
    return v ? (JSON.parse(v) as ConversationEnCours) : null;
  } catch {
    return null;
  }
}

export function lireEnCours(id?: string): ConversationEnCours | null {
  const ancienne = lire(CLE_ANCIENNE);
  if (id) return lire(CLE_CONVERSATION(id)) ?? (ancienne?.id === id ? ancienne : null);
  let derniere: string | null = null;
  try {
    derniere = localStorage.getItem(CLE_DERNIERE);
  } catch {}
  return (derniere && lire(CLE_CONVERSATION(derniere))) || ancienne;
}

export function ecrireEnCours(c: Omit<ConversationEnCours, "majLe">) {
  try {
    localStorage.setItem(CLE_CONVERSATION(c.id), JSON.stringify({ ...c, majLe: new Date().toISOString() }));
    localStorage.setItem(CLE_DERNIERE, c.id);
    if (lire(CLE_ANCIENNE)?.id === c.id) localStorage.removeItem(CLE_ANCIENNE);
  } catch {
    /* stockage plein ou indisponible : on ne bloque pas la conversation */
  }
}

export function oublierEnCours(id?: string) {
  try {
    const c = id ? { id } : lireEnCours();
    if (!c) return;
    localStorage.removeItem(CLE_CONVERSATION(c.id));
    localStorage.removeItem(`adl:compo:${c.id}`);
    localStorage.removeItem(`adl:coord:${c.id}`);
    if (localStorage.getItem(CLE_DERNIERE) === c.id) localStorage.removeItem(CLE_DERNIERE);
    if (lire(CLE_ANCIENNE)?.id === c.id) localStorage.removeItem(CLE_ANCIENNE);
  } catch {
    /* rien à faire */
  }
}
