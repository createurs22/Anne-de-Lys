// Carte produit dans le chat : photo, collection, nom, dimension · épaisseur, prix, une ligne « pourquoi ».
// Jamais d'étoiles, de prix barré, de pourcentage de remise ni de « stock limité ».
// Photos servies telles quelles (WebP déjà léger) : l'optimiseur d'images de Next se heurterait
// à la protection par mot de passe du site (proxy.ts) pendant la phase de test.
import Image from "next/image";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { MarqueProduit } from "@/components/anne/marque-produit";
import { dimensionLisible, type VueProduit, cm } from "@/lib/vue-produit";
import { PrixAnne } from "@/components/anne/prix-anne";

export function PhotoProduit({
  produit,
  className,
  sizes = "(max-width: 768px) 90vw, 400px",
  ambiance = false,
}: {
  produit: VueProduit;
  className?: string;
  sizes?: string;
  ambiance?: boolean;
}) {
  const src = (ambiance && produit.photoAmbiance) || produit.photo;
  if (!src) return null;
  return (
    <div className={cn("relative overflow-hidden bg-ivory", className)}>
      <Image src={src} alt={`${produit.nom}, ${produit.marque} ${produit.collection}`} fill sizes={sizes} unoptimized className="object-contain" />
    </div>
  );
}

export function sousTitreProduit(p: VueProduit) {
  return [p.dimension && dimensionLisible(p.dimension), p.epaisseurCm && `${cm(p.epaisseurCm)}`].filter(Boolean).join(" · ");
}

export function CarteProduit({
  produit,
  pourquoi,
  role,
  miseEnAvant = false,
  children,
  className,
}: {
  produit: VueProduit;
  pourquoi?: string;
  role?: string; // « Le choix d'Anne », « Le même confort, moins cher »…
  miseEnAvant?: boolean;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <article
      className={cn(
        "overflow-hidden rounded-[20px] border bg-white",
        miseEnAvant ? "border-gold ring-1 ring-gold" : "border-linen",
        className
      )}
    >
      {produit.photo && <PhotoProduit produit={produit} className="aspect-[4/3]" />}
      <div className="p-4">
        {role && (
          <p className={cn("mb-2 text-[11px] font-medium tracking-[0.18em]", miseEnAvant ? "text-gold-deep" : "text-graphite")}>
            {role.toUpperCase()}
          </p>
        )}
        <MarqueProduit produit={produit} className="mb-1" />
        <p className="font-serif text-[28px] leading-tight text-navy">{produit.nom}</p>
        <p className="text-sm text-graphite">{sousTitreProduit(produit)}</p>
        {produit.prix !== null && (
          <PrixAnne prix={produit.prix} prixConseille={produit.prixConseille} marque={produit.marque} taille="face" className="mt-2" />
        )}
        {pourquoi && <p className="mt-2 text-sm leading-snug text-graphite">{pourquoi}</p>}
        {children}
      </div>
    </article>
  );
}
