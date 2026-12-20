"use client";

// La révélation s'ouvre sur la fiche complète (prompt CTO du 19/12/2026, 1 h 25, section 2) :
// le lever de rideau, avec un trait d'or qui fait une seule fois le tour de la carte, puis, dans l'ordre :
// la photo, « Epeda · Collection » au-dessus du nom, le prix d'Anne, « Pourquoi lui, pour vous », la coupe,
// la fiche technique et les garanties. Plus de bouton « Voir la fiche ». Rien n'arrive tant que le client
// n'a pas atteint le bas de la fiche (onBas).
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { avecArticle, cm, dimensionLisible, phraseGarnissage, type VueProduit } from "@/lib/vue-produit";
import { accueilDe } from "@/lib/accueil";
import type { Raison } from "@/lib/recommandation";
import { PhotoProduit } from "@/components/anne/carte-produit";
import { PrixAnne } from "@/components/anne/prix-anne";
import { FicheTechnique } from "@/components/anne/reco/fiche-complete";
import { SchemaCoupe } from "./schemas";

// Icônes au trait (garanties) : un matelas, puis un matelas sur son sommier.
export function IconeMatelas() {
  return (
    <svg aria-hidden viewBox="0 0 48 24" className="h-6 w-12" fill="none" stroke="#162442" strokeWidth="1.5" strokeLinejoin="round">
      <rect x="2" y="7" width="44" height="10" rx="3" />
      <path d="M8 7v10M40 7v10" stroke="#A68234" />
    </svg>
  );
}
export function IconeEnsemble() {
  return (
    <svg aria-hidden viewBox="0 0 48 24" className="h-6 w-12" fill="none" stroke="#162442" strokeWidth="1.5" strokeLinejoin="round">
      <rect x="2" y="3" width="44" height="8" rx="3" />
      <rect x="4" y="11" width="40" height="7" rx="1.5" stroke="#A68234" />
      <path d="M8 18v4M40 18v4" />
    </svg>
  );
}

function Titre({ children }: { children: React.ReactNode }) {
  return <p className="text-[11px] font-medium tracking-[0.18em] text-gold-deep">{children}</p>;
}

export function FicheRevelee({
  p,
  pourquoi = [],
  zones,
  anime,
  onBas,
}: {
  p: VueProduit;
  pourquoi?: Raison[];
  zones?: number;
  anime: boolean;
  onBas: () => void;
}) {
  const [passe, setPasse] = useState(!anime);
  const basRef = useRef<HTMLDivElement>(null);
  const texte = (i: number) => ({ animationDelay: `${1600 + i * 80}ms` });
  const epeda = p.marque.toLowerCase() === "epeda";

  // Le bas de la fiche atteint (le client a fait défiler) : la suite peut arriver.
  useEffect(() => {
    const el = basRef.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      (entrees) => {
        if (entrees.some((e) => e.isIntersecting)) {
          onBas();
          obs.disconnect();
        }
      },
      { threshold: 1 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [onBas]);

  return (
    <div
      className={"adl-rideau relative overflow-hidden rounded-[20px] border border-linen bg-white text-navy" + (passe ? " adl-sans-anim" : "")}
      onClick={() => setPasse(true)}
    >
      <span aria-hidden className="adl-filet-ferme pointer-events-none absolute inset-0 z-10 rounded-[20px] border border-gold" />
      <svg className="adl-trace pointer-events-none absolute inset-0 z-10 h-full w-full overflow-visible" aria-hidden>
        <rect
          x="0.75"
          y="0.75"
          rx="19.5"
          fill="none"
          stroke="#A68234"
          strokeWidth="1.5"
          pathLength={1000}
          strokeDasharray="120 880"
          className="adl-trace-trait"
          style={{ width: "calc(100% - 1.5px)", height: "calc(100% - 1.5px)" }}
        />
      </svg>

      <div className="md:grid md:grid-cols-2 md:items-center">
        {p.photo ? (
          <div className="relative m-2 overflow-hidden rounded-2xl bg-ivory md:m-3">
            <PhotoProduit produit={p} ambiance className="aspect-[4/3]" />
            <span aria-hidden className="adl-voile adl-voile-g absolute inset-y-0 left-0 w-1/2 bg-navy" />
            <span aria-hidden className="adl-voile adl-voile-d absolute inset-y-0 right-0 w-1/2 bg-navy" />
          </div>
        ) : null}
        <div className="flex flex-col gap-1 px-5 pb-2 pt-3 md:py-6">
          <p className="adl-rideau-texte text-[11px] font-medium tracking-[0.18em] text-gold-deep" style={texte(0)}>
            LE CHOIX D&apos;ANNE
          </p>
          <p className="adl-rideau-texte flex items-center gap-2 text-xs text-graphite" style={texte(1)}>
            {p.logoMarque && <Image src={p.logoMarque} alt="" width={20} height={20} unoptimized className="size-5 rounded-sm object-contain" />}
            <span>
              <span className="font-medium text-navy">{p.marque}</span> · {p.collection}
            </span>
          </p>
          <p className="adl-rideau-texte font-serif text-[40px] leading-none md:text-[48px]" style={texte(2)}>
            {p.nom}
          </p>
          <p className="adl-rideau-texte text-sm text-graphite" style={texte(2)}>
            {[p.dimension && dimensionLisible(p.dimension), p.epaisseurCm && `${cm(p.epaisseurCm)}`, zones && `${zones} zones`]
              .filter(Boolean)
              .join(" · ")}
          </p>
          {p.prix !== null && (
            <div className="adl-rideau-texte mt-3 border-t border-linen pt-3" style={texte(3)}>
              <PrixAnne prix={p.prix} prixConseille={p.prixConseille} marque={p.marque} taille="carte" />
            </div>
          )}
        </div>
      </div>

      <div className="adl-rideau-texte flex flex-col gap-6 px-5 pb-6 pt-4" style={texte(4)}>
        {pourquoi.length > 0 && (
          <section className="flex flex-col gap-3">
            <Titre>POURQUOI LUI, POUR VOUS</Titre>
            <ul className="m-0 flex list-none flex-col gap-3 p-0">
              {pourquoi.map((r) => (
                <li key={r.vousAvezDit} className="border-l-2 border-gold pl-3">
                  <p className="text-xs text-graphite">Vous avez dit « {r.vousAvezDit.replace(/^«\s*|\s*»$/g, "")} »</p>
                  <p className="text-[15px] text-navy">{r.benefice}</p>
                </li>
              ))}
            </ul>
          </section>
        )}
        <SchemaCoupe
          capitonne={p.capitonne}
          garnissage={phraseGarnissage(p.garnissage)}
          accueil={accueilDe(p.ref)}
          titre={`${avecArticle(p.nom).charAt(0).toUpperCase() + avecArticle(p.nom).slice(1)}, en coupe`}
          vignette={
            p.photo ? (
              <span className="block size-12 shrink-0 overflow-hidden rounded-xl bg-ivory">
                <PhotoProduit produit={p} className="size-12" sizes="48px" />
              </span>
            ) : undefined
          }
        />
        <section className="flex flex-col gap-3">
          <Titre>FICHE TECHNIQUE</Titre>
          <FicheTechnique produit={p} />
        </section>
        <section className="flex flex-col gap-2">
          <Titre>GARANTIES</Titre>
          {epeda ? (
            <ul className="m-0 grid list-none grid-cols-2 gap-3 p-0">
              <li className="flex flex-col items-start gap-2 rounded-2xl border border-linen p-3">
                <IconeMatelas />
                <span className="font-serif text-[28px] leading-none text-navy">7 ans</span>
                <span className="text-sm text-graphite">pour le matelas seul</span>
              </li>
              <li className="flex flex-col items-start gap-2 rounded-2xl border border-linen p-3">
                <IconeEnsemble />
                <span className="font-serif text-[28px] leading-none text-navy">10 ans</span>
                <span className="text-sm text-graphite">avec le sommier</span>
              </li>
            </ul>
          ) : (
            <p className="text-sm text-graphite">Les garanties de ce fabricant vous seront précisées par Anne.</p>
          )}
        </section>
        <div ref={basRef} aria-hidden className="h-px" />
      </div>
    </div>
  );
}
