// Les coordonnées de livraison (section 7.2 du prompt complet de la DA, 19/12/2026, 18 h).
// Téléphone obligatoire (rendez-vous de livraison, décision d'Alex, 18 h 36). Erreurs dites en quittant le champ.
import { z } from "zod";

export const coordonnees = z.object({
  prenom: z.string().trim().min(1).max(60),
  nom: z.string().trim().min(1).max(60),
  email: z.string().trim().email().max(120),
  telephone: z.string().trim().max(20).refine((t) => telMobile(t), "Téléphone mobile invalide"),
  adresse: z.string().trim().min(3).max(160),
  complement: z.string().trim().max(120).optional().default(""),
  codePostal: z.string().regex(/^\d{5}$/),
  ville: z.string().trim().min(1).max(80),
  // Aucune commande sans coordonnées complètes et relues (19/12/2026, 23 h 30) : étage et ascenseur obligatoires.
  etage: z.string().trim().min(1).max(3),
  ascenseur: z.enum(["oui", "non"]),
  codeAcces: z.string().trim().max(60).optional().default(""),
  motLivreurs: z.string().trim().max(500).optional().default(""),
  facturationIdentique: z.boolean().default(true),
  facturation: z
    .object({ nom: z.string().max(120), adresse: z.string().max(160), codePostal: z.string().max(5), ville: z.string().max(80) })
    .optional(),
  nouvelles: z.boolean().default(false), // jamais lié à la commande
  nouvellesLe: z.string().optional(), // date du consentement
  relu: z.literal(true), // le client a répondu « Oui, c'est juste » à la relecture
});
export type Coordonnees = z.infer<typeof coordonnees>;

// « 06 12 34 56 78 », « 0612345678 », « +33 6 12 34 56 78 » → « 0612345678 ».
export function normaliserTel(t: string) {
  const s = t.replace(/[\s.\-()]/g, "");
  if (/^\+33\d{9}$/.test(s)) return `0${s.slice(3)}`;
  if (/^0033\d{9}$/.test(s)) return `0${s.slice(4)}`;
  return s;
}
export const telValide = (t: string) => /^0[1-9]\d{8}$/.test(normaliserTel(t));
export function telMobile(t: string) {
  return /^0[67]\d{8}$/.test(normaliserTel(t));
}

export type Champ = "prenom" | "nom" | "email" | "telephone" | "adresse" | "codePostal" | "ville" | "etage";
export function erreurChamp(champ: Champ, v: string): string | null {
  const s = v.trim();
  switch (champ) {
    case "prenom":
      return s ? null : "Il manque votre prénom.";
    case "nom":
      return s ? null : "Il manque votre nom.";
    case "email":
      if (!s) return "Il manque votre e-mail.";
      return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s) ? null : "Cet e-mail semble incomplet.";
    case "telephone": {
      const n = normaliserTel(s);
      if (/^0\d{8}$/.test(n)) return "Il manque un chiffre à votre numéro.";
      return telMobile(n) ? null : "Un numéro de portable, s'il vous plaît : le livreur vous appellera.";
    }
    case "adresse":
      if (!s) return "Il manque votre adresse.";
      return /^\d/.test(s) ? null : "Il manque le numéro de rue.";
    case "codePostal":
      return /^\d{5}$/.test(s) ? null : "Le code postal a 5 chiffres.";
    case "ville":
      return s ? null : "Il manque la ville.";
    case "etage":
      return /^\d{1,2}$/.test(s) || /^rdc$/i.test(s) ? null : "Indiquez l'étage en chiffres (0 pour le rez-de-chaussée).";
  }
}

// « Je livre donc Claire Martin, 12 rue de la Paix, 3e étage avec ascenseur. Tout est juste ? »
export function phraseRelecture(c: Pick<Coordonnees, "prenom" | "nom" | "adresse" | "etage" | "ascenseur">) {
  const e = c.etage?.trim();
  const n = e ? Number(e) : NaN;
  const etage = !e ? "" : n === 0 || /^rdc$/i.test(e) ? ", au rez-de-chaussée" : `, ${n}${n === 1 ? "er" : "e"} étage`;
  const asc = e && n !== 0 && c.ascenseur ? (c.ascenseur === "oui" ? " avec ascenseur" : " sans ascenseur") : "";
  return `Je livre donc ${c.prenom.trim()} ${c.nom.trim()}, ${c.adresse.trim()}${etage}${asc}. Tout est juste ?`;
}
