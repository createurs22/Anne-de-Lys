import Link from "next/link";

// Le pied de page (bêta test du 20/12/2026) : sobre, sur toutes les pages. Les textes juridiques viendront du juriste.
export const LIENS_LEGAUX = [
  { href: "/mentions-legales", libelle: "Mentions légales" },
  { href: "/cgv", libelle: "CGV" },
  { href: "/confidentialite", libelle: "Confidentialité" },
  { href: "/contact", libelle: "Contact" },
];

export function LiensLegaux({ className = "" }: { className?: string }) {
  return (
    <nav aria-label="Informations légales" className={className}>
      <ul className="m-0 flex list-none flex-wrap items-center justify-center gap-x-1 p-0 text-xs text-graphite">
        {LIENS_LEGAUX.map((l, i) => (
          <li key={l.href} className="flex items-center gap-x-1">
            {i > 0 && <span aria-hidden>·</span>}
            <Link href={l.href} className="inline-flex min-h-8 items-center underline-offset-2 hover:underline">
              {l.libelle}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export function SiteFooter() {
  return (
    <footer className="border-t border-linen bg-ivory px-6 py-5">
      <LiensLegaux />
    </footer>
  );
}
