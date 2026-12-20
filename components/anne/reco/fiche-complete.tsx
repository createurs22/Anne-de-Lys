"use client";

// La fiche complète : panneau qui monte depuis le bas, onglets « En coupe », « Fiche technique », « Garanties ».
// Prix et « C'est celui-là » restent collés en bas. Tout vient du catalogue (rien d'inventé).
import Image from "next/image";
import { X } from "lucide-react";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { dimensionLisible, type VueProduit, cm } from "@/lib/vue-produit";
import { PrixAnne } from "@/components/anne/prix-anne";

const ONGLETS = ["En coupe", "Fiche technique", "Garanties"] as const;

// Lignes de la fiche technique (catalogue), partagées avec la fiche révélée de la déballe.
export function lignesFiche(produit: VueProduit) {
  return [
    ["Confort", produit.confort],
    ["Épaisseur", produit.epaisseurCm ? `${cm(produit.epaisseurCm)}` : null],
    ["Dimension", produit.dimension ? `${dimensionLisible(produit.dimension)} cm` : null],
    ["Collection", `${produit.marque} ${produit.collection}`],
    ["Fabrication", produit.fabriqueEnFrance ? "France" : null],
    ["Description", produit.description],
  ].filter((x): x is [string, string] => !!x[1]);
}

export function FicheTechnique({ produit }: { produit: VueProduit }) {
  return (
    <dl className="divide-y divide-linen rounded-2xl border border-linen bg-white px-4">
      {lignesFiche(produit).map(([k, v]) => (
        <div key={k} className="flex justify-between gap-6 py-3 text-sm">
          <dt className="text-graphite">{k}</dt>
          <dd className="text-right text-navy">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

export function FicheComplete({
  produit,
  points = [],
  onFermer,
  onChoisir,
  comparaison,
}: {
  produit: VueProduit;
  points?: string[];
  onFermer: () => void;
  onChoisir?: () => void;
  comparaison?: { plus: string[]; moins: string[] }; // « Par rapport au choix d'Anne » (éventail, « En savoir plus »)
}) {
  const [onglet, setOnglet] = useState<(typeof ONGLETS)[number]>(produit.photoCoupe || points.length ? "En coupe" : "Fiche technique");
  useEffect(() => {
    const echap = (e: KeyboardEvent) => e.key === "Escape" && onFermer();
    document.addEventListener("keydown", echap);
    return () => document.removeEventListener("keydown", echap);
  }, [onFermer]);

  const epeda = produit.marque.toLowerCase() === "epeda";

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center" role="dialog" aria-modal="true" aria-label={`Fiche complète : ${produit.nom}`}>
      <button aria-label="Fermer la fiche" onClick={onFermer} className="absolute inset-0 bg-navy/40" />
      <div className="adl-monte relative flex max-h-[92dvh] w-full max-w-xl flex-col rounded-t-[20px] bg-ivory">
        <div className="flex items-center justify-between px-5 pb-2 pt-4">
          <div>
            <p className="text-[11px] font-medium tracking-[0.18em] text-gold-deep">FICHE COMPLÈTE</p>
            <p className="font-serif text-[32px] leading-none text-navy">{produit.nom}</p>
          </div>
          <button onClick={onFermer} aria-label="Fermer" className="flex size-11 items-center justify-center rounded-full border border-linen bg-white">
            <X className="size-4 text-navy" />
          </button>
        </div>
        <div className="flex gap-1 px-5" role="tablist">
          {ONGLETS.map((o) => (
            <button
              key={o}
              role="tab"
              aria-selected={onglet === o}
              onClick={() => setOnglet(o)}
              className={cn(
                "min-h-11 flex-1 rounded-full text-sm",
                onglet === o ? "bg-navy text-ivory" : "border border-linen bg-white text-navy"
              )}
            >
              {o}
            </button>
          ))}
        </div>
        <div className="flex-1 overflow-y-auto px-5 py-4" role="tabpanel">
          {comparaison && (comparaison.plus.length > 0 || comparaison.moins.length > 0) && (
            <div className="mb-4 rounded-2xl border border-gold bg-white p-4">
              <p className="text-[11px] font-medium tracking-[0.18em] text-gold-deep">PAR RAPPORT AU CHOIX D&apos;ANNE</p>
              <div className="mt-2 grid gap-3 sm:grid-cols-2">
                {comparaison.plus.length > 0 && (
                  <div>
                    <p className="text-sm font-medium text-navy">En plus</p>
                    <ul className="m-0 list-disc pl-4 text-sm text-graphite">
                      {comparaison.plus.map((x) => (
                        <li key={x}>{x}</li>
                      ))}
                    </ul>
                  </div>
                )}
                {comparaison.moins.length > 0 && (
                  <div>
                    <p className="text-sm font-medium text-navy">En moins</p>
                    <ul className="m-0 list-disc pl-4 text-sm text-graphite">
                      {comparaison.moins.map((x) => (
                        <li key={x}>{x}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          )}
          {onglet === "En coupe" && (
            <div className="flex flex-col gap-4">
              {produit.photoCoupe && (
                <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-white">
                  <Image src={produit.photoCoupe} alt={`${produit.nom} en coupe`} fill sizes="(max-width: 640px) 90vw, 560px" unoptimized className="object-contain" />
                </div>
              )}
              {points.length > 0 && (
                <ol className="flex flex-col gap-2">
                  {points.map((p, i) => (
                    <li key={p} className="flex gap-3 text-[15px] text-navy">
                      <span className="font-serif text-[24px] leading-none text-gold-deep">{i + 1}</span>
                      <span className="pt-0.5">{p}</span>
                    </li>
                  ))}
                </ol>
              )}
              {!produit.photoCoupe && !points.length && <p className="text-sm text-graphite">Vue en coupe à venir pour ce modèle.</p>}
            </div>
          )}
          {onglet === "Fiche technique" && (
            <FicheTechnique produit={produit} />
          )}
          {onglet === "Garanties" && (
            <div className="flex flex-col gap-3 text-[15px] text-navy">
              {epeda ? (
                <>
                  <p>
                    <span className="font-serif text-[28px]">7 ans</span> de garantie pour le matelas seul,{" "}
                    <span className="font-serif text-[28px]">10 ans</span> avec le sommier assorti.
                  </p>
                  <p>
                    <span className="font-serif text-[28px]">100 nuits</span> pour l&apos;adopter : s&apos;il ne vous convient pas,
                    j&apos;organise l&apos;échange.
                  </p>
                  {produit.fabriqueEnFrance && <p>Fabriqué à Criquebeuf-sur-Seine, en Normandie.</p>}
                  <p className="text-sm text-graphite">OEKO-TEX Standard 100, sans traitement biocide (catalogue Epeda 2025).</p>
                </>
              ) : (
                <p className="text-sm text-graphite">Les garanties de ce fabricant vous seront précisées par Anne.</p>
              )}
            </div>
          )}
        </div>
        <div className="flex items-center justify-between gap-4 border-t border-linen bg-white px-5 py-4">
          {produit.prix !== null && (
            <PrixAnne prix={produit.prix} prixConseille={produit.prixConseille} marque={produit.marque} taille="encart" />
          )}
          {onChoisir && (
            <button onClick={onChoisir} className="min-h-11 flex-1 rounded-full bg-navy px-6 text-sm font-medium text-ivory sm:flex-none">
              C&apos;est celui-là
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
