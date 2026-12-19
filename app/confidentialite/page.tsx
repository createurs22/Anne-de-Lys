import type { Metadata } from "next";
import { SiteHeader } from "@/components/site-header";

export const metadata: Metadata = { title: "Politique de confidentialité · Anne de Lys", robots: { index: false } };

// Version provisoire (19/12/2026) : transporteurs, hébergement et durées de conservation à compléter par Alex.
export default function Confidentialite() {
  return (
    <div className="flex min-h-full flex-1 flex-col bg-white">
      <SiteHeader />
      <main className="mx-auto w-full max-w-2xl flex-1 px-6 py-12 text-[15px] leading-relaxed text-graphite">
        <h1 className="font-serif text-5xl leading-none text-navy">Politique de confidentialité</h1>
        <p className="mt-2 text-xs">Version provisoire, en cours de rédaction.</p>
        <h2 className="mt-8 font-serif text-[28px] text-navy">Ce que nous recevons</h2>
        <p>Votre nom, votre e-mail, votre téléphone et l&apos;adresse de livraison, quand vous commandez votre lit.</p>
        <h2 className="mt-6 font-serif text-[28px] text-navy">À quoi elles servent</h2>
        <p>
          À votre commande, à votre livraison et à votre espace client. Elles sont transmises au transporteur pour vous livrer. Les conseils et
          nouvelles d&apos;Anne ne vous sont envoyés que si vous avez coché la case prévue, et vous pouvez vous désinscrire à tout moment.
        </p>
        <h2 className="mt-6 font-serif text-[28px] text-navy">Le partage au conjoint</h2>
        <p>L&apos;adresse de la personne à qui vous partagez votre lit ne sert qu&apos;à cet envoi. Elle n&apos;est pas conservée.</p>
        <h2 className="mt-6 font-serif text-[28px] text-navy">Le paiement</h2>
        <p>Il passe par Stripe. Nous ne voyons jamais votre numéro de carte.</p>
      </main>
    </div>
  );
}
