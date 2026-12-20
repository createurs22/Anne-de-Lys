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
// Îles (décision d'Alex, 20/12/2026, 0 h 33) : la livraison se vérifie au cas par cas, par un appel de l'équipe.
// Pas de paiement tant que l'équipe n'a pas confirmé : le client laisse ses coordonnées, l'équipe le rappelle. (texte CTO, à valider)
export const MESSAGE_HORS_ZONE =
  "Sur les îles, la livraison se vérifie au cas par cas : l'équipe vous appelle pour voir si elle est faisable. Laissez-moi vos coordonnées.";
export const MESSAGE_DEMANDE_ILE = "C'est noté. L'équipe vous appelle pour vérifier la livraison ; votre lit vous attend tel quel."; // texte CTO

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
  // Île d'Oléron (ajoutée par Alex le 20/12/2026, malgré le pont : livraison à vérifier par l'équipe)
  "17190", // Saint-Georges-d'Oléron
  "17310", // Saint-Pierre-d'Oléron
  "17370", // Saint-Trojan-les-Bains, Le Grand-Village-Plage
  "17480", // Le Château-d'Oléron
  "17550", // Dolus-d'Oléron
  "17650", // Saint-Denis-d'Oléron
  "17840", // La Brée-les-Bains
]);
// Jersey et Guernesey n'ont pas de code postal français : le champ, qui n'accepte que 5 chiffres, ne les laisse pas passer.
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
