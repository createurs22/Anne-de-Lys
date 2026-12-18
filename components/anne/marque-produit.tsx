// Le produit porte sa marque (test du 18/12/2026) : logo et « Epeda · Art Déco » au-dessus du nom du modèle.
import Image from "next/image";
import { cn } from "@/lib/utils";
import type { VueProduit } from "@/lib/vue-produit";

export function MarqueProduit({ produit, className }: { produit: VueProduit; className?: string }) {
  return (
    <p className={cn("flex items-center gap-2 text-xs text-graphite", className)}>
      {produit.logoMarque && (
        <Image src={produit.logoMarque} alt="" width={22} height={22} unoptimized className="size-[22px] object-contain" />
      )}
      <span>
        <span className="font-medium text-navy">{produit.marque}</span> · {produit.collection}
      </span>
    </p>
  );
}
