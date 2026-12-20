import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";

// Structure des pages légales. Aucun texte juridique écrit ici : Alex le fait rédiger par le juriste
// (société éditrice indépendante d'Epeda Paris 1929, décision du 19/12/2026).
export function PageLegale({ titre, sections }: { titre: string; sections: string[] }) {
  return (
    <div className="flex min-h-full flex-1 flex-col bg-white">
      <SiteHeader />
      <main className="mx-auto w-full max-w-2xl flex-1 px-6 py-12 text-[15px] leading-relaxed text-graphite">
        <h1 className="font-serif text-5xl leading-none text-navy">{titre}</h1>
        <p className="mt-4">Page en cours de rédaction.</p>
        {sections.map((s) => (
          <section key={s} className="mt-8">
            <h2 className="font-serif text-[28px] text-navy">{s}</h2>
            <p className="mt-1">Page en cours de rédaction.</p>
          </section>
        ))}
      </main>
      <SiteFooter />
    </div>
  );
}
