"use client";

// Le moment de la recommandation (maquettes du 18/12/2026, page 2).
// Règle : vite pour les questions, lentement pour la révélation.
// 1. L'analyse  2. La révélation  3. Le trio  4. La fiche complète.
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { type VueProduit } from "@/lib/vue-produit";
import type { Recommandation } from "@/lib/recommandation";
import { CarteProduit, PhotoProduit, sousTitreProduit } from "@/components/anne/carte-produit";
import { EchelleConfort } from "@/components/anne/echelle-confort";
import { Preuves } from "@/components/anne/preuves";
import { FicheComplete } from "./fiche-complete";
import { MarqueProduit } from "@/components/anne/marque-produit";
import { PrixAnne } from "@/components/anne/prix-anne";

const reduit = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function Analyse({ lignes, onFini, onPasser }: { lignes: Recommandation["analyse"]; onFini: () => void; onPasser: () => void }) {
  const [visibles, setVisibles] = useState(reduit() ? lignes.length : 0);
  const [tour, setTour] = useState(0);
  useEffect(() => {
    if (visibles >= lignes.length) return;
    const t = setTimeout(() => setVisibles((v) => v + 1), 750);
    return () => clearTimeout(t);
  }, [visibles, lignes.length, tour]);
  const fini = visibles >= lignes.length;

  return (
    <div className="adl-entree my-2 rounded-[20px] border border-linen bg-white p-5">
      <div className="mb-4 flex items-center justify-between">
        <p className="text-[11px] font-medium tracking-[0.18em] text-gold-deep">JE RELIS VOS RÉPONSES</p>
        {!fini && (
          <button onClick={onPasser} className="min-h-11 text-sm text-gold-deep underline underline-offset-4">
            Passer
          </button>
        )}
      </div>
      <ul className="flex flex-col gap-3" aria-live="polite">
        {lignes.slice(0, visibles).map((l) => (
          <li key={l.dit} className="adl-entree flex flex-col gap-0.5 border-l-0">
            <span className="text-[15px] text-graphite">{l.dit}</span>
            <span className="text-[15px] font-medium text-navy">→ {l.donc}</span>
          </li>
        ))}
      </ul>
      {fini && (
        <div className="adl-entree mt-5 flex flex-col gap-3">
          <p className="font-serif text-[32px] leading-tight text-navy">
            Voici ce que <i>je vous conseille.</i>
          </p>
          <button onClick={onFini} className="min-h-11 rounded-full bg-navy text-sm font-medium text-ivory">
            Le découvrir
          </button>
          <button
            onClick={() => {
              setVisibles(0);
              setTour((t) => t + 1);
            }}
            className="min-h-11 self-center text-sm text-gold-deep underline underline-offset-4"
          >
            Rejouer l&apos;analyse
          </button>
        </div>
      )}
    </div>
  );
}

function Revelation({
  reco,
  active,
  onChoisir,
  onFiche,
  onComparer,
}: {
  reco: Recommandation;
  active: boolean;
  onChoisir: (p: VueProduit) => void;
  onFiche: () => void;
  onComparer?: () => void;
}) {
  const p = reco.choix.produit;
  return (
    <article className="adl-revelation my-2 overflow-hidden rounded-[20px] border border-gold bg-white md:grid md:grid-cols-2">
      {(p.photoAmbiance || p.photo) && <PhotoProduit produit={p} ambiance className="aspect-[4/3] md:aspect-auto md:min-h-full" />}
      <div className="flex flex-col gap-4 p-5">
        <p className="font-serif text-[24px] leading-snug text-navy">
          Voici ce que je vous conseille{reco.prenom ? `, ${reco.prenom}` : ""}.
        </p>
        <div>
          <p className="mb-2 inline-block rounded-full border border-gold px-3 py-1 text-[11px] font-medium tracking-[0.18em] text-gold-deep">
            LE CHOIX D&apos;ANNE
          </p>
          <MarqueProduit produit={p} className="mb-1" />
          <p className="font-serif text-[40px] leading-none text-navy">{p.nom}</p>
          <p className="mt-1 text-sm text-graphite">
            {p.categorie === "matelas" ? "Matelas " : ""}
            {sousTitreProduit(p)}
          </p>
          {p.prix !== null && <PrixAnne prix={p.prix} prixConseille={p.prixConseille} marque={p.marque} taille="carte" className="mt-3" />}
        </div>

        <div className="flex flex-col gap-3">
          <p className="text-[11px] font-medium tracking-[0.18em] text-gold-deep">POURQUOI LUI</p>
          {reco.choix.raisons.map((r) => (
            <div key={r.vousAvezDit}>
              <p className="text-xs text-graphite">Vous avez dit : « {r.vousAvezDit} »</p>
              <p className="text-[15px] text-navy">{r.benefice}</p>
            </div>
          ))}
        </div>

        <div>
          <p className="mb-3 text-[11px] font-medium tracking-[0.18em] text-gold-deep">SON CONFORT</p>
          <EchelleConfort confort={p.confort} />
        </div>
        <Preuves fabriqueEnFrance={p.fabriqueEnFrance} />

        {active && (
          <div className="flex flex-col gap-2">
            <button onClick={() => onChoisir(p)} className="min-h-11 rounded-full bg-navy text-sm font-medium text-ivory">
              C&apos;est celui-là
            </button>
            <button onClick={onFiche} className="min-h-11 rounded-full border border-linen text-sm text-navy hover:border-gold">
              Voir la fiche complète
            </button>
            {onComparer && (
              <button onClick={onComparer} className="min-h-11 text-sm text-gold-deep underline underline-offset-4">
                Comparer avec deux autres lits
              </button>
            )}
          </div>
        )}
      </div>
    </article>
  );
}

function Trio({ reco, active, onChoisir, onFiche }: { reco: Recommandation; active: boolean; onChoisir: (p: VueProduit) => void; onFiche: (p: VueProduit) => void }) {
  const cartes = [
    reco.moinsCher && { role: "Le même confort, moins cher", produit: reco.moinsCher.produit, phrase: reco.moinsCher.phrase, centre: false },
    { role: "Le choix d'Anne", produit: reco.choix.produit, phrase: reco.choix.raisons[0]?.benefice, centre: true },
    reco.plusLoin && { role: "Pour aller plus loin", produit: reco.plusLoin.produit, phrase: reco.plusLoin.phrase, centre: false },
  ].filter((c): c is { role: string; produit: VueProduit; phrase: string; centre: boolean } => !!c);

  return (
    <div className="adl-entree my-2">
      <p className="mb-1 text-[11px] font-medium tracking-[0.18em] text-gold-deep">LE MÊME CONFORT, TROIS FAÇONS</p>
      {reco.choix.produit.confort && <p className="mb-3 font-serif text-[24px] leading-snug text-navy">{reco.choix.produit.confort}</p>}
      <div className="-mx-5 flex snap-x snap-mandatory gap-3 overflow-x-auto px-[12%] pb-2 md:mx-0 md:grid md:grid-cols-3 md:overflow-visible md:px-0">
        {cartes.map((c) => (
          <CarteProduit
            key={c.produit.ref}
            produit={c.produit}
            role={c.role}
            pourquoi={c.phrase}
            miseEnAvant={c.centre}
            className={cn("w-[76%] shrink-0 snap-center md:w-auto", c.centre && "order-none")}
          >
            {active && (
              <div className="mt-3 flex flex-col gap-2">
                <button onClick={() => onChoisir(c.produit)} className={cn("min-h-11 rounded-full text-sm font-medium", c.centre ? "bg-navy text-ivory" : "border border-linen text-navy hover:border-gold")}>
                  C&apos;est celui-là
                </button>
                <button onClick={() => onFiche(c.produit)} className="min-h-11 text-sm text-gold-deep underline underline-offset-4">
                  Voir sa fiche complète
                </button>
              </div>
            )}
          </CarteProduit>
        ))}
      </div>
      {reco.phraseMonteeGamme && <p className="mt-3 text-[15px] leading-relaxed text-graphite">{reco.phraseMonteeGamme}</p>}
    </div>
  );
}

export function PresentationRecommandation({
  reco,
  active,
  onChoisir,
}: {
  reco: Recommandation;
  active: boolean; // dernière intervention d'Anne : on joue l'analyse ; sinon (historique) on montre directement la révélation
  onChoisir: (p: VueProduit) => void;
}) {
  const [etape, setEtape] = useState<"analyse" | "revelation">(active ? "analyse" : "revelation");
  const [trio, setTrio] = useState(false);
  const [fiche, setFiche] = useState<VueProduit | null>(null);
  const aTrio = !!(reco.moinsCher || reco.plusLoin);

  return (
    <div>
      {etape === "analyse" ? (
        <Analyse lignes={reco.analyse} onFini={() => setEtape("revelation")} onPasser={() => setEtape("revelation")} />
      ) : (
        <Revelation
          reco={reco}
          active={active}
          onChoisir={onChoisir}
          onFiche={() => setFiche(reco.choix.produit)}
          onComparer={aTrio && !trio ? () => setTrio(true) : undefined}
        />
      )}
      {trio && <Trio reco={reco} active={active} onChoisir={onChoisir} onFiche={setFiche} />}
      {fiche && (
        <FicheComplete
          produit={fiche}
          points={fiche.ref === reco.choix.produit.ref ? reco.choix.pointsCoupe : []}
          onFermer={() => setFiche(null)}
          onChoisir={
            active
              ? () => {
                  onChoisir(fiche);
                  setFiche(null);
                }
              : undefined
          }
        />
      )}
    </div>
  );
}
