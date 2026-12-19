// La livraison, réglable sans toucher au parcours (prompt complet de la DA, 19/12/2026, 18 h, sections 7.1 et 7.2).
// Chaque engagement doit être VRAI : Alex active ou désactive chaque ligne ici.
// Zone couverte : la France entière, avec installation et reprise, sauf les îles (décision d'Alex, 19/12/2026, 23 h 25).

export type Engagement = { id: string; icone: "escalier" | "calendrier" | "livreurs" | "telephone" | "coche"; texte: string; actif: boolean; seulementInstallation?: boolean };

export const ENGAGEMENTS: Engagement[] = [
  { id: "acces", icone: "escalier", texte: "Je vérifie l'accès avant (étage, escalier, couloir), pour que le jour de la livraison se passe sans surprise.", actif: true },
  { id: "date", icone: "calendrier", texte: "Je vous confirme la date, et je vous préviens avant le passage du livreur.", actif: true },
  { id: "installation", icone: "livreurs", texte: "Deux livreurs montent votre lit jusque dans votre chambre, l'installent, et repartent avec l'ancien.", actif: true, seulementInstallation: true },
  { id: "suivi", icone: "telephone", texte: "Vous suivez votre lit dans votre espace client.", actif: true },
  { id: "sav", icone: "coche", texte: "Et si quelque chose cloche, c'est moi qui m'en occupe.", actif: true },
];

export const DELAI_GENERAL = "Comptez en général 3 à 4 semaines ; je vous confirme la date exacte après la commande.";
export const MESSAGE_HORS_ZONE = "Je ne livre pas encore les îles, j'en suis désolée. Je vous garde votre lit, et je vous préviens dès que c'est possible ?";

export type Zone = { nom: string; transporteur: string; delai: string; installation: boolean };

// Table des zones : code postal → zone. Île-de-France (WeTrans) et reste de la France continentale.
// Hors zone : la Corse (20…), l'outre-mer (97…, 98…) et les îles sans pont qui ont leur propre code postal
// (liste à compléter par Alex : les îles qui partagent le code postal du continent ne peuvent pas être repérées ainsi).
const IDF = ["75", "77", "78", "91", "92", "93", "94", "95"];
const ILES = new Set([
  "29242", // Ouessant
  "29990", // Île-de-Sein
  "29259", // Molène
  "29253", // Île-de-Batz
  "22870", // Île-de-Bréhat
  "56360", // Belle-Île-en-Mer
  "56590", // Groix
  "56780", // Île-aux-Moines
  "56840", // Île-d'Arz
  "85350", // Île-d'Yeu
  "17123", // Île-d'Aix
]);
export const estUneIle = (cp: string) => ["20", "97", "98"].includes(cp.slice(0, 2)) || ILES.has(cp);
export function zoneDe(cp: string): Zone | null {
  if (!/^\d{5}$/.test(cp) || cp.startsWith("00") || estUneIle(cp)) return null;
  if (IDF.includes(cp.slice(0, 2))) return { nom: "Île-de-France", transporteur: "WeTrans", delai: DELAI_GENERAL, installation: true };
  return { nom: "France continentale", transporteur: "à définir", delai: DELAI_GENERAL, installation: true };
}

// « Paris 2e, c'est dans ma zone : livraison jusque dans la chambre possible. Comptez … » (texte DA)
export function phraseZone(cp: string, ville?: string | null) {
  const z = zoneDe(cp);
  if (!z) return MESSAGE_HORS_ZONE;
  const arr = cp.startsWith("75") ? Number(cp.slice(3)) : 0;
  const lieu = arr ? `Paris ${arr}${arr === 1 ? "er" : "e"}` : (ville ?? cp);
  return `${lieu}, c'est dans ma zone${z.installation ? " : livraison jusque dans la chambre possible" : ""}. ${z.delai}`;
}
