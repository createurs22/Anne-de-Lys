// La livraison, réglable sans toucher au parcours (prompt complet de la DA, 19/12/2026, 18 h, sections 7.1 et 7.2).
// Chaque engagement doit être VRAI : Alex active ou désactive chaque ligne ici.
// Zone couverte au départ : France métropolitaine, sans la Corse (décision d'Alex, 19/12/2026, 18 h 36).

export type Engagement = { id: string; icone: "escalier" | "calendrier" | "livreurs" | "telephone" | "coche"; texte: string; actif: boolean; seulementInstallation?: boolean };

export const ENGAGEMENTS: Engagement[] = [
  { id: "acces", icone: "escalier", texte: "Je vérifie l'accès avant (étage, escalier, couloir), pour que le jour de la livraison se passe sans surprise.", actif: true },
  { id: "date", icone: "calendrier", texte: "Je vous confirme la date, et je vous préviens avant le passage du livreur.", actif: true },
  { id: "installation", icone: "livreurs", texte: "Deux livreurs montent votre lit jusque dans votre chambre, l'installent, et repartent avec l'ancien.", actif: true, seulementInstallation: true },
  { id: "suivi", icone: "telephone", texte: "Vous suivez votre lit dans votre espace client.", actif: true },
  { id: "sav", icone: "coche", texte: "Et si quelque chose cloche, c'est moi qui m'en occupe.", actif: true },
];

export const DELAI_GENERAL = "Comptez en général 3 à 4 semaines ; je vous confirme la date exacte après la commande.";
export const MESSAGE_HORS_ZONE = "C'est noté. Je vous confirme le délai et les options de livraison après la commande."; // texte DA

export type Zone = { nom: string; transporteur: string; delai: string; installation: boolean };

// Table des zones : code postal → zone. Île-de-France (WeTrans) et reste de la métropole.
// La Corse (20…) et l'outre-mer (97…, 98…) sont hors zone pour l'instant : Anne ne promet rien, l'équipe est prévenue.
const IDF = ["75", "77", "78", "91", "92", "93", "94", "95"];
export function zoneDe(cp: string): Zone | null {
  if (!/^\d{5}$/.test(cp)) return null;
  const dep = cp.slice(0, 2);
  if (dep === "20" || dep === "97" || dep === "98" || dep === "00") return null;
  if (IDF.includes(dep)) return { nom: "Île-de-France", transporteur: "WeTrans", delai: DELAI_GENERAL, installation: true };
  return { nom: "France métropolitaine", transporteur: "à définir", delai: DELAI_GENERAL, installation: true };
}

// « Paris 2e, c'est dans ma zone : livraison jusque dans la chambre possible. Comptez … » (texte DA)
export function phraseZone(cp: string, ville?: string | null) {
  const z = zoneDe(cp);
  if (!z) return MESSAGE_HORS_ZONE;
  const arr = cp.startsWith("75") ? Number(cp.slice(3)) : 0;
  const lieu = arr ? `Paris ${arr}${arr === 1 ? "er" : "e"}` : (ville ?? cp);
  return `${lieu}, c'est dans ma zone${z.installation ? " : livraison jusque dans la chambre possible" : ""}. ${z.delai}`;
}
