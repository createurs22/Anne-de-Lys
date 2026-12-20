"use client";

// Le dernier mot du client avant la recommandation (prompt CTO du 19/12/2026, 2 h 20 ; maquette « Le parcours
// complet », planche C). Le texte de la carte est construit à partir du profil enregistré, jamais écrit librement
// par le modèle, pour qu'il ne trahisse jamais une réponse.
import { ArrowRight } from "lucide-react";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import type { EtatMonLit } from "@/lib/mon-lit";
import { dimensionLisible } from "@/lib/vue-produit";
import { BulleAnne } from "@/components/anne/bulles";
import { FleurDeLys } from "@/components/anne/prix-anne";

export type CleResume = "probleme" | "dormeurs" | "confort" | "dimension" | "budget";

export const MONTREZ_MOI = "C'est tout, montrez-moi.";

const minuscule = (s: string) => (s ? s.charAt(0).toLowerCase() + s.slice(1) : s);
const sansPoint = (s?: string) => (s ?? "").trim().replace(/[.\s]+$/, "");

function lignes(profil: EtatMonLit["profil"]) {
  const deux = /deux|couple|conjoint/i.test(profil.dormeurs ?? "");
  const budget = sansPoint(profil.budget);
  return [
    { cle: "probleme" as const, libelle: "Ce qui vous gêne", valeur: minuscule(sansPoint(profil.probleme)) },
    { cle: "dormeurs" as const, libelle: "Pour", valeur: profil.dormeurs ? (deux ? "vous deux" : /seul/i.test(profil.dormeurs) ? "vous" : minuscule(sansPoint(profil.dormeurs))) : "" },
    { cle: "confort" as const, libelle: "Accueil", valeur: minuscule(sansPoint(profil.confort)) },
    { cle: "dimension" as const, libelle: "Dimension", valeur: profil.dimension ? dimensionLisible(profil.dimension.replace(/\s/g, "").replace(/×/g, "x")) : "" },
    {
      cle: "budget" as const,
      libelle: profil.budgetPour === "matelas" ? "Budget pour votre matelas" : "Budget",
      valeur: /^\d/.test(budget) ? `de ${budget}` : minuscule(budget),
    },
  ].filter((l) => l.valeur);
}

export function CarteRetiens({
  profil,
  corrige,
  correction,
  onCorriger,
}: {
  profil: EtatMonLit["profil"];
  corrige?: CleResume;
  correction: boolean;
  onCorriger?: (libelle: string) => void;
}) {
  const [corriger, setCorriger] = useState(false);
  const ls = lignes(profil);
  return (
    <div className="adl-entree ml-9 rounded-[18px] border border-gold bg-white px-4 py-3">
      <div className="flex items-center justify-between gap-3">
        <p className="flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-[0.18em] text-gold-deep">
          <FleurDeLys className="size-3" />
          Ce que je retiens
        </p>
        {onCorriger && correction && (
          <button onClick={() => setCorriger((c) => !c)} className="min-h-11 text-sm text-gold-deep underline underline-offset-4">
            {corriger ? "Annuler" : "Corriger"}
          </button>
        )}
      </div>
      {corriger && <p className="text-xs text-graphite">Touchez la ligne à corriger.</p>}
      <ul className="m-0 list-none divide-y divide-linen p-0">
        {ls.map((l) => {
          const contenu = (
            <>
              <span className="flex items-center gap-2 text-xs text-graphite">
                {l.libelle}
                {corrige === l.cle && <span className="text-[9px] font-medium uppercase tracking-[0.18em] text-gold-deep">corrigé</span>}
              </span>
              <span className="block text-base text-navy">
                <span className="sr-only">{l.libelle} : </span>
                {l.valeur}
              </span>
            </>
          );
          return (
            <li key={l.cle} className={cn("py-2", corrige === l.cle && "-ml-4 border-l-2 border-l-gold pl-[14px]")}>
              {corriger && onCorriger ? (
                <button onClick={() => onCorriger(l.libelle)} className="w-full min-h-11 text-left">
                  {contenu}
                </button>
              ) : (
                contenu
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function DernierMot({
  profil,
  corrige,
  active,
  onChoisir,
  onAutre,
}: {
  profil: EtatMonLit["profil"];
  corrige?: CleResume;
  active: boolean;
  onChoisir: (texte: string) => void;
  onAutre: () => void;
}) {
  // On retire un bouton quand le client en a déjà parlé.
  const pilules = [
    !profil.acces && "L'accès est difficile (étage, escalier)",
    !profil.encastrable && "Mon lit est encastrable",
    /deux|couple|conjoint/i.test(profil.dormeurs ?? "") && "On n'est pas d'accord sur le confort",
  ].filter((x): x is string => !!x);
  return (
    <div className="flex flex-col gap-3">
      {!corrige && (
        <div aria-hidden className="my-2 flex items-center gap-3">
          <span className="h-px flex-1 bg-linen" />
          <span className="text-[10px] font-medium tracking-[0.18em] text-gold-deep">FIN DES QUESTIONS</span>
          <span className="h-px flex-1 bg-linen" />
        </div>
      )}
      {!corrige && <BulleAnne>Voici ce que je retiens.</BulleAnne>}
      <CarteRetiens profil={profil} corrige={corrige} correction={active} onCorriger={(l) => onChoisir(`Je voudrais corriger : ${l}.`)} />
      <BulleAnne>
        {corrige
          ? "Autre chose avant que je vous présente votre lit ?"
          : "Avant que je vous présente votre lit, y a-t-il autre chose d'important pour vous ?"}
      </BulleAnne>
      {active ? (
        <div className="ml-12 -mt-1 flex flex-col gap-2">
          <button
            onClick={() => onChoisir(MONTREZ_MOI)}
            className="flex h-[52px] w-full items-center justify-center gap-2 rounded-full bg-navy px-6 text-[15px] font-medium text-ivory"
          >
            C&apos;est tout, montrez-moi <ArrowRight className="size-4" aria-hidden />
          </button>
          <div className="flex flex-wrap gap-2">
            {pilules.map((p) => (
              <button key={p} onClick={() => onChoisir(p)} className="min-h-11 rounded-full border border-linen bg-white px-4 text-sm text-navy">
                {p}
              </button>
            ))}
            <button onClick={onAutre} className="min-h-11 rounded-full border border-linen bg-white px-4 text-sm text-navy">
              Autre chose…
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

// « Je cherche votre lit » (19/12/2026) : le texte s'écrit lettre à lettre (55 ms), puis trois points or respirent
// trois fois. Variante B (un filet or qui se trace, puis les mots du client) prévue derrière un réglage, éteinte.
export const VARIANTE_RECHERCHE: "A" | "B" = "A";
const PHRASE = "Je cherche votre lit";

export function JeCherche({ motsClient }: { motsClient?: string }) {
  const [sansAnim] = useState(() => !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);
  const [n, setN] = useState(sansAnim ? PHRASE.length : 0);
  useEffect(() => {
    if (sansAnim) return;
    const t = setInterval(() => setN((x) => (x >= PHRASE.length ? (clearInterval(t), x) : x + 1)), 55);
    return () => clearInterval(t);
  }, [sansAnim]);
  if (VARIANTE_RECHERCHE === "B")
    return (
      <div className="adl-entree my-4 flex flex-col items-center gap-3" role="status">
        <span aria-hidden className="adl-trace-filet h-px w-24 bg-gold" />
        {motsClient && <p className="text-center text-sm text-graphite">{motsClient}</p>}
      </div>
    );
  const ecrit = PHRASE.slice(0, n);
  return (
    <div className={sansAnim ? "adl-entree my-4 flex flex-col items-center gap-3" : "my-4 flex flex-col items-center gap-3"} role="status" aria-label="Je cherche votre lit">
      <span aria-hidden className="h-px w-10 bg-gold" />
      <p aria-hidden className="min-h-[28px] font-serif text-[28px] leading-none text-navy">
        {ecrit.slice(0, 11)}
        <i>{ecrit.slice(11)}</i>
        {n >= PHRASE.length && (
          <span className="ml-1 inline-flex gap-1 align-middle">
            {[0, 1, 2].map((i) => (
              <span key={i} className="adl-respire-point inline-block size-1.5 rounded-full bg-gold" style={{ animationDelay: `${i * 160}ms` }} />
            ))}
          </span>
        )}
      </p>
    </div>
  );
}
