// La fiche commande (19/12/2026, 18 h) : le lit, les coordonnées et le consentement, reliés au paiement Stripe de test.
// Stockée dans Upstash Redis. Durée de conservation provisoire (1 an) : à trancher par Alex avec la politique de confidentialité.
import type { Coordonnees } from "@/lib/coordonnees";
import type { EtatMonLit } from "@/lib/mon-lit";
import { zoneDe } from "@/lib/livraison-config";
import { redis } from "@/lib/serveur/redis";
import { envoyerLienConnexion } from "@/lib/serveur/email";

export type Commande = {
  id: string;
  creeLe: string;
  etat: EtatMonLit;
  coordonnees: Coordonnees;
  horsZone: boolean; // signalé à l'équipe : délai et options à confirmer après la commande
  conversation?: string;
  stripeSession?: string;
  payee?: boolean;
  espaceClientEnvoye?: boolean;
};
const CLE = (id: string) => `adl:commande:${id}`;
const DUREE = 365 * 24 * 3600;

export async function creerCommande(etat: EtatMonLit, coordonnees: Coordonnees, conversation?: string) {
  const id = Buffer.from(crypto.getRandomValues(new Uint8Array(12))).toString("base64url");
  const c: Commande = { id, creeLe: new Date().toISOString(), etat, coordonnees, horsZone: !zoneDe(coordonnees.codePostal), conversation };
  await redis().set(CLE(id), JSON.stringify(c), { ex: DUREE });
  if (c.horsZone) await redis().sadd("adl:commandes-hors-zone", id);
  return c;
}

export async function lireCommande(id: string): Promise<Commande | null> {
  const v = await redis().get<Commande | string>(CLE(id));
  if (!v) return null;
  return typeof v === "string" ? (JSON.parse(v) as Commande) : v;
}

export async function majCommande(id: string, m: Partial<Commande>) {
  const c = await lireCommande(id);
  if (!c) return null;
  const n = { ...c, ...m };
  await redis().set(CLE(id), JSON.stringify(n), { ex: DUREE });
  return n;
}

// L'espace client : un lien de connexion sans mot de passe, envoyé à l'e-mail de la commande, une seule fois.
export async function envoyerEspaceClient(c: Commande, origine: string) {
  if (c.espaceClientEnvoye) return;
  const jeton = Buffer.from(crypto.getRandomValues(new Uint8Array(32))).toString("base64url");
  await redis().set(`adl:jeton:${jeton}`, JSON.stringify({ email: c.coordonnees.email.toLowerCase(), retour: "/projets" }), { ex: 24 * 3600 });
  await envoyerLienConnexion(c.coordonnees.email, `${origine}/api/auth/verifier?jeton=${jeton}`, "24 heures");
  await majCommande(c.id, { espaceClientEnvoye: true });
}
