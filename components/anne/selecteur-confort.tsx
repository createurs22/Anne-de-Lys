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
  void sensations;
  const c = CONFORTS[pos - 1];
  const changer = (n: number) => active && setPos(Math.min(7, Math.max(1, n)));
  const voisines = [pos - 1, pos + 1].filter((n) => n >= 1 && n <= 7);
  return (
    <div className="adl-entree ml-9 flex flex-col gap-4 rounded-[18px] border border-linen bg-white p-4">
      <p className="text-[15px] text-navy">Je pense à celui-ci. Un peu plus ferme, ou un peu plus doux ?</p>
      <div className="flex justify-between text-xs text-graphite">
        <span>Plus ferme</span>
        <span>Plus doux</span>
      </div>
      <div
        role="slider"
        tabIndex={active ? 0 : -1}
        aria-label="Votre confort"
        aria-valuemin={1}
        aria-valuemax={7}
        aria-valuenow={pos}
        aria-valuetext={c.retient}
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
                  "block rounded-full motion-safe:transition-all motion-safe:duration-200",
                  i + 1 === pos ? "size-6 bg-navy ring-2 ring-gold ring-offset-2" : "size-2.5 bg-linen"
                )}
              />
            </button>
          ))}
        </div>
      </div>
      <p key={pos} className="adl-fondu-court min-h-[48px] text-[15px] text-navy">
        {c.sensation}
      </p>
      {active && (
        <>
          {/* Les deux voisines, toujours montrées avant de valider ; aussi la version sans glisser (boutons radio). */}
          <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Choisir sans glisser">
            {voisines.map((n) => (
              <button
                key={n}
                role="radio"
                aria-checked={false}
                onClick={() => changer(n)}
                className={cn("flex min-h-11 flex-col gap-1 rounded-2xl border border-linen bg-white p-3 text-left", n > pos && voisines.length === 1 && "col-start-2")}
              >
                <span className="text-xs font-medium text-navy">{n < pos ? "← Un peu plus ferme" : "Un peu plus doux →"}</span>
                <span className="text-xs text-graphite">{CONFORTS[n - 1].sensation}</span>
              </button>
            ))}
          </div>
          {tout ? (
            <div className="flex flex-col gap-2" role="radiogroup" aria-label="Les 7 conforts">
              {CONFORTS.map((x, i) => (
                <button
                  key={x.nom}
                  role="radio"
                  aria-checked={i + 1 === pos}
                  onClick={() => changer(i + 1)}
                  className={cn("min-h-11 rounded-2xl border px-3 py-2 text-left text-sm", i + 1 === pos ? "border-navy bg-navy text-ivory" : "border-linen bg-white text-navy")}
                >
                  {x.sensation}
                </button>
              ))}
            </div>
          ) : (
            <button onClick={() => setTout(true)} className="min-h-11 self-start text-sm text-gold-deep underline underline-offset-4">
              Voir les 7 conforts
            </button>
          )}
          <button
            onClick={() => onValider(`C'est ce que je cherche : ${c.retient}.`)}
            className="min-h-12 w-full rounded-full bg-navy px-6 text-[15px] font-medium text-ivory"
          >
            C&apos;est ce que je cherche
          </button>
        </>
      )}
      {!active && <p className="text-xs text-graphite">Anne retient : {c.retient}</p>}
    </div>
  );
}
