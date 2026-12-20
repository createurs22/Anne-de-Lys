import { Suspense } from "react";
import type { Metadata } from "next";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { FormulaireConnexion } from "./formulaire";

export const metadata: Metadata = { title: "Connexion · Anne de Lys" };

async function Formulaire({ searchParams }: { searchParams: PageProps<"/login">["searchParams"] }) {
  const { lien, retour } = await searchParams;
  return (
    <FormulaireConnexion
      lienExpire={lien === "expire"}
      retour={typeof retour === "string" && retour.startsWith("/") ? retour : "/projets"}
    />
  );
}

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <div className="flex min-h-full flex-1 flex-col bg-ivory">
      <SiteHeader />
      <main className="flex flex-1 items-center justify-center px-6 py-16">
        <div className="w-full max-w-md rounded-2xl border border-linen bg-white px-8 py-10">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/anne-de-lys-embleme-or.svg" alt="" className="mb-6 size-14" />
          <h1 className="font-serif text-4xl text-navy">Retrouver mes projets</h1>
          <p className="mt-2 text-sm text-graphite">
            Pas de mot de passe : Anne vous envoie un lien de connexion par e-mail.
          </p>
          <Suspense fallback={null}>
            <Formulaire searchParams={searchParams} />
          </Suspense>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
