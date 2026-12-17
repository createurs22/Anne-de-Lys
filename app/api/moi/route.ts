import { emailConnecte } from "@/lib/serveur/session";

export async function GET() {
  try {
    return Response.json({ email: await emailConnecte() });
  } catch {
    return Response.json({ email: null });
  }
}
