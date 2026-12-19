"use client";

// Juste avant le paiement (prompt CTO du 19/12/2026, 1 h 25, section 6), dans l'ordre :
// 1. la phrase d'Anne sur la négociation, une seule fois dans tout le parcours ;
// 2. le récapitulatif ligne par ligne (prix d'Anne et prix conseillé, « prix Epeda » pour les pieds, cadeaux) et le total ;
// 3. le bloc bleu nuit, le seul du parcours ;
// 4. les deux envois ;
// 5. le bouton « Passer au paiement ».
import { ArrowLeft } from "lucide-react";
import { useState } from "react";
import { dimensionLisible, euros } from "@/lib/vue-produit";
import { estPiste, totalConseilleMonLit, totalMonLit, type EtatMonLit } from "@/lib/mon-lit";
import { BulleAnne } from "@/components/anne/bulles";
import { PrixAnne } from "@/components/anne/prix-anne";
import { Reassurance } from "@/components/anne/deballe/deballe";
import type { VueProduit } from "@/lib/vue-produit";

export function AvantPaiement({
  etat,
  matelas,
  onRetour,
  garder,
}: {
  etat: EtatMonLit;
  matelas: VueProduit;
  onRetour: () => void;
  garder: React.ReactNode; // « Je vous garde votre lit ? », en attendant le paiement en ligne
}) {
  const [paiement, setPaiement] = useState(false);
  const lignes = etat.lignes.filter((l) => !estPiste(l));
  const total = totalMonLit(etat);
  const conseille = totalConseilleMonLit(etat);
  const protection = lignes.find((l) => l.envoi === 1);
  const complet = lignes.some((l) => l.categorie === "sommier") && lignes.some((l) => l.categorie === "tete_de_lit");

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="mx-auto flex w-full max-w-2xl flex-col gap-5 px-5 pb-10 pt-5 md:px-8">
        <button onClick={onRetour} className="flex min-h-11 items-center gap-2 self-start text-sm text-gold-deep">
          <ArrowLeft className="size-4" aria-hidden /> Modifier mon lit
        </button>
        <h2 className="font-serif text-[36px] leading-none text-navy">
          Votre lit, <i>complet</i>
        </h2>

        {conseille && conseille > total && (
          <BulleAnne>
            J&apos;ai négocié nos prix directement avec les fabricants. Votre lit {complet ? "complet " : ""}vous revient à{" "}
            {euros(total)}, au lieu des {euros(conseille)} conseillés par Epeda.
          </BulleAnne>
        )}

        <ul className="m-0 flex list-none flex-col divide-y divide-linen rounded-[20px] border border-linen bg-white p-0 px-4">
          {lignes.map((l) => (
            <li key={l.ref} className="flex items-start justify-between gap-4 py-3">
              <div className="min-w-0">
                <p className="text-[15px] text-navy">
                  {(l.quantite ?? 1) > 1 ? `${l.quantite} × ` : ""}
                  {l.nom}
                </p>
                {l.dimension && l.categorie !== "service" && <p className="text-xs text-graphite">{dimensionLisible(l.dimension)}</p>}
              </div>
              <div className="shrink-0 text-right">
                {l.offertAuLieuDe !== undefined ? (
                  <>
                    <p className="text-sm font-medium text-navy">{l.categorie === "service" ? "Offerte" : "Offert"}</p>
                    <p className="text-xs text-graphite">au lieu de {euros(l.offertAuLieuDe)}</p>
                  </>
                ) : l.prixConseille ? (
                  <>
                    <p className="text-sm font-medium text-navy">{euros(l.prixUnitaire * (l.quantite ?? 1))}</p>
                    <p className="text-xs text-graphite">conseillé {euros(l.prixConseille * (l.quantite ?? 1))}</p>
                  </>
                ) : (
                  <>
                    <p className="text-sm font-medium text-navy">{euros(l.prixUnitaire * (l.quantite ?? 1))}</p>
                    {l.categorie === "pieds" && <p className="text-xs text-graphite">prix Epeda</p>}
                  </>
                )}
              </div>
            </li>
          ))}
          <li className="py-4">
            <PrixAnne prix={total} prixConseille={conseille} taille="total" mention="Total TTC, éco-participation incluse" />
          </li>
        </ul>

        <Reassurance p={matelas} />

        {protection && (
          <>
            <BulleAnne>Votre protège-matelas arrive d&apos;abord, votre lit ensuite. Je vous préviens à chaque étape.</BulleAnne>
            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-2xl border border-linen bg-white p-3">
                <p className="text-[10px] font-medium tracking-[0.16em] text-gold-deep">ENVOI 1</p>
                <p className="text-sm text-navy">Protège-matelas</p>
              </div>
              <div className="rounded-2xl border border-linen bg-white p-3">
                <p className="text-[10px] font-medium tracking-[0.16em] text-gold-deep">ENVOI 2</p>
                <p className="text-sm text-navy">Votre lit</p>
              </div>
            </div>
          </>
        )}

        <button onClick={() => setPaiement(true)} className="min-h-12 w-full rounded-full bg-navy px-6 text-[15px] font-medium text-ivory">
          Passer au paiement · {euros(total)}
        </button>
        {paiement && (
          <div className="adl-entree flex flex-col gap-3">
            <BulleAnne>Le paiement en ligne arrive très bientôt. En attendant, je vous garde votre lit : vous le retrouverez tel quel.</BulleAnne>
            {garder}
          </div>
        )}
      </div>
    </div>
  );
}
