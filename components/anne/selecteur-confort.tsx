"use client";

// Le sélecteur des conforts (prompt CTO complet du 19/12/2026, 1.3) : quand le client ne sait pas quel confort il aime.
// Une barre de « Très ferme » à « Ultra-moelleux », 7 positions (échelle du Cerveau, section 2), un curseur rond bleu nuit,
// la position choisie marquée d'un filet or, le nom du confort et sa sensation dessous (fondu de 200 ms).
// Accessible : toucher une position, ou flèches du clavier (role slider). Version sans glisser : 3 boutons + « Plus de choix ».
import { useState } from "react";
import { cn } from "@/lib/utils";
import { CONFORTS } from "@/lib/confort";

export function SelecteurConfort({
  proposition,
  sensations,
  active,
  onValider,
}: {
  proposition: number;
  sensations: number[];
  active: boolean;
  onValider: (texte: string) => void;
}) {
  const [pos, setPos] = useState(Math.min(7, Math.max(1, proposition)));
  const [tout, setTout] = useState(false);
  const c = CONFORTS[pos - 1];
  const changer = (n: number) => active && setPos(Math.min(7, Math.max(1, n)));
  return (
    <div className="adl-entree ml-9 flex flex-col gap-4 rounded-[18px] border border-linen bg-white p-4">
      <div className="flex justify-between text-xs text-graphite">
        <span>Très ferme</span>
        <span>Ultra-moelleux</span>
      </div>
      <div
        role="slider"
        tabIndex={active ? 0 : -1}
        aria-label="Votre confort"
        aria-valuemin={1}
        aria-valuemax={7}
        aria-valuenow={pos}
        aria-valuetext={c.nom}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight" || e.key === "ArrowUp") changer(pos + 1);
          if (e.key === "ArrowLeft" || e.key === "ArrowDown") changer(pos - 1);
        }}
        className="relative flex h-11 items-center outline-none focus-visible:ring-2 focus-visible:ring-navy focus-visible:ring-offset-2"
      >
        <span aria-hidden className="absolute inset-x-[22px] h-px bg-linen" />
        <div className="relative flex w-full justify-between">
          {CONFORTS.map((x, i) => (
            <button
              key={x.nom}
              tabIndex={-1}
              aria-hidden
              disabled={!active}
              onClick={() => changer(i + 1)}
              className="flex size-11 items-center justify-center"
            >
              <span
                className={cn(
                  "block rounded-full transition-all duration-200",
                  i + 1 === pos ? "size-6 bg-navy ring-2 ring-gold ring-offset-2" : "size-2.5 bg-linen"
                )}
              />
            </button>
          ))}
        </div>
      </div>
      <div key={pos} className="adl-fondu-court min-h-[72px]">
        <p className="text-[15px] font-medium text-navy">{c.nom}</p>
        <p className="mt-1 text-sm text-graphite">{c.sensation}</p>
      </div>
      {active && (
        <>
          <div className="flex flex-wrap gap-2" aria-label="Choisir sans glisser">
            {(tout ? CONFORTS.map((_, i) => i + 1) : sensations).map((n) => (
              <button
                key={n}
                onClick={() => changer(n)}
                aria-pressed={n === pos}
                className={cn(
                  "min-h-11 rounded-full border px-4 text-sm",
                  n === pos ? "border-navy bg-navy text-ivory" : "border-linen bg-white text-navy"
                )}
              >
                {CONFORTS[n - 1].nom}
              </button>
            ))}
            {!tout && (
              <button onClick={() => setTout(true)} className="min-h-11 text-sm text-gold-deep underline underline-offset-4">
                Plus de choix
              </button>
            )}
          </div>
          <button
            onClick={() => onValider(`C'est ça : ${c.nom.charAt(0).toLowerCase() + c.nom.slice(1)}.`)}
            className="min-h-12 w-full rounded-full bg-navy px-6 text-[15px] font-medium text-ivory"
          >
            C&apos;est ça
          </button>
        </>
      )}
    </div>
  );
}
