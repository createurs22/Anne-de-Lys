import type { Metadata } from "next";
import { PageLegale } from "@/components/legal/page-legale";

export const metadata: Metadata = { title: "Politique de confidentialité · Anne de Lys", robots: { index: false } };

export default function Page() {
  return <PageLegale titre="Politique de confidentialité" sections={["Données collectées", "Finalités", "Destinataires", "Durée de conservation", "Vos droits"]} />;
}
