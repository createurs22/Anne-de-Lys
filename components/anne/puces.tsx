"use client";

// 2 à 5 réponses toutes prêtes. Elles arrivent une à une (80 ms d'écart) ; au choix,
// les autres s'effacent et la réponse choisie reste marquée.
import { Check, PenLine } from "lucide-react";
import { cn } from "@/lib/utils";

export type Puce = { libelle: string; detail?: string };

// Après la première réponse sur le problème, une seule fois (psychologue, 19/12/2026). Texte pesé : ne pas reformuler.
export const REASSURANCE_EN_LIGNE =
  "Choisir un lit sans l'essayer, ça inquiète, c'est normal. C'est pour ça que je pose ces questions : et après votre commande, je reste là.";

export function Puces({
  question,
  reponses,
  active,
  choisie,
  onChoisir,
  onPreciser,
  libellePreciser = "Autre chose ? Précisez-le à Anne",
  reaction,
  rassurer,
  reponse,
}: {
  reponse?: string; // la réponse d'Anne à la question du client, toujours avant sa question (garde-fou du 21/12/2026)
  question?: string;
  reaction?: string; // Anne réagit à la réponse précédente : même bulle, au-dessus de la question (variante A)
  rassurer?: boolean; // la réassurance sur le choix en ligne, une fois, dans sa propre bulle à filet or
  reponses: Puce[];
  active: boolean;
  choisie?: string;
  onChoisir: (texte: string) => void;
  onPreciser?: () => void;
  libellePreciser?: string;
}) {
  const liste = reponses.filter((r) => r?.libelle).slice(0, 5);
  return (
    <div className="my-1">
      {reponse && (
        <p className="mb-2 rounded-[20px] rounded-tl-md border border-linen bg-white px-4 py-3 text-[15px] leading-relaxed text-navy">{reponse}</p>
      )}
      {reaction && rassurer && (
        <p className="mb-2 rounded-[20px] rounded-tl-md border border-linen bg-white px-4 py-3 text-[15px] leading-relaxed text-navy">
          {reaction}
        </p>
      )}
      {rassurer && (
        <p className="mb-2 rounded-[20px] rounded-tl-md border border-gold bg-white px-4 py-3 text-[15px] leading-relaxed text-navy">
          {REASSURANCE_EN_LIGNE}
        </p>
      )}
      {question && (
        <div className="rounded-[20px] rounded-tl-md border border-linen bg-white px-4 py-3 text-[15px] leading-relaxed text-navy">
          {reaction && !rassurer && <p>{reaction}</p>}
          <p className={reaction && !rassurer ? "mt-1 font-medium" : reaction ? "font-medium" : ""}>{question}</p>
        </div>
      )}
      <div className={cn("grid gap-2 sm:grid-cols-2", question && "mt-2")}>
        {liste.map((r, i) => {
          const estChoisie = choisie === r.libelle;
          return (
            <button
              key={r.libelle}
              disabled={!active}
              onClick={() => onChoisir(r.libelle)}
              style={{ animationDelay: `${i * 80}ms` }}
              className={cn(
                "adl-entree group flex min-h-11 items-center justify-between gap-3 rounded-2xl border px-4 py-2.5 text-left transition-[opacity,border-color,background-color] duration-300",
                active && "border-linen bg-white hover:border-gold",
                !active && estChoisie && "border-navy bg-navy text-ivory",
                !active && !estChoisie && "border-linen bg-white opacity-40"
              )}
            >
              <span>
                <span className={cn("block text-[15px] font-medium", estChoisie && !active ? "text-ivory" : "text-navy")}>
                  {r.libelle}
                </span>
                {r.detail && (
                  <span className={cn("block text-xs", estChoisie && !active ? "text-ivory/75" : "text-muted-foreground")}>
                    {r.detail}
                  </span>
                )}
              </span>
              {estChoisie && !active ? (
                <Check className="size-4 shrink-0 text-gold-light" aria-hidden />
              ) : (
                <span className="size-4 shrink-0 rounded-full border border-linen transition-colors group-hover:border-gold" />
              )}
            </button>
          );
        })}
      </div>
      {active && onPreciser && liste.length > 0 && (
        <button
          onClick={onPreciser}
          className="mt-1 inline-flex min-h-11 items-center gap-1.5 text-sm text-gold-deep underline-offset-4 hover:underline"
        >
          <PenLine className="size-3.5" aria-hidden />
          {libellePreciser}
        </button>
      )}
    </div>
  );
}
