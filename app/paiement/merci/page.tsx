import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { SiteHeader } from "@/components/site-header";
import { stripeTest } from "@/lib/serveur/paiement";
import { euros } from "@/lib/vue-produit";

export const metadata: Metadata = { title: "Merci · Anne de Lys", robots: { index: false } };

async function Confirmation({ searchParams }: { searchParams: PageProps<"/paiement/merci">["searchParams"] }) {
  const { session, c } = await searchParams;
  const stripe = stripeTest();
  const s = stripe && typeof session === "string" ? await stripe.checkout.sessions.retrieve(session).catch(() => null) : null;
  const paye = s?.payment_status === "paid";
  return (
    <>
      <h1 className="mt-2 font-serif text-5xl leading-none text-navy">
        {paye ? (
          <>
            Merci, votre lit <i>est commandé</i>.
          </>
        ) : (
          "Le paiement n'est pas confirmé."
        )}
      </h1>
      {paye && s?.amount_total != null && (
        <p className="mt-4 text-[15px] text-graphite">Paiement de démonstration de {euros(s.amount_total / 100)} : aucun débit n&apos;a eu lieu.</p>
      )}
      <ol className="mt-8 flex list-none flex-col gap-3 p-0 text-[15px] text-navy">
        <li>1. Je confirme votre commande et votre date de livraison.</li>
        <li>2. Vous suivez votre lit dans votre espace client.</li>
        <li>3. Après la livraison, je reste là pour les 100 nuits et le SAV.</li>
      </ol>
      <Link href={`/chat${typeof c === "string" && c ? `?c=${encodeURIComponent(c)}` : ""}`} className="mt-10 inline-block text-sm text-gold-deep underline underline-offset-4">
        Revenir à Anne
      </Link>
    </>
  );
}

export default function MerciPage({ searchParams }: PageProps<"/paiement/merci">) {
  return (
    <div className="flex min-h-full flex-1 flex-col bg-white">
      <SiteHeader />
      <p className="bg-navy px-6 py-2 text-center text-sm text-ivory">Paiement de démonstration : aucun débit</p>
      <main className="mx-auto w-full max-w-2xl flex-1 px-6 py-12">
        <Suspense fallback={null}>
          <Confirmation searchParams={searchParams} />
        </Suspense>
      </main>
    </div>
  );
}
