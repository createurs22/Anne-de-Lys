import { redis } from "@/lib/serveur/redis";
import { emailConnecte } from "@/lib/serveur/session";

// Projets du client connecté, stockés dans un hash Redis : adl:projets:<email> → { id: projet JSON }.
const cle = (email: string) => `adl:projets:${email}`;

async function exigerClient() {
  const email = await emailConnecte();
  if (!email) throw Response.json({ erreur: "Non connecté." }, { status: 401 });
  return email;
}

export async function GET() {
  try {
    const email = await exigerClient();
    const tous = (await redis().hgetall<Record<string, unknown>>(cle(email))) ?? {};
    const projets = Object.values(tous)
      .map((v) => (typeof v === "string" ? JSON.parse(v) : v))
      .sort((a, b) => String(b.enregistreLe).localeCompare(String(a.enregistreLe)));
    return Response.json({ projets });
  } catch (e) {
    if (e instanceof Response) return e;
    console.error("[projets] lecture", e);
    return Response.json({ erreur: "Lecture impossible." }, { status: 500 });
  }
}

// Enregistre un ou plusieurs projets (fusion des projets de l'appareil à la connexion).
export async function POST(req: Request) {
  try {
    const email = await exigerClient();
    const corps = await req.json();
    const liste = (Array.isArray(corps) ? corps : [corps]).filter((p) => p && typeof p.id === "string");
    if (!liste.length) return Response.json({ erreur: "Projet invalide." }, { status: 400 });
    if (JSON.stringify(liste).length > 900_000) return Response.json({ erreur: "Projet trop volumineux." }, { status: 413 });
    await redis().hset(cle(email), Object.fromEntries(liste.map((p) => [p.id, JSON.stringify(p)])));
    return Response.json({ ok: true });
  } catch (e) {
    if (e instanceof Response) return e;
    console.error("[projets] écriture", e);
    return Response.json({ erreur: "Enregistrement impossible." }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const email = await exigerClient();
    const id = new URL(req.url).searchParams.get("id");
    if (id) await redis().hdel(cle(email), id);
    return Response.json({ ok: true });
  } catch (e) {
    if (e instanceof Response) return e;
    return Response.json({ erreur: "Suppression impossible." }, { status: 500 });
  }
}
