"use client";

// Vidéo d'Anne en boucle (8 s, sans son, boucle déjà raccordée). Décorative : aria-hidden.
// - Le poster s'affiche tout de suite (<picture>, bonne image selon l'écran) : la vidéo ne retarde rien.
// - La vidéo n'est créée qu'après l'affichage, avec UNE seule version choisie selon l'écran (pas de double téléchargement).
// - « Moins d'animations » ou économie de données : pas de vidéo, l'image fixe reste.
// - Bouton pause / lecture (une animation de plus de 5 s doit pouvoir être arrêtée).
import { Pause, Play } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

export type VideoAccueil = {
  webm: string;
  mp4: string;
  mobileMp4: string;
  poster: string;
  mobilePoster: string;
};

const MOBILE = "(max-width: 767px)";

type Choix = { mobile: boolean } | null;

function choisir(): Choix {
  if (typeof window === "undefined") return null;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return null;
  const connexion = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  if (connexion?.saveData) return null;
  return { mobile: window.matchMedia(MOBILE).matches };
}

export function VideoFond({ video, className }: { video: VideoAccueil; className?: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [choix, setChoix] = useState<Choix>(null);
  const [visible, setVisible] = useState(false);
  const [enPause, setEnPause] = useState(false);

  useEffect(() => {
    // Après l'affichage seulement : le poster passe d'abord.
    const id = requestAnimationFrame(() => setChoix(choisir()));
    const reduit = window.matchMedia("(prefers-reduced-motion: reduce)");
    const surChangement = () => {
      if (reduit.matches) {
        ref.current?.pause();
        setChoix(null);
        setVisible(false);
      } else setChoix(choisir());
    };
    reduit.addEventListener("change", surChangement);
    return () => {
      cancelAnimationFrame(id);
      reduit.removeEventListener("change", surChangement);
    };
  }, []);

  const basculer = () => {
    const v = ref.current;
    if (!v) return;
    if (v.paused) {
      v.play().catch(() => null);
      setEnPause(false);
    } else {
      v.pause();
      setEnPause(true);
    }
  };

  return (
    <div className={cn("absolute inset-0", className)}>
      {/* Anne gardée à droite sur ordinateur, visage en haut sur téléphone */}
      <div className="absolute inset-0" aria-hidden="true">
      <picture>
        <source media={MOBILE} srcSet={video.mobilePoster} />
        <img
          src={video.poster}
          alt=""
          fetchPriority="high"
          decoding="async"
          className="absolute inset-0 h-full w-full object-cover object-top md:object-right"
        />
      </picture>
      {choix && (
        <video
          ref={ref}
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
          poster={choix.mobile ? video.mobilePoster : video.poster}
          onPlaying={() => setVisible(true)}
          className={cn(
            "absolute inset-0 h-full w-full object-cover object-top transition-opacity duration-500 md:object-right",
            visible ? "opacity-100" : "opacity-0"
          )}
        >
          {choix.mobile ? (
            <source src={video.mobileMp4} type="video/mp4" />
          ) : (
            <>
              <source src={video.webm} type="video/webm" />
              <source src={video.mp4} type="video/mp4" />
            </>
          )}
        </video>
      )}
      </div>
      {choix && visible && (
        <button
          type="button"
          onClick={basculer}
          aria-label={enPause ? "Relancer la vidéo" : "Mettre la vidéo en pause"}
          className="absolute bottom-4 right-4 z-20 flex size-11 items-center justify-center rounded-full border border-navy/20 bg-ivory/85 font-sans text-navy backdrop-blur-sm transition-colors hover:bg-ivory"
        >
          {enPause ? <Play className="size-4" aria-hidden /> : <Pause className="size-4" aria-hidden />}
        </button>
      )}
    </div>
  );
}
