import type { Metadata } from "next";
import { PageLegale } from "@/components/legal/page-legale";

export const metadata: Metadata = { title: "Contact · Anne de Lys", robots: { index: false } };

export default function Page() {
  return <PageLegale titre="Contact" sections={["Nous écrire", "Nous appeler"]} />;
}
