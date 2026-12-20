"use client";

// Le mode projet (prompt complet de la DA du 19/12/2026, 18 h, sections 5 et 6).
// Entrée : « Vous gardez votre sommier actuel ? ». S'il le garde, on ne vend que le matelas (décision d'Alex, 18 h 36).
// Sinon, ordre : matelas ✓ → sommier → pieds → tête de lit → coloris. Pas d'étape protection (le protège est un cadeau).
// Rien n'est coché d'avance. Le lit se dessine à mesure ; « Votre lit prend forme » compte les couches.
import { Check, Gift } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { avecArticle, dimensionLisible, euros, type VueProduit, cm } from "@/lib/vue-produit";
import { totalConseilleMonLit, totalMonLit, type EtatMonLit } from "@/lib/mon-lit";
import { prixLivraison } from "@/lib/livraison";
import {
  COUCHES,
  colorisDeLaTete,
  colorisEnsemble,
  ensemblePossible,
  couchesRemplies,
  ETAPES,
  HAUTEURS_PIEDS,
  nomTissu,
  phraseSommier,
  sommierChoisi,
  SOMMIERS_INFO,
  teteChoisie,
  TISSUS,
  type Compo,
  type OptionsProjet,
} from "@/lib/projet";
import { photoComposition } from "@/lib/photos-coloris";
import { BulleAnne } from "@/components/anne/bulles";
import { PhotoProduit } from "@/components/anne/carte-produit";
import { PrixAnne } from "@/components/anne/prix-anne";
import { Cadeaux } from "./cadeaux";
import { DessinLit } from "./dessin-lit";

const teinte = (c?: string | null) => (c ? (TISSUS[c]?.teinte ?? null) : null);
const sansPieds = (nom: string) => nom.replace(/^Pieds /, "").replace(/ \(jeu de 4\)$/, "");
const TEINTES_PIEDS: Record<string, string> = {
  Wenge: "#3B2A20",
  "Vernis Clair": "#D9B98C",
  "Vernis Fonce": "#7A5235",
  Bleu: "#2E4A7A",
  Noir: "#1E1E1E",
  Metalnoir: "#1E1E1E",
  "Gris Metal": "#8E8C88",
  "Acier Chrome": "#C9CCCF",
  Metalmiroir: "#C9CCCF",
  "Acier Brosse": "#B5B8BA",
};

// Le total qui compte jusqu'à sa nouvelle valeur (300 ms) ; immédiat si l'utilisateur réduit les animations.
function useCompte(cible: number) {
  const [v, setV] = useState(cible);
  const depart = useRef(cible);
  useEffect(() => {
    const de = depart.current;
    if (de === cible) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      depart.current = cible;
      const id = requestAnimationFrame(() => setV(cible));
      return () => cancelAnimationFrame(id);
    }
    const t0 = performance.now();
    let id = 0;
    const pas = (t: number) => {
      const k = Math.min(1, (t - t0) / 300);
      setV(Math.round(de + (cible - de) * k));
      if (k < 1) id = requestAnimationFrame(pas);
      else depart.current = cible;
    };
    id = requestAnimationFrame(pas);
    return () => cancelAnimationFrame(id);
  }, [cible]);
  return v;
}

// Une option : sélection en bleu nuit et coche pleine ; non choisie, bordure lin et cercle gris vide.
function CarteOption({
  vue,
  titre,
  etiquette,
  description,
  coche,
  onToggle,
  prixEpeda = false,
  pastille,
}: {
  vue: VueProduit;
  titre: string;
  etiquette?: string;
  description?: string | null;
  coche: boolean;
  onToggle: () => void;
  prixEpeda?: boolean;
  pastille?: string;
}) {
  return (
    <button
      onClick={onToggle}
      aria-pressed={coche}
      className={cn(
        "flex w-full items-stretch gap-3 overflow-hidden rounded-[20px] bg-white p-2 text-left transition-colors",
        coche ? "border-2 border-navy" : "border border-linen"
      )}
    >
      {vue.photo ? (
        <PhotoProduit produit={vue} className="aspect-square w-24 shrink-0 rounded-2xl" sizes="96px" />
      ) : (
        <span className="flex aspect-square w-24 shrink-0 items-center justify-center rounded-2xl bg-ivory">
          {pastille && <span className="size-10 rounded-full ring-1 ring-linen" style={{ background: pastille }} />}
        </span>
      )}
      <span className="flex min-w-0 flex-1 flex-col gap-0.5 py-1 pr-1">
        {etiquette && <span className="text-[10px] font-medium tracking-[0.16em] text-gold-deep">{etiquette.toUpperCase()}</span>}
        <span className="text-[15px] font-medium text-navy">{titre}</span>
        {description && <span className="text-xs text-graphite">{description}</span>}
        <span className="mt-auto flex items-end justify-between gap-2 pt-1">
          {vue.prix !== null &&
            (prixEpeda || !vue.prixConseille ? (
              <span className="text-sm text-navy">
                {euros(vue.prix)}
                {prixEpeda && <span className="text-xs text-graphite"> · prix Epeda</span>}
              </span>
            ) : (
              <span className="text-sm text-navy">
                <b className="font-medium">{euros(vue.prix)}</b>
                <span className="block text-[11px] text-graphite">Prix conseillé par Epeda : {euros(vue.prixConseille)}</span>
              </span>
            ))}
          <span
            aria-hidden
            className={cn(
              "flex size-6 shrink-0 items-center justify-center rounded-full border",
              coche ? "border-navy bg-navy text-ivory" : "border-[#CFCAC0] bg-white"
            )}
          >
            {coche && <Check className="size-3.5" strokeWidth={3} />}
          </span>
        </span>
      </span>
    </button>
  );
}

function Lien({ children, onClick }: { children: React.ReactNode; onClick: () => void }) {
  return (
    <button onClick={onClick} className="min-h-11 self-start text-sm text-gold-deep underline underline-offset-4">
      {children}
    </button>
  );
}

function Choix<T extends string | number>({
  valeurs,
  valeur,
  libelle,
  onChoisir,
  aria,
}: {
  valeurs: readonly T[];
  valeur: T | undefined;
  libelle: (v: T) => string;
  onChoisir: (v: T) => void;
  aria: string;
}) {
  return (
    <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={aria}>
      {valeurs.map((v) => (
        <button
          key={v}
          role="radio"
          aria-checked={valeur === v}
          onClick={() => onChoisir(v)}
          className={cn(
            "min-h-11 rounded-full border px-5 text-sm",
            valeur === v ? "border-navy bg-navy text-ivory" : "border-linen bg-white text-navy"
          )}
        >
          {libelle(v)}
        </button>
      ))}
    </div>
  );
}

// Les icônes de la barre de progression (trait, 20 px).
function IconeEtape({ i }: { i: number }) {
  const p = { fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  return (
    <svg viewBox="0 0 24 24" className="size-5" aria-hidden>
      {i === 0 && <rect x="3" y="9" width="18" height="7" rx="2.5" {...p} />}
      {i === 1 && (
        <g {...p}>
          <rect x="3" y="10" width="18" height="6" rx="1" />
          <path d="M7 10v6M11 10v6M15 10v6" />
        </g>
      )}
      {i === 2 && (
        <g {...p}>
          <path d="M4 9h16" />
          <path d="M6 9v9M18 9v9" />
        </g>
      )}
      {i === 3 && (
        <g {...p}>
          <rect x="4" y="4" width="16" height="9" rx="2" />
          <path d="M4 13v6h16v-6" />
        </g>
      )}
      {i === 4 && (
        <g {...p}>
          <circle cx="12" cy="12" r="8" />
          <path d="M12 4a8 8 0 0 1 0 16" fill="currentColor" stroke="none" opacity="0.35" />
        </g>
      )}
    </svg>
  );
}

function Progression({ etape, faites, allerA }: { etape: number; faites: Record<number, boolean>; allerA: (e: number) => void }) {
  return (
    <ol className="m-0 grid list-none grid-cols-5 p-0" aria-label="Étapes de votre lit">
      {ETAPES.map((nom, i) => {
        const num = i + 1;
        const fait = faites[num] && num !== etape;
        const enCours = num === etape;
        return (
          <li key={nom} className="relative flex flex-col items-center gap-1">
            {i > 0 && (
              <span
                aria-hidden
                className={cn("adl-filet-remplit absolute right-1/2 top-[21px] h-px w-full -translate-x-[22px]", faites[num - 1] ? "bg-gold" : "bg-linen")}
                style={{ width: "calc(100% - 44px)" }}
              />
            )}
            <button
              onClick={() => num > 1 && allerA(num)}
              disabled={num === 1}
              aria-current={enCours ? "step" : undefined}
              aria-label={`${nom}${fait ? ", fait" : enCours ? ", en cours" : ""}`}
              className={cn(
                "relative flex size-11 items-center justify-center rounded-full border",
                fait ? "border-navy bg-navy text-ivory" : enCours ? "border-gold border-2 bg-white text-navy" : "border-linen bg-white text-graphite"
              )}
            >
              <IconeEtape i={i} />
              {fait && (
                <span className="absolute -right-0.5 -top-0.5 flex size-4 items-center justify-center rounded-full bg-gold text-white">
                  <Check className="size-2.5" strokeWidth={3} aria-hidden />
                </span>
              )}
            </button>
            <span className={cn("text-[11px]", enCours ? "text-navy" : "text-graphite")}>{nom}</span>
          </li>
        );
      })}
    </ol>
  );
}

type PropsEtape = { compo: Compo; o: OptionsProjet; maj: (c: Partial<Compo>) => void };

function EtapeSommier({ compo, o, maj, aimeMoelleux, accesDifficile }: PropsEtape & { aimeMoelleux: boolean; accesDifficile: boolean }) {
  const conseille = o.sommiers[0];
  const sommier = sommierChoisi(compo, o);
  const coffres = o.sommiers.filter((s) => s.role === "coffre");
  const deuxFormats = o.sommiers.some((s) => s.vueJumeles);
  const format = compo.sommierFormat ?? (accesDifficile ? "deux" : "un");
  const vueFormat = (s: (typeof o.sommiers)[number]) => (format === "deux" && s.vueJumeles ? s.vueJumeles : s.vue);
  const jum = (conseille?.vueJumeles?.dimension ?? conseille?.vue.dimension)?.match(/^2x(\d+)x(\d+)$/);
  const dOffice = !!conseille?.vue.dimension?.startsWith("2x"); // 180 et 200 : deux sommiers d'office
  if (!conseille) return <BulleAnne>Je n&apos;ai pas de sommier associé à ce matelas dans ma sélection : passons à la suite.</BulleAnne>;
  return (
    <div className="flex flex-col gap-4">
      <BulleAnne>{phraseSommier(o.matelas.nom, conseille, aimeMoelleux)}</BulleAnne>
      {deuxFormats && jum && (
        <div className="flex flex-col gap-2">
          <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Un sommier ou deux">
            {(["un", "deux"] as const).map((f) => (
              <button
                key={f}
                role="radio"
                aria-checked={format === f}
                onClick={() => maj({ sommierFormat: f })}
                className={cn("min-h-12 rounded-2xl border px-3 text-sm", format === f ? "border-navy bg-navy text-ivory" : "border-linen bg-white text-navy")}
              >
                {f === "un" ? `Un sommier ${dimensionLisible(compo.dimension)}` : `Deux sommiers ${jum[1]} × ${jum[2]}`}
              </button>
            ))}
          </div>
          <p className="text-xs text-graphite">Le matelas reste un {dimensionLisible(compo.dimension)}.</p>
        </div>
      )}
      {(format === "deux" || dOffice) && (accesDifficile || (sommier?.deux ?? false)) && (
        <BulleAnne key="escalier">Deux sommiers : votre escalier vous remerciera.</BulleAnne>
      )}
      {dOffice && jum && (
        <p className="text-xs text-graphite">
          En {dimensionLisible(compo.dimension)}, le sommier se fait en deux parties de {jum[1]} × {jum[2]} : elles passent partout.
        </p>
      )}
      <div className="flex flex-col gap-2">
        {o.sommiers.filter((s) => s.role !== "coffre").map((s) => (
          <CarteOption
            key={s.vue.ref}
            vue={vueFormat(s)}
            titre={`Sommier ${s.vue.nom}`}
            etiquette={s.role === "concu" ? "Le sommier conçu pour ce matelas" : "Aussi associé à ce matelas"}
            description={[
              SOMMIERS_INFO[s.vue.ref]?.texte ?? (s.confort && `Confort ${s.confort}`),
              s.hauteurCm && `${cm(s.hauteurCm)} de haut`,
              vueFormat(s).dimension && dimensionLisible(vueFormat(s).dimension!),
            ]
              .filter(Boolean)
              .join(" · ")}
            coche={compo.sommierRef === s.vue.ref}
            onToggle={() =>
              maj(compo.sommierRef === s.vue.ref ? { sommierRef: null, piedsRef: null } : { sommierRef: s.vue.ref, sommierFormat: format })
            }
          />
        ))}
      </div>
      {coffres.length > 0 && (
        <div className="flex flex-col gap-2">
          <BulleAnne>Besoin de rangement ? Le sommier coffre s&apos;ouvre pour ranger dessous : idéal quand la place manque.</BulleAnne>
          {coffres.map((s) => (
            <CarteOption
              key={s.vue.ref}
              vue={s.vue}
              titre={`Sommier coffre ${s.vue.nom}`}
              etiquette="Avec rangement"
              description={[
                s.coloris.some((c) => /bois|chene|wenge/i.test(c)) ? `En bois, ${s.coloris.length} coloris` : `Tapissé, ${s.coloris.length} coloris`,
                s.hauteurCm && `${cm(s.hauteurCm)} de haut`,
                "posé au sol, sans pieds",
              ]
                .filter(Boolean)
                .join(" · ")}
              coche={compo.sommierRef === s.vue.ref}
              onToggle={() =>
                maj(compo.sommierRef === s.vue.ref ? { sommierRef: null } : { sommierRef: s.vue.ref, sommierFormat: "un", piedsRef: null, hauteurPieds: undefined })
              }
            />
          ))}
        </div>
      )}
      {sommier?.coffre && (
        <BulleAnne key={`coffre-${sommier.vue.ref}`}>
          Un coffre : vos couettes d&apos;hiver ont trouvé leur maison.
          {o.matelas.collection === "Dédicace" ? ` Sur un coffre, je prends le matelas ${o.matelas.nom} en blanc.` : ""}
        </BulleAnne>
      )}
      {!sommier && (
        <button
          onClick={() => maj({ sommierRef: conseille.vue.ref, sommierFormat: format })}
          className="min-h-12 w-full rounded-full border border-navy bg-white px-6 text-[15px] font-medium text-navy"
        >
          Ajouter le sommier {conseille.vue.nom} à mon lit
        </button>
      )}
      <p className="text-xs text-graphite">Garantie portée à 10 ans avec un sommier Epeda.</p>
      {!sommier && <Lien onClick={() => maj({ gardeSommier: true, sommierRef: null, piedsRef: null })}>Finalement, je garde mon sommier</Lien>}
    </div>
  );
}

function EtapePieds({ compo, o, maj }: PropsEtape) {
  const sommier = sommierChoisi(compo, o);
  const hauteurs = HAUTEURS_PIEDS.filter((h) => o.pieds.some((p) => p.hauteur === h));
  const choisi = o.pieds.find((p) => p.vue.ref === compo.piedsRef);
  if (!sommier) return <BulleAnne>Les pieds se fixent sous le sommier : sans sommier Epeda, on passe à la tête de lit.</BulleAnne>;
  if (sommier.coffre) return <BulleAnne>Votre sommier coffre se pose au sol : pas besoin de pieds. Passons à la tête de lit.</BulleAnne>;
  return (
    <div className="flex flex-col gap-4">
      <BulleAnne>D&apos;abord la hauteur : plus le lit est haut, plus il est facile de s&apos;y asseoir et de se lever.</BulleAnne>
      <Choix valeurs={hauteurs} valeur={compo.hauteurPieds} libelle={(h) => `${h} cm`} onChoisir={(h) => maj({ hauteurPieds: h, piedsRef: null })} aria="Hauteur des pieds" />
      {compo.hauteurPieds && (
        <div className="adl-entree flex flex-col gap-2">
          {o.pieds
            .filter((p) => p.hauteur === compo.hauteurPieds)
            .map((p) => (
              <CarteOption
                key={p.vue.ref}
                vue={{ ...p.vue, photo: p.vue.photo }}
                titre={`Pieds ${sansPieds(p.vue.nom)}`}
                description={sommier.deux ? "2 jeux de 4 pieds (un par sommier)" : "Jeu de 4 pieds"}
                prixEpeda
                pastille={TEINTES_PIEDS[p.teinte] ?? "#8E8C88"}
                coche={compo.piedsRef === p.vue.ref}
                onToggle={() => maj({ piedsRef: compo.piedsRef === p.vue.ref ? null : p.vue.ref })}
              />
            ))}
        </div>
      )}
      {choisi && (
        <BulleAnne key={choisi.vue.ref}>
          C&apos;est noté : des pieds {sansPieds(choisi.vue.nom).replace(/\s*\d+(\.\d+)?\s*cm/, "").toLowerCase()} de {choisi.hauteur} cm.
        </BulleAnne>
      )}
    </div>
  );
}

function EtapeTete({ compo, o, maj }: PropsEtape) {
  const tete = teteChoisie(compo, o);
  // Têtes de lit de la gamme du sommier : une tête Art Déco n'existe pas dans les tissus Dédicace, ni l'inverse.
  const gamme = sommierChoisi(compo, o)?.collection;
  const tetes = gamme ? o.tetes.filter((t) => t.collection === gamme) : o.tetes;
  const debordPossible = !!o.tetes.find((t) => t.vue.ref === compo.teteRef)?.vueDebord;
  const complet = !!(tete && compo.sommierRef);
  const valeurLivraison = prixLivraison(3);
  return (
    <div className="flex flex-col gap-4">
      <BulleAnne>Une tête de lit finit la chambre. Elle repose au sol ou se fixe au mur.</BulleAnne>
      <div className="flex flex-col gap-2">
        {tetes.map((t) => (
          <CarteOption
            key={t.vue.ref}
            vue={compo.teteRef === t.vue.ref && tete ? tete.vue : t.vue}
            titre={`Tête de lit ${t.vue.nom}`}
            description={[t.hauteurCm && `${t.hauteurCm} cm de haut`, t.vue.epaisseurCm && `${cm(t.vue.epaisseurCm)} d'épaisseur`].filter(Boolean).join(" · ")}
            coche={compo.teteRef === t.vue.ref}
            onToggle={() => maj(compo.teteRef === t.vue.ref ? { teteRef: null, teteDebord: false } : { teteRef: t.vue.ref, teteDebord: false, pasDeTete: false })}
          />
        ))}
      </div>
      {tete && (
        <div className="adl-entree flex flex-col gap-3">
          <BulleAnne key={tete.vue.ref}>C&apos;est noté : la tête de lit {tete.vue.nom}.</BulleAnne>
          <p className="text-sm text-navy">Sa largeur</p>
          <div className="grid gap-2" role="radiogroup" aria-label="Largeur de la tête de lit">
            {[
              { v: false, l: "À fleur du lit" },
              ...(debordPossible ? [{ v: true, l: "Avec un débord d'environ 10 cm de chaque côté" }] : []),
            ].map((x) => (
              <button
                key={x.l}
                role="radio"
                aria-checked={!!compo.teteDebord === x.v}
                onClick={() => maj({ teteDebord: x.v })}
                className={cn(
                  "min-h-11 rounded-2xl border px-4 text-left text-sm",
                  !!compo.teteDebord === x.v ? "border-navy bg-navy text-ivory" : "border-linen bg-white text-navy"
                )}
              >
                {x.l}
              </button>
            ))}
          </div>
        </div>
      )}
      {complet && (
        <div className="adl-entree flex flex-col gap-3">
          <BulleAnne>Votre lit est complet : on le monte jusque dans votre chambre, on l&apos;installe, et on repart avec l&apos;ancien. C&apos;est offert.</BulleAnne>
          <div className="relative ml-12 flex items-center gap-3 rounded-[20px] border border-linen bg-white p-4">
            <svg aria-hidden className="pointer-events-none absolute inset-0 size-full overflow-visible">
              <rect className="adl-tour" x="0.75" y="0.75" width="calc(100% - 1.5px)" height="calc(100% - 1.5px)" rx="20" fill="none" stroke="#A68234" strokeWidth="1.5" pathLength={1} />
            </svg>
            <Gift aria-hidden className="size-5 shrink-0 text-gold-deep" />
            <p className="flex-1 text-[15px] text-navy">Livraison dans votre chambre</p>
            <span className="relative inline-grid text-sm text-navy">
              <span className="adl-prix-sort col-start-1 row-start-1 text-graphite">{euros(valeurLivraison)}</span>
              <b className="adl-prix-entre col-start-1 row-start-1 font-medium">Offerte</b>
            </span>
          </div>
        </div>
      )}
      {!tete && !compo.pasDeTete && <Lien onClick={() => maj({ pasDeTete: true, teteRef: null })}>Pas de tête de lit</Lien>}
      {compo.pasDeTete && !tete && <p className="text-sm text-graphite">Pas de tête de lit : c&apos;est noté.</p>}
    </div>
  );
}

function Pastilles({ liste, valeur, onChoisir, aria }: { liste: string[]; valeur?: string | null; onChoisir: (c: string) => void; aria: string }) {
  return (
    <div className="grid grid-cols-6 gap-3 sm:grid-cols-8" role="radiogroup" aria-label={aria}>
      {liste.map((c) => (
        <button
          key={c}
          role="radio"
          aria-checked={valeur === c}
          aria-label={nomTissu(c)}
          onClick={() => onChoisir(c)}
          className={cn(
            "size-11 justify-self-center rounded-full",
            valeur === c ? "ring-2 ring-navy ring-offset-2 ring-offset-ivory" : "ring-1 ring-linen"
          )}
          style={{ background: teinte(c) ?? "#CCC" }}
        />
      ))}
    </div>
  );
}

function reactionColoris(c: string) {
  if (c === "Terracotta") return "Le Terracotta : votre chambre va gagner quelques degrés, au moins à l'œil.";
  return `C'est noté : ${nomTissu(c).toLowerCase()}.`;
}

function EtapeColoris({ compo, o, maj }: PropsEtape) {
  const sommier = sommierChoisi(compo, o);
  const tete = teteChoisie(compo, o);
  const ensemble = colorisEnsemble(compo, o);
  const [separeChoisi, setSepare] = useState(!!compo.colorisTete);
  // Coffre en bois et tête de lit en tissu : pas d'ensemble assorti possible, deux rangs d'office.
  const force = !ensemblePossible(compo, o);
  const separe = separeChoisi || force;
  const photo = photoComposition(sommier?.vue.ref, !!tete, compo.coloris);
  if (!sommier && !tete) return <BulleAnne>Votre matelas n&apos;a pas de coloris à choisir : votre lit est prêt.</BulleAnne>;
  const quoi = sommier && tete ? "le sommier et la tête de lit" : sommier ? "le sommier" : "la tête de lit";
  return (
    <div className="flex flex-col gap-4">
      <BulleAnne>Dernière touche : le coloris. Il habille {quoi}{sommier && tete ? ", assortis" : ""}.</BulleAnne>
      {photo && (
        <figure className="m-0 flex flex-col gap-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img key={photo.src} src={photo.src} alt={photo.legende} className="adl-fondu-court w-full rounded-[20px] bg-white object-contain" style={{ animationDuration: "600ms" }} />
          <figcaption className="flex items-center gap-2 text-xs text-graphite">
            {!photo.exacte && compo.coloris && (
              <span className="size-4 shrink-0 rounded-full ring-1 ring-linen" style={{ background: teinte(compo.coloris) ?? "#CCC" }} aria-hidden />
            )}
            {photo.exacte ? photo.legende : `Photo en ${photo.legende.split(", en ").pop()} · votre tissu : ${compo.coloris ? nomTissu(compo.coloris).toLowerCase() : "à choisir"}`}
          </figcaption>
        </figure>
      )}
      <Pastilles liste={ensemble} valeur={compo.coloris} onChoisir={(c) => maj({ coloris: c })} aria={sommier && tete ? "Coloris de l'ensemble" : "Coloris"} />
      {compo.coloris && <p key={compo.coloris} className="adl-entree text-center font-serif text-[32px] leading-none text-navy">{nomTissu(compo.coloris)}</p>}
      {compo.coloris && <BulleAnne key={`r${compo.coloris}`}>{reactionColoris(compo.coloris)}</BulleAnne>}
      {sommier && tete && !separe && <Lien onClick={() => setSepare(true)}>Choisir un coloris différent pour la tête de lit</Lien>}
      {sommier && tete && separe && (
        <div className="adl-entree flex flex-col gap-2">
          {force && <p className="text-sm text-graphite">Le coffre {sommier.vue.nom} a ses coloris ; la tête de lit a les siens.</p>}
          <p className="text-sm text-navy">Coloris de la tête de lit</p>
          <Pastilles liste={tete.coloris} valeur={colorisDeLaTete(compo)} onChoisir={(c) => maj({ colorisTete: c === compo.coloris ? null : c })} aria="Coloris de la tête de lit" />
          {compo.colorisTete && <p className="text-sm text-graphite">Tête de lit en {nomTissu(compo.colorisTete).toLowerCase()}.</p>}
          {!force && (
            <Lien
              onClick={() => {
                setSepare(false);
                maj({ colorisTete: null });
              }}
            >
              Revenir à l&apos;ensemble assorti
            </Lien>
          )}
        </div>
      )}
    </div>
  );
}

// « Votre lit prend forme » : le dessin, les cinq segments dans l'ordre, le total qui compte.
function MonLitQuiSeConstruit({
  compo,
  options,
  etat,
  retrait,
  compact,
  onOuvrir,
}: {
  compo: Compo;
  options: OptionsProjet;
  etat: EtatMonLit;
  retrait?: string | null;
  compact: boolean;
  onOuvrir: () => void;
}) {
  const couches = couchesRemplies(compo);
  const n = Object.values(couches).filter(Boolean).length;
  const total = useCompte(totalMonLit(etat));
  const conseille = totalConseilleMonLit(etat);
  const sommier = sommierChoisi(compo, options);
  const dessin = (
    <DessinLit
      couches={{ sommier: !!sommier, pieds: couches.Pieds, tete: !!compo.teteRef, deux: sommier?.deux }}
      teinte={teinte(compo.coloris)}
      teinteTete={teinte(colorisDeLaTete(compo))}
      className={compact ? "h-10 w-[72px] shrink-0" : "w-full"}
    />
  );
  const [profilOuvert, setProfilOuvert] = useState(false);
  // Le segment « protection » seulement si le protège-matelas est offert (19/12/2026, 23 h 30).
  const segments = COUCHES.filter((c) => c !== "Protection" || couches.Protection);
  const derniere = [...COUCHES].reverse().find((c) => c !== "Protection" && couches[c]) ?? "Matelas";
  // Le cadeau du protège-matelas monte dans la barre quand le sommier entre dans le lit.
  const cadeau = sommier && compo.matelasRef ? (
    <p key={sommier.vue.ref} className="adl-cadeau flex items-center gap-1.5 px-1 text-xs text-navy">
      <Gift aria-hidden className="size-3.5 text-gold-deep" /> Protège-matelas · offert
    </p>
  ) : null;
  if (compact)
    return (
      <div className="flex flex-col gap-2">
        <button onClick={onOuvrir} className="flex items-center gap-3 text-left" aria-label="Ouvrir Mon lit">
          {dessin}
          <span className="min-w-0 flex-1">
            <span className="block text-[11px] font-medium tracking-[0.16em] text-gold-deep">VOTRE LIT PREND FORME</span>
            <span className="block text-sm text-navy">
              {derniere}
              {compo.matelasRef ? ` · ${n} sur 5` : ""}
            </span>
          </span>
          <span className="text-right text-[15px] font-medium text-navy">{euros(total)}</span>
        </button>
        {cadeau}
      </div>
    );
  return (
    <div className="flex flex-col gap-3 rounded-[20px] border border-linen bg-white p-4">
      <p className="text-[11px] font-medium tracking-[0.16em] text-gold-deep">VOTRE LIT PREND FORME</p>
      {dessin}
      <div className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${segments.length}, minmax(0, 1fr))` }}>
        {segments.map((c) => (
          <div key={c} className="flex flex-col gap-1">
            <span className={cn("h-[3px] rounded-sm transition-colors duration-500", couches[c] ? "bg-gold" : "bg-linen")} />
            <span className="text-[11px] text-graphite">{c}</span>
          </div>
        ))}
      </div>
      <Cadeaux compo={compo} options={options} retrait={retrait} />
      <div className="border-t border-linen pt-3">
        <PrixAnne prix={total} prixConseille={conseille} taille="ligne" />
      </div>
      <button onClick={() => setProfilOuvert((x) => !x)} aria-expanded={profilOuvert} className="min-h-11 text-left text-sm text-graphite">
        Votre profil {profilOuvert ? "▴" : "▾"}
      </button>
      {profilOuvert && (
        <p className="-mt-2 text-xs text-graphite">
          {[etat.profil.dormeurs, etat.profil.position, etat.profil.confort, dimensionLisible(compo.dimension)].filter(Boolean).join(" · ")}
        </p>
      )}
      <button onClick={onOuvrir} className="min-h-11 rounded-full border border-navy text-sm text-navy">
        Enregistrer mon lit
      </button>
    </div>
  );
}

export function ModeProjet({
  compo,
  options,
  etat,
  aimeMoelleux,
  accesDifficile = false,
  retrait,
  onMaj,
  onQuestion,
  onChangerTaille,
  onCommander,
  onOuvrirMonLit,
}: {
  compo: Compo;
  options: OptionsProjet;
  etat: EtatMonLit;
  aimeMoelleux: boolean;
  accesDifficile?: boolean;
  retrait?: string | null;
  onMaj: (c: Partial<Compo>) => void;
  onQuestion: () => void;
  onChangerTaille: () => void;
  onCommander: () => void;
  onOuvrirMonLit: () => void;
}) {
  const etape = Math.min(Math.max(compo.etape, 2), 5);
  const allerA = (e: number) => onMaj({ etape: e });
  const sommier = !!compo.sommierRef;
  const faites: Record<number, boolean> = {
    1: true,
    2: sommier,
    3: !!compo.piedsRef || !!sommierChoisi(compo, options)?.coffre,
    4: !!compo.teteRef || !!compo.pasDeTete,
    5: !!compo.coloris,
  };
  // Sans sommier, on saute les pieds.
  // Sans sommier, ou avec un coffre (posé au sol), on saute les pieds.
  const suivante = (e: number) => (e === 2 && (!sommier || sommierChoisi(compo, options)?.coffre) ? 4 : e + 1);
  const prochaine = etape < 5 ? suivante(etape) : null;
  const question = compo.gardeSommier === undefined;

  const entete = (
    <div className="flex justify-end">
      <button onClick={onQuestion} className="min-h-11 rounded-full border border-linen bg-white px-4 text-sm text-navy">
        Une question ?
      </button>
    </div>
  );

  // Il garde son sommier : on se concentre sur le matelas (décision d'Alex, 19/12/2026, 18 h 36).
  if (question || compo.gardeSommier)
    return (
      <div className="flex-1 overflow-y-auto">
        <div className="mx-auto flex w-full max-w-2xl flex-col gap-4 px-5 pb-10 pt-5 md:px-8">
          {entete}
          <h2 className="font-serif text-[36px] leading-none text-navy">
            Votre lit <i>prend forme</i>
          </h2>
          <BulleAnne>Composez votre lit complet : je vous offre le protège-matelas, et la livraison jusque dans votre chambre.</BulleAnne>
          <BulleAnne>Vous gardez votre sommier actuel ?</BulleAnne>
          {question ? (
            <div className="ml-12 flex flex-wrap gap-2">
              <button onClick={() => onMaj({ gardeSommier: false, etape: 2 })} className="min-h-11 rounded-full border border-linen bg-white px-5 text-sm text-navy">
                Non, je le change
              </button>
              <button onClick={() => onMaj({ gardeSommier: true })} className="min-h-11 rounded-full border border-linen bg-white px-5 text-sm text-navy">
                Oui, je le garde
              </button>
            </div>
          ) : (
            <>
              <p className="ml-12 self-start rounded-[20px] rounded-tr-md bg-navy px-4 py-2 text-[15px] text-ivory">Oui, je le garde</p>
              <BulleAnne>
                C&apos;est noté : on se concentre sur votre matelas. Une franchise : un sommier fatigué use un matelas neuf. Avec un sommier Epeda, la
                garantie passe de 7 à 10 ans.
              </BulleAnne>
              <button onClick={onCommander} className="min-h-12 w-full rounded-full bg-navy px-6 text-[15px] font-medium text-ivory">
                Continuer avec {avecArticle(options.matelas.nom)}
              </button>
              <Lien onClick={() => onMaj({ gardeSommier: false, etape: 2 })}>Finalement, je regarde les sommiers</Lien>
            </>
          )}
        </div>
      </div>
    );

  return (
    <div className="flex min-h-0 flex-1">
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex-1 overflow-y-auto">
          <div className="mx-auto flex w-full max-w-2xl flex-col gap-5 px-5 pb-6 pt-5 md:px-8">
            {entete}
            <Progression etape={etape} faites={faites} allerA={allerA} />
            <div>
              <h2 className="font-serif text-[32px] leading-tight text-navy">
                Votre lit prend forme · <i>{ETAPES[etape - 1].toLowerCase()}</i>
              </h2>
              <p className="mt-2 text-sm text-graphite">
                {dimensionLisible(compo.dimension)} ·{" "}
                <button onClick={onChangerTaille} className="text-gold-deep underline underline-offset-4">
                  changer la taille
                </button>
              </p>
            </div>
            <div key={etape} className="adl-entree">
              {etape === 2 && <EtapeSommier compo={compo} o={options} maj={onMaj} aimeMoelleux={aimeMoelleux} accesDifficile={accesDifficile} />}
              {etape === 3 && <EtapePieds compo={compo} o={options} maj={onMaj} />}
              {etape === 4 && <EtapeTete compo={compo} o={options} maj={onMaj} />}
              {etape === 5 && <EtapeColoris compo={compo} o={options} maj={onMaj} />}
            </div>
          </div>
        </div>

        {/* Mobile : barre du bas (petit dessin, segment, total) ; un toucher ouvre « Mon lit » */}
        <div className="border-t border-linen bg-white">
          <div className="mx-auto flex w-full max-w-2xl flex-col gap-3 px-5 py-3 md:px-8">
            <div className="md:hidden">
              <MonLitQuiSeConstruit compo={compo} options={options} etat={etat} retrait={retrait} compact onOuvrir={onOuvrirMonLit} />
            </div>
            <button
              onClick={() => (prochaine ? allerA(prochaine) : onCommander())}
              className="min-h-12 w-full rounded-full bg-navy px-6 text-[15px] font-medium text-ivory"
            >
              {prochaine ? `Étape suivante : ${ETAPES[prochaine - 1].toLowerCase()}` : "Mon lit est composé"}
            </button>
            <button onClick={onOuvrirMonLit} className="min-h-11 text-sm text-gold-deep underline underline-offset-4 md:hidden">
              Enregistrer mon lit
            </button>
          </div>
        </div>
      </div>
      {/* Ordinateur : colonne de droite toujours ouverte */}
      <aside className="hidden w-[320px] shrink-0 overflow-y-auto border-l border-linen bg-ivory p-5 md:block">
        <MonLitQuiSeConstruit compo={compo} options={options} etat={etat} retrait={retrait} compact={false} onOuvrir={onOuvrirMonLit} />
      </aside>
    </div>
  );
}
