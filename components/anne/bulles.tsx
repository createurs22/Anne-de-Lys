"use client";

// Bulles de conversation d'Anne de Lys (DA du 18/12/2026).
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function AvatarAnne({ taille = 36 }: { taille?: number }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/anne-avatar.png"
      alt="Anne de Lys"
      width={taille}
      height={taille}
      className="shrink-0 rounded-full ring-1 ring-linen"
      style={{ width: taille, height: taille }}
    />
  );
}

// Avatar + bulle blanche. `nue` : sans fond (pour les cartes et visuels qui ont le leur).
export function BulleAnne({ children, nue = false, className }: { children: ReactNode; nue?: boolean; className?: string }) {
  return (
    <div className={cn("adl-entree flex gap-3", className)}>
      <AvatarAnne />
      <div
        className={cn(
          "min-w-0 flex-1 text-[15px] leading-relaxed text-graphite",
          !nue && "rounded-[20px] rounded-tl-md border border-linen bg-white px-4 py-3"
        )}
      >
        {children}
      </div>
    </div>
  );
}

// Pilule bleu nuit à droite.
export function BulleClient({ children }: { children: ReactNode }) {
  return (
    <div className="adl-entree flex justify-end">
      <div className="max-w-[85%] rounded-[20px] rounded-br-md bg-navy px-4 py-2.5 text-[15px] leading-relaxed text-ivory">
        {children}
      </div>
    </div>
  );
}

export function AnneEcrit({ texte = "Anne écrit" }: { texte?: string }) {
  return (
    <div className="adl-entree flex items-center gap-3" role="status" aria-live="polite">
      <AvatarAnne />
      <span className="text-sm italic text-muted-foreground">
        {texte}
        <span className="adl-point">.</span>
        <span className="adl-point [animation-delay:150ms]">.</span>
        <span className="adl-point [animation-delay:300ms]">.</span>
      </span>
    </div>
  );
}
