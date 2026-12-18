import { Suspense } from "react";
import { notFound } from "next/navigation";
import { INVITATION_CONJOINT } from "@/lib/fonctionnalites";
import type { Metadata } from "next";
import { lireInvitation } from "@/lib/serveur/conjoint";
import { QuestionsConjoint } from "@/components/anne/conjoint/questions";

export const metadata: Metadata = {
  title: "Votre avis compte · Anne de Lys",
  robots: { index: false, follow: false },
};

async function Contenu({ params }: { params: PageProps<"/conjoint/[jeton]">["params"] }) {
  const { jeton } = await params;
  const inv = await lireInvitation(jeton).catch(() => null);
  if (!inv)
    return (
      <div className="mx-auto max-w-md px-5 py-16 text-center">
        <p className="font-serif text-[32px] text-navy">Ce lien a expiré.</p>
        <p className="mt-2 text-sm text-graphite">
          Les invitations restent ouvertes 30 jours. Demandez à la personne qui vous l&apos;a envoyé de vous en renvoyer un.
        </p>
      </div>
    );
  return (
    <QuestionsConjoint
      jeton={inv.jeton}
      prenomConjoint={inv.prenomConjoint}
      prenomClient={inv.prenomClient}
      dejaRepondu={!!inv.reponses}
    />
  );
}

export default function PageConjoint({ params }: PageProps<"/conjoint/[jeton]">) {
  if (!INVITATION_CONJOINT) notFound(); // invitation retirée du MVP (interrupteur éteint)
  return (
    <main className="min-h-dvh bg-ivory">
      <Suspense fallback={<div className="min-h-dvh" />}>
        <Contenu params={params} />
      </Suspense>
    </main>
  );
}
