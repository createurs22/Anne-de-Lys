import { fermerSession } from "@/lib/serveur/session";

export async function POST() {
  await fermerSession();
  return Response.json({ ok: true });
}
