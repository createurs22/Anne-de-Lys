import type { Metadata } from "next";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { ListeProjets } from "./liste-projets";

export const metadata: Metadata = { title: "Mes projets · Anne de Lys" };

export default function ProjetsPage() {
  return (
    <div className="flex min-h-full flex-1 flex-col bg-white">
      <SiteHeader />
      <main className="mx-auto w-full max-w-3xl flex-1 px-6 py-12">
        <p className="text-[11px] font-medium tracking-[0.16em] text-gold-deep">VOS LITS, CONSTRUITS AVEC ANNE</p>
        <h1 className="mt-2 font-serif text-5xl text-navy">Mes projets</h1>
        <ListeProjets />
      </main>
      <SiteFooter />
    </div>
  );
}
