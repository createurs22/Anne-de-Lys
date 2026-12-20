import Link from "next/link";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { FleurDeLys } from "@/components/anne/prix-anne";

// La page introuvable aux couleurs d'Anne (bêta test du 20/12/2026), en français.
export default function PageIntrouvable() {
  return (
    <div className="flex min-h-full flex-1 flex-col bg-ivory">
      <SiteHeader />
      <main className="flex flex-1 flex-col items-center justify-center gap-4 px-6 py-20 text-center">
        <span className="flex size-20 items-center justify-center rounded-full border border-gold bg-white" aria-hidden>
          <FleurDeLys className="size-9 text-gold" />
        </span>
        <h1 className="font-serif text-[28px] leading-tight text-navy">Cette page n&apos;existe pas.</h1>
        <p className="text-[15px] text-graphite">Anne vous attend pour composer votre lit.</p>
        <Link href="/chat" className="mt-2 inline-flex min-h-11 items-center rounded-full bg-navy px-6 text-[15px] font-medium text-ivory">
          Parler à Anne
        </Link>
      </main>
      <SiteFooter />
    </div>
  );
}
