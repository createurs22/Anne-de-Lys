import type { Metadata } from "next";
import { PageLegale } from "@/components/legal/page-legale";

export const metadata: Metadata = { title: "Conditions générales de vente · Anne de Lys", robots: { index: false } };

export default function Page() {
  return <PageLegale titre="Conditions générales de vente" sections={["Commande", "Prix", "Paiement", "Livraison", "Droit de rétractation", "100 nuits", "Garanties", "Service après-vente"]} />;
}
