import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { stripeTest } from "@/lib/serveur/paiement";
import { euros } from "@/lib/vue-produit";
import { headers } from "next/headers";
import { envoyerEspaceClient, lireCommande, majCommande } from "@/lib/serveur/commande";
import { produitParRef } from "@/lib/catalogue";
import { vueProduit } from "@/lib/serveur/produits";
import { PROTECTION_OFFERTE } from "@/lib/projet";
import { Oreillers } from "@/components/anne/apres/oreillers";

export const metadata: Metadata = { title: "Merci · Anne de Lys", robots: { index: false } };

async function Confirmation({ searchParams }: { searchParams: PageProps<"/paiement/merci">["searchParams"] }) {
  const { session, c, complement } = await searchParams;
  const stripe = stripeTest();
  const s = stripe && typeof session === "string" ? await stripe.checkout.sessions.retrieve(session).catch(() => null) : null;
  const paye = s?.payment_status === "paid";
  // La fiche commande : payée, et l'espace client créé par un lien envoyé à l'e-mail (sans mot de passe).
  const idCommande = s?.metadata?.commande;
  let commande = paye && idCommande ? await lireCommande(idCommande).catch(() => null) : null;
  if (commande && !commande.payee) commande = await majCommande(commande.id, { payee: true }).catch(() => commande);
  if (commande) {
    const h = await headers();
    const origine = `${h.get("x-forwarded-proto") ?? "https"}://${h.get("host")}`;
    await envoyerEspaceClient(commande, origine).catch((e) => console.error("[espace client]", e));
  }
  const avecSommier = !!commande?.etat.lignes.some((l) => l.categorie === "sommier");
  const dimMatelas = commande?.etat.lignes.find((l) => l.categorie === "matelas")?.dimension;
  const pProt = produitParRef(PROTECTION_OFFERTE);
  const vProt = pProt && dimMatelas ? vueProduit(pProt, dimMatelas) : null;
  const c2 = stripe && typeof complement === "string" ? await stripe.checkout.sessions.retrieve(complement).catch(() => null) : null;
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
      {c2?.payment_status === "paid" && (
        <p className="mt-4 text-[15px] text-navy">C&apos;est noté pour vos oreillers : ils arriveront avant votre lit.</p>
      )}
      {commande && !c2 && typeof session === "string" && (
        <div className="mt-8">
          <Oreillers
            commande={commande.id}
            session={session}
            avecSommier={avecSommier}
            protection={vProt?.prix ? { nom: vProt.nom, prix: vProt.prix } : null}
          />
        </div>
      )}
      {commande && <p className="mt-6 text-sm text-graphite">Votre espace client est créé : le lien de connexion vous attend dans votre boîte mail.</p>}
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
      <SiteFooter />
    </div>
  );
}
