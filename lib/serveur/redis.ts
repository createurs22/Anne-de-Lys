import { Redis } from "@upstash/redis";

// Base Redis (Upstash, via le Marketplace Vercel). Les variables sont posées par l'intégration.
let client: Redis | null = null;
export function redis() {
  if (client) return client;
  const url = process.env.KV_REST_API_URL ?? process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN ?? process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) throw new Error("Base de données non configurée (KV_REST_API_URL / KV_REST_API_TOKEN).");
  client = new Redis({ url, token });
  return client;
}
