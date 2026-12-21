"use client";

// Le mode projet (prompt complet de la DA du 19/12/2026, 18 h, sections 5 et 6).
// Entrée : « Vous gardez votre sommier actuel ? ». S'il le garde, on ne vend que le matelas (décision d'Alex, 18 h 36).
// Sinon, nouvel ordre (21/12/2026) : matelas ✓ → sommier → tête de lit → coloris → pieds. Pas d'étape protection (cadeau).
// Rien n'est coché d'avance. Le lit se dessine à mesure ; « Votre lit prend forme » compte les couches.
import { Check, Gift } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { dimensionLisible, euros, type VueProduit, cm } from "@/lib/vue-produit";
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
  hauteurLit,
  libellePieds,
  TITRES_ETAPES,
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

// Deux réponses (Alex, 21/12/2026) : celle qu'on espère à droite, pleine ; l'autre à gauche, en contour, aussi lisible.
function Paire({ gauche, droite }: { gauche: { l: string; f: () => void }; droite: { l: string; f: () => void } }) {
  return (
    <div className="ml-12 flex flex-wrap justify-end gap-2">
      <button onClick={gauche.f} className="min-h-11 rounded-full border border-navy bg-white px-5 text-sm text-navy">
        {gauche.l}
      </button>
      <button onClick={droite.f} className="min-h-11 rounded-full bg-navy px-5 text-sm font-medium text-ivory">
        {droite.l}
      </button>
    </div>
  );
}

// Teinte claire ou foncée d'un tissu, pour présenter d'abord les pieds qui s'y accordent (5.6).
function clair(hex?: string | null) {
  if (!hex) return true;
  const n = parseInt(hex.slice(1), 16);
  return ((n >> 16) & 255) * 0.299 + ((n >> 8) & 255) * 0.587 + (n & 255) * 0.114 > 140;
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
      {i === 4 && (
        <g {...p}>
          <path d="M4 9h16" />
          <path d="M6 9v9M18 9v9" />
        </g>
      )}
      {i === 2 && (
        <g {...p}>
          <rect x="4" y="4" width="16" height="9" rx="2" />
          <path d="M4 13v6h16v-6" />
        </g>
      )}
      {i === 3 && (
        <g {...p}>
          <circle cx="12" cy="12" r="8" />
          <path d="M12 4a8 8 0 0 1 0 16" fill="currentColor" stroke="none" opacity="0.35" />
        </g>
      )}
    </svg>
  );
}

function Progression({
  etape,
  faites,
  sautees,
  sansPieds,
  allerA,
}: {
  etape: number;
  faites: Record<number, boolean>;
  sautees: Record<number, boolean>;
  sansPieds: boolean;
  allerA: (e: number) => void;
}) {
  const etapes = ETAPES.filter((n) => !(sansPieds && n === "Pieds"));
  return (
    <ol className={cn("m-0 grid list-none p-0", sansPieds ? "grid-cols-4" : "grid-cols-5")} aria-label="Étapes de votre lit">
      {etapes.map((nom, i) => {
        const num = i + 1;
        const fait = faites[num] && num !== etape;
        const enCours = num === etape;
        const saute = !fait && !enCours && sautees[num];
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
              aria-label={`${nom}${fait ? ", fait" : enCours ? ", en cours" : saute ? ", facultatif" : ""}`}
              className={cn(
                "relative flex size-11 items-center justify-center rounded-full border",
                fait
                  ? "border-navy bg-navy text-ivory"
                  : enCours
                    ? "border-gold border-2 bg-white text-navy"
                    : saute
                      ? "border-dashed border-graphite/60 bg-transparent text-graphite"
                      : "border-linen bg-white text-graphite"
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
            {saute && <span className="-mt-1 text-[10px] text-graphite">Facultatif</span>}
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
  // Rien n'est coché d'avance (B18) : le conseil passe par la phrase d'Anne ; les cartes s'affichent en un sommier.
  const format = compo.sommierFormat;
  const vueFormat = (s: (typeof o.sommiers)[number]) => (format === "deux" && s.vueJumeles ? s.vueJumeles : s.vue);
  const hauteur = sommier?.coffre ? hauteurLit(compo, o) : null;
  const jum = (conseille?.vueJumeles?.dimension ?? conseille?.vue.dimension)?.match(/^2x(\d+)x(\d+)$/);
  const dOffice = !!conseille?.vue.dimension?.startsWith("2x"); // 180 et 200 : deux sommiers d'office
  if (!conseille) return <BulleAnne>Je n&apos;ai pas de sommier associé à ce matelas dans ma sélection : passons à la suite.</BulleAnne>;
  return (
    <div className="flex flex-col gap-4">
      <BulleAnne>Le sommier se choisit en fonction de votre matelas. {phraseSommier(o.matelas.nom, conseille, aimeMoelleux)}</BulleAnne>
      {deuxFormats && jum && accesDifficile && <BulleAnne>Avec votre escalier, je vous conseille deux sommiers {jum[1]} × {jum[2]}.</BulleAnne>}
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
      {(format === "deux" || dOffice) && accesDifficile && !!sommier?.deux && (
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
              maj(compo.sommierRef === s.vue.ref ? { sommierRef: null, piedsRef: null } : { sommierRef: s.vue.ref, sommierFormat: format ?? "un", alerteHauteur: false })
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
                maj(
                  compo.sommierRef === s.vue.ref
                    ? { sommierRef: null }
                    : { sommierRef: s.vue.ref, sommierFormat: "un", piedsRef: null, hauteurPieds: undefined, alerteHauteur: false }
                )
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
          onClick={() => maj({ sommierRef: conseille.vue.ref, sommierFormat: format ?? "un" })}
          className="min-h-12 w-full rounded-full border border-navy bg-white px-6 text-[15px] font-medium text-navy"
        >
          Ajouter le sommier {conseille.vue.nom}
        </button>
      )}
      <p className="text-xs text-graphite">Garantie portée à 10 ans avec un sommier Epeda.</p>
      {sommier?.coffre && hauteur !== null && <AlerteHauteur compo={compo} o={o} maj={maj} hauteur={hauteur} />}
      {sommier && (
        <div key={`p-${sommier.vue.ref}`} className="adl-entree flex flex-col gap-2">
          <BulleAnne>
            <span className="font-medium">
              {sommier.coffre
                ? "Votre sommier coffre est choisi : il se pose directement au sol. Passons à la tête de lit : voulez-vous voir les modèles ?"
                : `Votre sommier est choisi : le sommier ${sommier.vue.nom}. Passons à la tête de lit : voulez-vous voir les modèles ?`}
            </span>
          </BulleAnne>
          <Paire
            gauche={{ l: "Pas de tête de lit", f: () => maj({ pasDeTete: true, teteRef: null, etape: 4 }) }}
            droite={{ l: "Voir les têtes de lit", f: () => maj({ pasDeTete: false, etape: 3 }) }}
          />
        </div>
      )}
      {!sommier && <Lien onClick={() => maj({ gardeSommier: true, sommierRef: null, piedsRef: null })}>Finalement, je garde mon sommier</Lien>}
    </div>
  );
}

// L'alerte de hauteur (Alex, 20/12 et 21/12/2026) : sous 50 cm ou au-dessus de 75 cm, une seule fois par lit.
function AlerteHauteur({ compo, o, maj, hauteur }: PropsEtape & { hauteur: number }) {
  if (compo.alerteHauteur || (hauteur >= 50 && hauteur <= 75)) return null;
  const bas = hauteur < 50;
  const s = sommierChoisi(compo, o);
  const ok = () => maj({ alerteHauteur: true });
  if (s?.coffre) {
    const autre = o.sommiers
      .filter((x) => x.role === "coffre" && x.vue.ref !== s.vue.ref && x.hauteurCm && s.hauteurCm && (bas ? x.hauteurCm > s.hauteurCm : x.hauteurCm < s.hauteurCm))
      .at(0);
    return (
      <div className="adl-entree flex flex-col gap-2">
        <BulleAnne>
          {bas
            ? `Votre lit fera environ ${hauteur} cm : c'est assez bas. Je vous montre un coffre plus haut ?`
            : `Votre lit fera environ ${hauteur} cm : c'est haut. Je vous montre un coffre plus bas ?`}
        </BulleAnne>
        <Paire
          gauche={{ l: "Non, ça me va", f: ok }}
          droite={{ l: "Oui, montrez-moi", f: () => maj(autre ? { sommierRef: autre.vue.ref, alerteHauteur: true } : { alerteHauteur: true }) }}
        />
      </div>
    );
  }
  const actuelle = compo.hauteurPieds ?? 0;
  const dispo = HAUTEURS_PIEDS.filter((h) => o.pieds.some((p) => p.hauteur === h));
  const cible = bas ? dispo.find((h) => h > actuelle) : [...dispo].reverse().find((h) => h < actuelle);
  return (
    <div className="adl-entree flex flex-col gap-2">
      <BulleAnne>
        {bas
          ? `Votre lit fera environ ${hauteur} cm : c'est assez bas. Je vous montre des pieds plus hauts ?`
          : `Votre lit fera environ ${hauteur} cm : c'est haut. Je vous montre des pieds plus bas ?`}
      </BulleAnne>
      <Paire
        gauche={{ l: "Non, ça me va", f: ok }}
        droite={{
          l: bas ? "Oui, des pieds plus hauts" : "Oui, des pieds plus bas",
          f: () => maj(cible ? { hauteurPieds: cible, piedsRef: null, alerteHauteur: true } : { alerteHauteur: true }),
        }}
      />
    </div>
  );
}

function EtapePieds({ compo, o, maj }: PropsEtape) {
  const sommier = sommierChoisi(compo, o);
  const hauteurs = HAUTEURS_PIEDS.filter((h) => o.pieds.some((p) => p.hauteur === h));
  const choisi = o.pieds.find((p) => p.vue.ref === compo.piedsRef);
  if (!sommier) return <BulleAnne>Les pieds se fixent sous le sommier : sans sommier Epeda, votre lit est prêt.</BulleAnne>;
  if (sommier.coffre) return <BulleAnne>Votre sommier coffre se pose au sol : pas besoin de pieds.</BulleAnne>;
  const deux = !!sommier.deux;
  // Présentés en accord avec le coloris : bois clair et métal clair d'abord sur un tissu clair, bois foncé et noir sur un tissu foncé.
  const tissuClair = clair(teinte(compo.coloris));
  const modeles = o.pieds
    .filter((p) => p.hauteur === compo.hauteurPieds)
    .sort((a, b) => Number(clair(TEINTES_PIEDS[b.teinte]) === tissuClair) - Number(clair(TEINTES_PIEDS[a.teinte]) === tissuClair));
  const hauteur = choisi ? hauteurLit(compo, o) : null;
  return (
    <div className="flex flex-col gap-4">
      {compo.coloris && (
        <BulleAnne>
          <span className="font-medium">Votre lit a sa couleur. Dernière touche : les pieds, assortis à votre tissu et à votre sol.</span>
        </BulleAnne>
      )}
      <p className="text-sm text-navy">D&apos;abord la hauteur</p>
      <Choix valeurs={hauteurs} valeur={compo.hauteurPieds} libelle={(h) => `${h} cm`} onChoisir={(h) => maj({ hauteurPieds: h, piedsRef: null })} aria="Hauteur des pieds" />
      {compo.hauteurPieds && (
        <div className="adl-entree flex flex-col gap-2">
          {modeles.map((p) => (
            <CarteOption
              key={p.vue.ref}
              // Le prix du lit (B21) : avec deux sommiers, « 8 pieds (2 jeux de 4) · 96 € ».
              vue={{ ...p.vue, prix: p.vue.prix === null ? null : p.vue.prix * (deux ? 2 : 1) }}
              titre={`Pieds ${sansPieds(p.vue.nom)}`}
              description={deux ? "8 pieds (2 jeux de 4)" : "Jeu de 4 pieds"}
              prixEpeda
              pastille={TEINTES_PIEDS[p.teinte] ?? "#8E8C88"}
              coche={compo.piedsRef === p.vue.ref}
              onToggle={() => maj({ piedsRef: compo.piedsRef === p.vue.ref ? null : p.vue.ref })}
            />
          ))}
        </div>
      )}
      {choisi && (
        <div key={choisi.vue.ref} className="adl-entree flex flex-col gap-2">
          <BulleAnne>
            {choisi.hauteur === 20 && <>Des pieds de 20 cm : l&apos;aspirateur passera dessous, il vous en sera reconnaissant. </>}
            <span className="font-medium">Vos pieds sont choisis : {libellePieds(choisi, deux)}. Votre lit est complet.</span>
          </BulleAnne>
          {hauteur !== null && <AlerteHauteur compo={compo} o={o} maj={maj} hauteur={hauteur} />}
        </div>
      )}
    </div>
  );
}

function EtapeTete({ compo, o, maj }: PropsEtape) {
  const tete = teteChoisie(compo, o);
  // Têtes de lit de la gamme du sommier : une tête Art Déco n'existe pas dans les tissus Dédicace, ni l'inverse.
  const gamme = sommierChoisi(compo, o)?.collection;
  const tetes = gamme ? o.tetes.filter((t) => t.collection === gamme) : o.tetes;
  const base = o.tetes.find((t) => t.vue.ref === compo.teteRef);
  const debordPossible = !!base?.vueDebord;
  const largeur = (v?: VueProduit) => v?.dimension?.match(/^(\d+)/)?.[1];
  const complet = !!(tete && compo.sommierRef && compo.matelasRef);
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
          <BulleAnne key={tete.vue.ref}>
            {/prestige/i.test(tete.vue.nom) ? "La Prestige : votre chambre prend des airs d'hôtel." : `C'est noté : la tête de lit ${tete.vue.nom}.`}
          </BulleAnne>
          {debordPossible && <p className="text-sm text-navy">Sa largeur</p>}
          {debordPossible && (
          <div className="grid gap-2" role="radiogroup" aria-label="Largeur de la tête de lit">
            {[
              { v: false, l: `À la largeur du lit (${largeur(base?.vue)} cm)` },
              { v: true, l: `Plus large que le lit (${largeur(base?.vueDebord)} cm)` },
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
          )}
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
      {!tete && !compo.pasDeTete && <Lien onClick={() => maj({ pasDeTete: true, teteRef: null, etape: 4 })}>Pas de tête de lit</Lien>}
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
  const fin = !!compo.coloris && (!sommier || sommier.coffre);
  return (
    <div className="flex flex-col gap-4">
      <BulleAnne>
        {tete && <span className="block font-medium">Votre tête de lit est choisie : la tête de lit {tete.vue.nom}. Passons au coloris de votre ensemble.</span>}
        Le coloris habille {quoi}
        {sommier && tete ? ", assortis" : ""}.
      </BulleAnne>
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
      {compo.coloris && (
        <BulleAnne key={`r${compo.coloris}`}>
          {reactionColoris(compo.coloris)}
          {fin && <span className="block font-medium">Votre lit a sa couleur. Il est complet.</span>}
        </BulleAnne>
      )}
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
  const n = Object.entries(couches).filter(([k, v]) => v && !(k === "Pieds" && sommierChoisi(compo, options)?.coffre)).length;
  const total = useCompte(totalMonLit(etat));
  const conseille = totalConseilleMonLit(etat);
  const sommier = sommierChoisi(compo, options);
  const dessin = (
    <DessinLit
      couches={{ sommier: !!sommier, pieds: couches.Pieds, tete: !!compo.teteRef, deux: sommier?.deux, coffre: sommier?.coffre }}
      teinte={teinte(compo.coloris)}
      teinteTete={teinte(colorisDeLaTete(compo))}
      teintePieds={TEINTES_PIEDS[options.pieds.find((p) => p.vue.ref === compo.piedsRef)?.teinte ?? ""]}
      className={compact ? "h-10 w-[72px] shrink-0" : "w-full"}
    />
  );
  const [profilOuvert, setProfilOuvert] = useState(false);
  // Le segment « protection » seulement si le protège-matelas est offert (19/12/2026, 23 h 30).
  // Avec un coffre, pas de pieds : le lit est complet à 4 sur 4 (5.1).
  const segments = COUCHES.filter((c) => (c !== "Protection" || couches.Protection) && !(c === "Pieds" && sommier?.coffre));
  const hauteur = hauteurLit(compo, options);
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
              {compo.matelasRef ? ` · ${n} sur ${sommier?.coffre ? 4 : 5}` : ""}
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
      {hauteur !== null && (
        <p className="flex items-center gap-2 text-sm text-navy">
          <span aria-hidden className="inline-block h-4 w-px bg-gold" />
          Hauteur de votre lit : environ {hauteur} cm
        </p>
      )}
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
  onDemander,
}: {
  onDemander?: (texte: string) => void;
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
  const coffre = !!sommierChoisi(compo, options)?.coffre;
  const tete = !!compo.teteRef;
  const aColorer = sommier || tete; // matelas seul : pas de coloris (A4)
  const faites: Record<number, boolean> = { 1: true, 2: sommier, 3: tete, 4: !!compo.coloris, 5: !!compo.piedsRef };
  // Étapes sautées : en pointillés, « Facultatif » (5.1).
  const sautees: Record<number, boolean> = { 2: !sommier && etape > 2, 3: !!compo.pasDeTete || (!tete && etape > 3), 4: !aColorer && etape > 3, 5: !sommier && etape > 2 };
  // Nouvel ordre : sommier → tête de lit → coloris → pieds. Sans sommier ou avec un coffre, pas d'étape pieds.
  const suivante = (e: number): number | null => {
    if (e === 2) return 3;
    if (e === 3) return aColorer ? 4 : null;
    if (e === 4) return sommier && !coffre ? 5 : null;
    return null;
  };
  const prochaine = suivante(etape);
  const manqueColoris = aColorer && !compo.coloris;
  const manquePieds = etape === 5 && sommier && !coffre && !compo.piedsRef;
  const bloque = (etape >= 4 && manqueColoris) || manquePieds || (!prochaine && manqueColoris);
  const question = compo.gardeSommier === undefined;
  // 1.10 : le budget dépassé, une seule fois, au moment où le total dépasse le haut de la fourchette.
  const budget = etat.profil.budget ?? "";
  const nombres = [...budget.replace(/(\d)\s(?=\d{3})/g, "$1").matchAll(/\d+/g)].map((x) => Number(x[0]));
  const plafond = /^plus/i.test(budget.trim()) ? null : (nombres.at(-1) ?? null);
  const totalLit = totalMonLit(etat);
  const ecart = plafond ? totalLit - plafond : 0;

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
          {/* A5 (21/12/2026) : le matelas seul n'est jamais une impasse ; plus de question « vous gardez votre sommier ? » (B12). */}
          <BulleAnne>Votre matelas est dans votre lit. On passe à la livraison, ou vous voulez le compléter ?</BulleAnne>
          {question ? (
            <Paire
              gauche={{ l: "Compléter mon lit", f: () => onMaj({ gardeSommier: false, etape: 2 }) }}
              droite={{
                l: "Passer à la livraison",
                f: () => {
                  onMaj({ gardeSommier: true });
                  onCommander();
                },
              }}
            />
          ) : (
            <>
              <BulleAnne>
                C&apos;est noté : on se concentre sur votre matelas. Une franchise : un sommier fatigué use un matelas neuf. Avec un sommier Epeda, la
                garantie passe de 7 à 10 ans.
              </BulleAnne>
              <button onClick={onCommander} className="min-h-12 w-full rounded-full bg-navy px-6 text-[15px] font-medium text-ivory">
                Passer à la livraison
              </button>
              <Lien onClick={() => onMaj({ gardeSommier: false, etape: 2 })}>Compléter mon lit</Lien>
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
            <Progression etape={etape} faites={faites} sautees={sautees} sansPieds={coffre} allerA={allerA} />
            <div>
              <h2 className="font-serif text-[32px] leading-tight text-navy">
                Votre lit prend forme · <i>{TITRES_ETAPES[etape - 1]}</i>
              </h2>
              <p className="mt-2 text-sm text-graphite">
                {dimensionLisible(compo.dimension)} ·{" "}
                <button onClick={onChangerTaille} className="text-gold-deep underline underline-offset-4">
                  changer la taille
                </button>
              </p>
            </div>
            {ecart > 0 && !compo.budgetVu && (
              <div className="adl-entree flex flex-col gap-2">
                <BulleAnne>Votre lit dépasse de {euros(ecart)} le budget que vous m&apos;aviez donné. Je vous montre une version qui y rentre ?</BulleAnne>
                <Paire
                  gauche={{ l: "Non, ça me va", f: () => onMaj({ budgetVu: true }) }}
                  droite={{
                    l: "Oui, montrez-moi",
                    f: () => {
                      onMaj({ budgetVu: true });
                      onDemander?.(`Oui, montrez-moi une version de mon lit qui rentre dans mon budget (${budget}).`);
                    },
                  }}
                />
              </div>
            )}
            <div key={etape} className="adl-entree">
              {etape === 2 && <EtapeSommier compo={compo} o={options} maj={onMaj} aimeMoelleux={aimeMoelleux} accesDifficile={accesDifficile} />}
              {etape === 3 && <EtapeTete compo={compo} o={options} maj={onMaj} />}
              {etape === 4 && <EtapeColoris compo={compo} o={options} maj={onMaj} />}
              {etape === 5 && <EtapePieds compo={compo} o={options} maj={onMaj} />}
            </div>
          </div>
        </div>

        {/* Mobile : barre du bas (petit dessin, segment, total) ; un toucher ouvre « Mon lit » */}
        <div className="border-t border-linen bg-white">
          <div className="mx-auto flex w-full max-w-2xl flex-col gap-3 px-5 py-3 md:px-8">
            <div className="md:hidden">
              <MonLitQuiSeConstruit compo={compo} options={options} etat={etat} retrait={retrait} compact onOuvrir={onOuvrirMonLit} />
            </div>
            {/* Le bouton nomme l'étape qui suit vraiment (B22) ; inactif sans coloris (A4) ou sans pieds, jamais caché. */}
            <button
              onClick={() => !bloque && (prochaine ? allerA(prochaine) : onCommander())}
              aria-disabled={bloque}
              className={cn(
                "min-h-12 w-full rounded-full px-6 text-[15px] font-medium",
                bloque ? "cursor-not-allowed bg-linen text-graphite" : "bg-navy text-ivory"
              )}
            >
              {prochaine ? `Étape suivante : ${TITRES_ETAPES[prochaine - 1]}` : "Mon lit est composé"}
            </button>
            {bloque && (
              <p className="-mt-1 text-center text-xs text-graphite" role="status">
                {manqueColoris && etape >= 4 ? "Choisissez le coloris de votre sommier et de votre tête de lit." : manquePieds ? "Choisissez vos pieds : ils fixent la hauteur de votre lit." : "Choisissez le coloris de votre sommier et de votre tête de lit."}
              </p>
            )}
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
