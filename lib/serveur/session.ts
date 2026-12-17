import { cookies } from "next/headers";

// Session = cookie signé (HMAC-SHA256) contenant l'e-mail du client et une date d'expiration.
const COOKIE = "adl_session";
const DUREE_S = 60 * 60 * 24 * 90; // 90 jours

function secret() {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 32) throw new Error("SESSION_SECRET manquant ou trop court.");
  return s;
}

const b64url = (buf: ArrayBuffer | Uint8Array) =>
  Buffer.from(buf instanceof Uint8Array ? buf : new Uint8Array(buf)).toString("base64url");

async function signer(donnees: string) {
  const cle = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret()), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return b64url(await crypto.subtle.sign("HMAC", cle, new TextEncoder().encode(donnees)));
}

function egal(a: string, b: string) {
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

export async function ouvrirSession(email: string) {
  const charge = b64url(new TextEncoder().encode(JSON.stringify({ e: email, x: Date.now() + DUREE_S * 1000 })));
  const valeur = `${charge}.${await signer(charge)}`;
  (await cookies()).set(COOKIE, valeur, { httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: DUREE_S });
}

export async function fermerSession() {
  (await cookies()).delete(COOKIE);
}

export async function emailConnecte(): Promise<string | null> {
  const v = (await cookies()).get(COOKIE)?.value;
  if (!v) return null;
  const [charge, sig] = v.split(".");
  if (!charge || !sig) return null;
  try {
    if (!egal(sig, await signer(charge))) return null;
    const { e, x } = JSON.parse(Buffer.from(charge, "base64url").toString());
    return typeof e === "string" && Date.now() < x ? e : null;
  } catch {
    return null;
  }
}
