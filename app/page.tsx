import Link from "next/link";
import { AnneCta } from "./anne-cta";

export default function Home() {
  return (
    <div className="flex min-h-full flex-1 flex-col bg-white">
      <header className="flex h-[70px] items-center justify-between border-b border-border bg-ivory px-6 md:px-14">
        <Link href="/" className="flex items-baseline gap-3">
          <span className="font-serif text-2xl text-navy md:text-[28px]">Anne de Lys</span>
          <span className="hidden text-[11px] font-medium tracking-[0.12em] text-gold-deep sm:inline">
            CONSEILLÈRE LITERIE
          </span>
        </Link>
        <nav className="flex items-center gap-5">
          <Link href="/login" className="text-sm text-navy hover:underline">
            Login
          </Link>
          <Link
            href="/chat"
            className="rounded-full bg-navy px-5 py-2.5 text-sm font-medium text-ivory hover:bg-[#22355E]"
          >
            Créer mon lit
          </Link>
        </nav>
      </header>

      <main className="flex-1">
        <AnneCta />
      </main>
    </div>
  );
}
