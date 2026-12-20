import type { Metadata } from "next";
import { PageLegale } from "@/components/legal/page-legale";

export const metadata: Metadata = { title: "Mentions légales · Anne de Lys", robots: { index: false } };

export default function Page() {
  return <PageLegale titre="Mentions légales" sections={["Éditeur du site", "Hébergeur", "Propriété intellectuelle"]} />;
}
