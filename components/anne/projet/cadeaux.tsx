"use client";

// Les cadeaux (version simplifiée d'Alex du 19/12/2026, 1 h 23) : seulement les cadeaux déjà acquis, puis une seule
// phrase pour le prochain. Aucun pourcentage, jamais le mot « remise ». Isolé ici : Alex retravaille la présentation.
import { Gift } from "lucide-react";
import { euros } from "@/lib/vue-produit";
import { cadeaux, type Compo, type OptionsProjet } from "@/lib/projet";

export function Cadeaux({ compo, options, retrait }: { compo: Compo; options: OptionsProjet; retrait?: string | null }) {
  const { acquis, prochain } = cadeaux(compo, options);
  // Sans matelas acheté ici : aucun cadeau, et la jauge ne s'affiche pas.
  if (!compo.matelasRef) return null;
  return (
    <div className="flex flex-col gap-1.5" aria-live="polite">
      {acquis.map((c) => (
        <p key={c.nom} className="flex items-center justify-between gap-3 text-xs text-navy">
          <span className="flex items-center gap-1.5">
            <Gift aria-hidden className="size-3.5 text-gold-deep" />
            {c.nom}
          </span>
          <span className="whitespace-nowrap">
            {c.valeur !== null && <span className="text-graphite">{euros(c.valeur)} → </span>}
            <b className="font-medium">{c.offert}</b>
          </span>
        </p>
      ))}
      {retrait && <p className="text-xs text-graphite">{retrait}</p>}
      <p className="text-xs text-gold-deep">{prochain}</p>
    </div>
  );
}
