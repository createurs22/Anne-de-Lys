"use client";

// Projets enregistrés dans le navigateur du client (en attendant les comptes clients).
import type { UIMessage } from "ai";
import type { EtatMonLit } from "@/lib/mon-lit";

export type ProjetEnregistre = {
  id: string;
  titre: string;
  enregistreLe: string; // ISO
  total: number;
  etat: EtatMonLit;
  messages: UIMessage[];
};

const CLE = "anne-de-lys:projets";

export function lireProjets(): ProjetEnregistre[] {
  try {
    const brut = window.localStorage.getItem(CLE);
    return brut ? (JSON.parse(brut) as ProjetEnregistre[]) : [];
  } catch {
    return [];
  }
}

function ecrire(projets: ProjetEnregistre[]) {
  try {
    window.localStorage.setItem(CLE, JSON.stringify(projets));
    return true;
  } catch {
    return false;
  }
}

export function titreProjet(etat: EtatMonLit) {
  const principaux = etat.lignes
    .filter((l) => ["matelas", "sommier", "pack"].includes(l.categorie))
    .map((l) => l.nom.replace(/\s*\(.*\)$/, ""));
  const dim = etat.profil?.dimension ? ` · ${etat.profil.dimension.replace(/x/g, " × ")}` : "";
  return (principaux.length ? principaux.join(" + ") : "Mon lit") + dim;
}

export function enregistrerProjet(p: Omit<ProjetEnregistre, "enregistreLe" | "titre">) {
  const projets = lireProjets().filter((x) => x.id !== p.id);
  const complet: ProjetEnregistre = { ...p, titre: titreProjet(p.etat), enregistreLe: new Date().toISOString() };
  return ecrire([complet, ...projets]) ? complet : null;
}

export function lireProjet(id: string) {
  return lireProjets().find((p) => p.id === id);
}

export function supprimerProjet(id: string) {
  ecrire(lireProjets().filter((p) => p.id !== id));
}

export function nouvelId() {
  return `p-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}
