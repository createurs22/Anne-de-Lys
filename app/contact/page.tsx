import type { Metadata } from "next";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { TELEPHONE_CONSEILLER } from "@/lib/contact";

export const metadata: Metadata = { title: "Contact · Anne de Lys", robots: { index: false } };

export default function Page() {
  return (
    <div className="flex min-h-full flex-1 flex-col bg-white">
      <SiteHeader />
      <main className="mx-auto w-full max-w-2xl flex-1 px-6 py-12 text-[15px] leading-relaxed text-graphite">
        <h1 className="font-serif text-5xl leading-none text-navy">Contact</h1>
        <section className="mt-8">
          <h2 className="font-serif text-[28px] text-navy">Nous appeler</h2>
          <p className="mt-1">
            Un conseiller vous répond au{" "}
            <a href={`tel:${TELEPHONE_CONSEILLER.lien}`} className="text-navy underline underline-offset-2">
              {TELEPHONE_CONSEILLER.affiche}
            </a>
            .
          </p>
        </section>
        <section className="mt-8">
          <h2 className="font-serif text-[28px] text-navy">Nous écrire</h2>
          <p className="mt-1">Page en cours de rédaction.</p>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
