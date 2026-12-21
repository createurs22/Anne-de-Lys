"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { emailClient, seDeconnecter } from "@/lib/projets";

export function SiteHeader() {
  const [email, setEmail] = useState<string | null>(null);
  const router = useRouter();
  useEffect(() => {
    emailClient().then(setEmail);
  }, []);

  return (
    <header className="flex h-[70px] shrink-0 items-center justify-between border-b border-border bg-ivory px-4 min-[380px]:px-6 md:px-14">
      <Link href="/" className="flex items-center gap-4" aria-label="Anne de Lys, accueil">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/anne-de-lys-logotype.svg" alt="Anne de Lys" className="h-8 w-auto md:h-9" />
        <span className="hidden text-[11px] font-medium tracking-[0.18em] text-gold-deep sm:inline">
          CONSEILLÈRE LITERIE
        </span>
      </Link>
      <nav className="flex items-center gap-5">
        {email ? (
          <>
            <Link href="/projets" className="hidden text-sm text-navy hover:underline min-[380px]:inline">
              Mes projets
            </Link>
            <button
              onClick={async () => {
                await seDeconnecter();
                setEmail(null);
                router.push("/");
              }}
              className="hidden text-sm text-muted-foreground hover:underline sm:inline"
              title={email}
            >
              Se déconnecter
            </button>
          </>
        ) : (
          <Link href="/login" className="hidden text-sm text-navy hover:underline min-[380px]:inline">
            Se connecter
          </Link>
        )}
        <Link
          href="/chat"
          className="rounded-full bg-navy px-5 py-2.5 text-sm font-medium text-ivory hover:bg-[#22355E]"
        >
          Créer mon lit
        </Link>
      </nav>
    </header>
  );
}
