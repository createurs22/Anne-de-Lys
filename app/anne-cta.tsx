"use client";

import { useRouter } from "next/navigation";
import { CtaCard } from "@/components/ui/call-to-action-cta";

export function AnneCta() {
  const router = useRouter();

  // Ouvre le chat avec Anne en lui passant le premier message du client.
  const handleStart = (message: string) => {
    const q = message ? `?q=${encodeURIComponent(message)}` : "";
    // Le chat saura que le client vient de l'accueil (« Bon retour » s'il a déjà une conversation).
    try {
      sessionStorage.setItem("adl:depuis-accueil", "1");
    } catch {}
    router.push(`/chat${q}`);
  };

  return (
    <div className="w-full p-4 md:p-8">
      <CtaCard
        eyebrow="Votre conseillère literie · IA"
        title="Un bon lit se choisit une fois tous les dix ans."
        titleAccent="Prenons une minute pour bien le faire."
        description="Je vous dirai ce que vous gagnez à dépenser plus. Et aussi quand ça n'en vaut pas la peine."
        inputPlaceholder="Qu'est-ce qui vous amène aujourd'hui ?"
        buttonText="Parler à Anne"
        footnote="Livraison, installation et SAV : je m'occupe de tout."
        imageSrc="/anne-conseil.webp"
        video={{
          webm: "/videos/anne-accueil-boucle-1280.webm",
          mp4: "/videos/anne-accueil-boucle-1280.mp4",
          mobileMp4: "/videos/anne-accueil-boucle-mobile.mp4",
          poster: "/videos/anne-accueil-boucle-poster.jpg",
          mobilePoster: "/videos/anne-accueil-boucle-mobile-poster.jpg",
        }}
        imageAlt="Anne de Lys, conseillère literie IA, assise au bord d'un lit dans une chambre parisienne"
        onButtonClick={handleStart}
      />
    </div>
  );
}
