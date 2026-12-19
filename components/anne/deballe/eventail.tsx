"use client";

// Le choix du matelas en éventail (prompt CTO du 19/12/2026, 1 h 25, section 3), d'après le Card Fan Carousel
// de 21st.dev, adapté : transitions CSS, pas de GSAP, aucun effet au survol, pas de rebond.
// Au centre le choix d'Anne (filet or 2 px, « Le choix d'Anne »), d'un côté « Le même confort, moins cher »,
// de l'autre « Si vous voulez vous faire plaisir ». Toucher une carte (ou glisser) la fait venir au centre.
// Le matelas n'entre dans « Mon lit » qu'au toucher de « C'est celui-là ».
import { Check } from "lucide-react";
import { useRef, useState } from "react";
import { avecArticle, euros, type VueProduit, cm } from "@/lib/vue-produit";
import type { Deballe } from "@/lib/recommandation";
import { PhotoProduit } from "@/components/anne/carte-produit";
import { MarqueProduit } from "@/components/anne/marque-produit";
import { PrixAnne } from "@/components/anne/prix-anne";
import { cn } from "@/lib/utils";
import { comparer } from "@/lib/gamme";
import { FicheComplete } from "@/components/anne/reco/fiche-complete";

type Carte = {
  p: VueProduit;
  role: "moinsCher" | "choix" | "montee";
  zones?: number;
};

const ETIQUETTE: Record<Carte["role"], string> = {
  moinsCher: "LE MÊME CONFORT, MOINS CHER",
  choix: "LE CHOIX D'ANNE",
  montee: "SI VOUS VOULEZ VOUS FAIRE PLAISIR",
};

const majuscule = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const sansPoint = (s?: string) => (s ?? "").trim().replace(/[.\s]+$/, "");

// Ce que la carte du centre apporte de plus ou de moins que le choix d'Anne.
function phraseCentre(c: Carte, d: Deballe, autre: boolean) {
  const nom = majuscule(avecArticle(c.p.nom));
  if (c.role === "choix")
    return `${nom} : celui qui répond à tout ce que vous m'avez dit.`;
  const ecart =
    c.p.prix !== null && d.produit.prix !== null
      ? Math.abs(c.p.prix - d.produit.prix)
      : null;
  const diff = sansPoint(
    c.role === "montee" ? (autre ? d.differencesAutre : d.differences) : d.differencesMoinsCher,
  );
  const montant = ecart
    ? ` ${euros(ecart)} de ${c.role === "montee" ? "plus" : "moins"}.`
    : "";
  return `${nom}${diff ? ` : ${diff}.` : "."}${montant}`;
}

export function Eventail({
  d,
  choisi,
  onChoisir,
}: {
  d: Deballe;
  choisi: string | null;
  onChoisir: (p: VueProduit) => void;
}) {
  // « Voir un autre confort » remplace la carte du dessus par la deuxième montée en gamme pertinente (toujours 3 cartes).
  const [autre, setAutre] = useState(false);
  const [fiche, setFiche] = useState<VueProduit | null>(null);
  const dessus = autre && d.monteeAutre ? d.monteeAutre : d.montee;
  const zonesDessus = autre && d.monteeAutre ? d.zones.monteeAutre : d.zones.montee;
  const cartes: Carte[] = [
    ...(d.moinsCher
      ? [
          {
            p: d.moinsCher,
            role: "moinsCher" as const,
            zones: d.zones.moinsCher,
          },
        ]
      : []),
    { p: d.produit, role: "choix" as const, zones: d.zones.produit },
    ...(dessus ? [{ p: dessus, role: "montee" as const, zones: zonesDessus }] : []),
  ];
  const [centre, setCentre] = useState(
    cartes.findIndex((c) => c.role === "choix"),
  );
  const depart = useRef<number | null>(null);
  const aGlisse = useRef(false);
  const c = cartes[centre];

  const glisser = (fin: number) => {
    if (depart.current === null) return;
    const dx = fin - depart.current;
    depart.current = null;
    if (Math.abs(dx) < 40) return;
    aGlisse.current = true; // le toucher qui a glissé ne compte pas comme un toucher sur une carte
    setCentre((i) =>
      Math.min(cartes.length - 1, Math.max(0, i + (dx < 0 ? 1 : -1))),
    );
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Les cartes de côté doivent se voir (test du 19/12/2026, 18 h) */}
      <div className="flex justify-between text-xs text-graphite" aria-hidden>
        <span>{cartes.some((x) => x.role === "moinsCher") ? "← Moins cher" : ""}</span>
        <span>{cartes.some((x) => x.role === "montee") ? "Plus de confort →" : ""}</span>
      </div>
      <div className="-mx-5 -mt-2 overflow-x-clip py-2 md:mx-0">
        <div
          className="relative mx-auto h-[450px] w-full max-w-[360px] -translate-x-4 touch-pan-y select-none md:translate-x-0"
          onPointerDown={(e) => (depart.current = e.clientX)}
          onPointerUp={(e) => glisser(e.clientX)}
          onPointerCancel={() => (depart.current = null)}
          role="group"
          aria-label="Trois matelas à comparer"
        >
          {cartes.map((carte, i) => {
            const k = i - centre;
            const auCentre = k === 0;
            return (
              <div
                key={carte.p.ref}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && !auCentre && setCentre(i)}
                onClick={() => {
                  if (aGlisse.current) return void (aGlisse.current = false);
                  if (!auCentre) setCentre(i);
                }}
                aria-current={auCentre}
                aria-label={
                  auCentre
                    ? `${carte.p.nom}, au centre`
                    : `Mettre ${avecArticle(carte.p.nom)} au centre`
                }
                className={cn(
                  "adl-carte-eventail absolute left-1/2 top-0 flex w-[220px] -ml-[110px] flex-col overflow-hidden rounded-[20px] bg-white text-left",
                  // Le choix d'Anne garde toujours son liseré or ; la sélection du client est un liseré bleu nuit
                  // avec une coche pleine : sur le choix d'Anne, le bleu se pose juste à l'intérieur de l'or (19/12/2026, 23 h 30).
                  carte.role === "choix" ? "border-2 border-gold" : "border border-linen",
                  auCentre && carte.role !== "choix" && "border-2 border-navy",
                )}
                style={{
                  transform: `translateX(${k * 104}px) translateY(${auCentre ? 0 : 14}px) rotate(${k * 6}deg) scale(${auCentre ? 1 : 0.88})`,
                  zIndex: auCentre ? 3 : 2 - Math.abs(k),
                }}
              >
                {auCentre && carte.role === "choix" && (
                  <span aria-hidden className="pointer-events-none absolute inset-0 z-20 rounded-[18px] ring-2 ring-inset ring-navy" />
                )}
                <span
                  aria-hidden
                  className={cn(
                    "absolute right-3 top-3 z-10 flex size-7 items-center justify-center rounded-full border",
                    auCentre ? "border-navy bg-navy text-ivory" : "border-[#CFCAC0] bg-white",
                  )}
                >
                  {auCentre && <Check className="size-4" strokeWidth={3} />}
                </span>
                {carte.p.photo ? (
                  <PhotoProduit
                    produit={carte.p}
                    className="aspect-[4/3] w-full"
                    sizes="220px"
                  />
                ) : (
                  <span className="aspect-[4/3] w-full bg-ivory" />
                )}
                <span className="flex flex-col gap-1 p-4">
                  <span
                    className={cn(
                      "text-[10px] font-medium tracking-[0.16em]",
                      carte.role === "choix"
                        ? "text-gold-deep"
                        : "text-graphite",
                    )}
                  >
                    {ETIQUETTE[carte.role]}
                  </span>
                  <MarqueProduit produit={carte.p} className="text-[11px]" />
                  <span className="font-serif text-[28px] leading-none text-navy">
                    {carte.p.nom}
                  </span>
                  <span className="text-xs text-graphite">
                    {[
                      carte.p.epaisseurCm && `${cm(carte.p.epaisseurCm)}`,
                      carte.p.confort,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                  {carte.p.prix !== null && (
                    <PrixAnne
                      prix={carte.p.prix}
                      prixConseille={carte.p.prixConseille}
                      marque={carte.p.marque}
                      taille="face"
                      className="mt-2"
                    />
                  )}
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setFiche(carte.p);
                    }}
                    className="mt-1 min-h-11 self-start text-sm text-gold-deep underline underline-offset-4"
                  >
                    En savoir plus
                  </button>
                </span>
              </div>
            );
          })}
        </div>
      </div>
      <div className="-mt-3 flex justify-center gap-2" aria-hidden>
        {cartes.map((x, i) => (
          <span key={x.p.ref} className={cn("size-2 rounded-full", i === centre ? "bg-navy" : "bg-linen")} />
        ))}
      </div>
      <p
        className="adl-entree text-[15px] leading-relaxed text-graphite"
        key={c.p.ref}
        aria-live="polite"
      >
        {phraseCentre(c, d, autre)}
      </p>
      {d.monteeAutre && (
        <button
          onClick={() => {
            setAutre((a) => !a);
            setCentre(cartes.length - 1);
          }}
          className="-mt-2 min-h-11 self-start text-sm text-gold-deep underline underline-offset-4"
        >
          {autre ? "Revenir à la première proposition" : "Voir un autre confort"}
        </button>
      )}
      <button
        onClick={() => onChoisir(c.p)}
        disabled={!!choisi}
        className="min-h-12 w-full rounded-full bg-navy px-6 text-[15px] font-medium text-ivory disabled:opacity-60"
      >
        {choisi
          ? "Votre choix est fait"
          : `C'est celui-là : ${avecArticle(c.p.nom)}`}
      </button>
      {fiche && (
        <FicheComplete
          produit={fiche}
          comparaison={fiche.ref === d.produit.ref ? undefined : comparer(d.produit, fiche)}
          onFermer={() => setFiche(null)}
        />
      )}
    </div>
  );
}
