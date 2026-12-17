import { Suspense } from "react";
import Link from "next/link";

// Page provisoire : le chat avec Anne viendra ici.
async function FirstMessage({ searchParams }: { searchParams: PageProps<"/chat">["searchParams"] }) {
  const { q } = await searchParams;
  const message = typeof q === "string" ? q : "";
  if (!message) return null;
  return (
    <p className="rounded-2xl border border-border bg-ivory px-5 py-4 text-navy">
      Votre message : « {message} »
    </p>
  );
}

export default function ChatPage({ searchParams }: PageProps<"/chat">) {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center gap-6 px-6 py-16">
      <p className="text-xs font-medium uppercase tracking-[0.18em] text-gold-deep">
        Anne de Lys · conseillère literie IA
      </p>
      <h1 className="font-serif text-4xl text-navy">Le chat arrive bientôt.</h1>
      <Suspense fallback={null}>
        <FirstMessage searchParams={searchParams} />
      </Suspense>
      <Link href="/" className="text-sm text-navy underline underline-offset-4">
        Retour à l&apos;accueil
      </Link>
    </main>
  );
}
