import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { AnneCta } from "./anne-cta";
import { EngagementsAnne, MaisonsAnne, QuiEstAnne } from "./accueil-confiance";

export default function Home() {
  return (
    <div className="flex min-h-full flex-1 flex-col bg-white">
      <SiteHeader />

      <main className="flex-1">
        <AnneCta />
        <QuiEstAnne />
        <MaisonsAnne avecLogos />
        <EngagementsAnne />
      </main>
      <SiteFooter />
    </div>
  );
}
