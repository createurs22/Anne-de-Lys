"use client";

// Le mode projet (prompt CTO du 19/12/2026, 1 h 25, section 4 ; maquettes « Le mode projet » de la DA).
// Il démarre dès que le matelas est choisi. Étapes numérotées : Matelas ✓ · Sommier et pieds · Coloris ·
// Tête de lit · Protection. Rien n'est coché d'avance : le client ajoute lui-même chaque élément.
// Le chat reste disponible (« Une question ? »). « Mon lit » reste collé en bas, avec les cadeaux.
import { Check, Gift } from "lucide-react";
import { prixLivraison } from "@/lib/livraison";
import { useMemo } from "react";
import { cn } from "@/lib/utils";
import { avecArticle, dimensionLisible, euros, type VueProduit, cm } from "@/lib/vue-produit";
import { totalConseilleMonLit, totalMonLit, type EtatMonLit } from "@/lib/mon-lit";
import {
  COUCHES,
  couchesRemplies,
  ETAPES,
  HAUTEURS_PIEDS,
  nomTissu,
  phraseSommier,
  sommierChoisi,
  SOMMIERS_INFO,
  TISSUS,
  type Compo,
  type OptionsProjet,
} from "@/lib/projet";
import { BulleAnne } from "@/components/anne/bulles";
import { PhotoProduit } from "@/components/anne/carte-produit";
import { PrixAnne } from "@/components/anne/prix-anne";
import { Cadeaux } from "./cadeaux";

const majuscule = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

// Une option à cocher : photo, étiquette, nom, description, prix.
function CarteOption({
  vue,
  etiquette,
  description,
  coche,
  onToggle,
  prixEpeda = false,
  pastille,
}: {
  vue: VueProduit;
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
        <span className="text-[15px] font-medium text-navy">{vue.nom}</span>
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

function EtapeSommier({
  compo,
  o,
  aimeMoelleux,
  accesDifficile,
  maj,
}: {
  compo: Compo;
  o: OptionsProjet;
  aimeMoelleux: boolean;
  accesDifficile: boolean;
  maj: (c: Partial<Compo>) => void;
}) {
  const conseille = o.sommiers[0];
  const sommier = sommierChoisi(compo, o);
  const deuxFormats = o.sommiers.some((s) => s.vueJumeles);
  const format = compo.sommierFormat ?? (accesDifficile ? "deux" : "un");
  const vueFormat = (s: (typeof o.sommiers)[number]) => (format === "deux" && s.vueJumeles ? s.vueJumeles : s.vue);
  const largeurJumele = conseille?.vueJumeles?.dimension?.match(/^2x(\d+)x(\d+)$/);
  const hauteurs = HAUTEURS_PIEDS.filter((h) => o.pieds.some((p) => p.hauteur === h));
  if (!conseille) return <BulleAnne>Je n&apos;ai pas de sommier associé à ce matelas dans ma sélection : passons à la suite.</BulleAnne>;
  return (
    <div className="flex flex-col gap-4">
      <BulleAnne>Composez votre lit complet : je vous offre le protège-matelas, et la livraison jusque dans votre chambre.</BulleAnne>
      <BulleAnne>{phraseSommier(o.matelas.nom, conseille, aimeMoelleux)}</BulleAnne>
      {deuxFormats && largeurJumele && (
        <div className="flex flex-col gap-2">
          <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Un sommier ou deux">
            {(["un", "deux"] as const).map((f) => (
              <button
                key={f}
                role="radio"
                aria-checked={format === f}
                onClick={() => maj({ sommierFormat: f, ...(compo.sommierRef ? { piedsRef: compo.piedsRef } : {}) })}
                className={cn(
                  "min-h-12 rounded-2xl border px-3 text-sm",
                  format === f ? "border-navy bg-navy text-ivory" : "border-linen bg-white text-navy"
                )}
              >
                {f === "un"
                  ? `Un sommier ${dimensionLisible(compo.dimension)}`
                  : `Deux sommiers ${largeurJumele[1]} × ${largeurJumele[2]}`}
              </button>
            ))}
          </div>
          <p className="text-xs text-graphite">
            {accesDifficile
              ? `Avec votre accès, je vous conseille deux sommiers ${largeurJumele[1]} × ${largeurJumele[2]} : ils se montent plus facilement. Le matelas reste un ${dimensionLisible(compo.dimension)}.`
              : `Les deux vont très bien : deux sommiers se montent plus facilement dans un escalier étroit. Le matelas reste un ${dimensionLisible(compo.dimension)}.`}
          </p>
        </div>
      )}
      {!sommier && !compo.gardeSommier && (
        <button
          onClick={() => maj({ sommierRef: conseille.vue.ref, sommierFormat: format, gardeSommier: false })}
          className="min-h-12 w-full rounded-full bg-navy px-6 text-[15px] font-medium text-ivory"
        >
          Ajouter le sommier {conseille.vue.nom} à mon lit
        </button>
      )}
      <div className="flex flex-col gap-2">
        {o.sommiers.map((s) => (
          <CarteOption
            key={s.vue.ref}
            vue={vueFormat(s)}
            etiquette={s.role === "concu" ? "Le sommier conçu pour ce matelas" : `Aussi associé ${avecArticle(o.matelas.nom).replace(/^le /, "au ").replace(/^la /, "à la ").replace(/^l'/, "à l'")}`}
            description={[
              SOMMIERS_INFO[s.vue.ref]?.texte ?? (s.confort && `Confort ${s.confort}`),
              s.hauteurCm && `${cm(s.hauteurCm)}`,
              vueFormat(s).dimension && dimensionLisible(vueFormat(s).dimension!),
            ]
              .filter(Boolean)
              .join(" · ")}
            coche={compo.sommierRef === s.vue.ref}
            onToggle={() =>
              maj(compo.sommierRef === s.vue.ref ? { sommierRef: null, piedsRef: null } : { sommierRef: s.vue.ref, sommierFormat: format, gardeSommier: false })
            }
          />
        ))}
        <p className="text-xs text-graphite">Garantie portée à 10 ans avec un sommier Epeda.</p>
      </div>
      {!sommier &&
        (compo.gardeSommier ? (
          <BulleAnne>
            C&apos;est possible, je vous dois la franchise : un sommier fatigué use un matelas neuf, et si l&apos;usure vient du
            sommier, Epeda peut refuser la garantie. Avec un sommier Epeda, elle passe à 10 ans.
          </BulleAnne>
        ) : (
          <Lien onClick={() => maj({ gardeSommier: true, sommierRef: null, piedsRef: null })}>Je garde mon sommier</Lien>
        ))}

      {sommier && (
        <section className="adl-entree flex flex-col gap-3 border-t border-linen pt-4">
          <p className="font-serif text-[28px] leading-none text-navy">Ses pieds</p>
          <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Hauteur des pieds">
            {hauteurs.map((h) => (
              <button
                key={h}
                role="radio"
                aria-checked={compo.hauteurPieds === h}
                onClick={() => maj({ hauteurPieds: h, piedsRef: null })}
                className={cn(
                  "min-h-11 rounded-full border px-5 text-sm",
                  compo.hauteurPieds === h ? "border-navy bg-navy text-ivory" : "border-linen bg-white text-navy"
                )}
              >
                {h} cm
              </button>
            ))}
          </div>
          {compo.hauteurPieds && (
            <div className="flex flex-col gap-2">
              {o.pieds
                .filter((p) => p.hauteur === compo.hauteurPieds)
                .map((p) => (
                  <CarteOption
                    key={p.vue.ref}
                    vue={{ ...p.vue, nom: p.vue.nom.replace(/^Pieds /, "").replace(/ \(jeu de 4\)$/, "") }}
                    description={sommier.deux ? "2 jeux de 4 pieds" : "Jeu de 4 pieds"}
                    prixEpeda
                    pastille={TEINTES_PIEDS[p.teinte] ?? "#8E8C88"}
                    coche={compo.piedsRef === p.vue.ref}
                    onToggle={() => maj({ piedsRef: compo.piedsRef === p.vue.ref ? null : p.vue.ref })}
                  />
                ))}
            </div>
          )}
          <p className="text-xs text-graphite">Un sol en chêne clair appelle souvent des pieds en bois clair.</p>
        </section>
      )}
    </div>
  );
}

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

function EtapeColoris({ compo, o, maj }: { compo: Compo; o: OptionsProjet; maj: (c: Partial<Compo>) => void }) {
  return (
    <div className="flex flex-col gap-4">
      <BulleAnne>
        Choisissez le coloris de votre ensemble : il habille {compo.sommierRef ? "le sommier et la tête de lit" : "la tête de lit"}.
      </BulleAnne>
      <div className="grid grid-cols-6 gap-3 sm:grid-cols-8" role="radiogroup" aria-label="Coloris">
        {o.coloris.map((c) => (
          <button
            key={c}
            role="radio"
            aria-checked={compo.coloris === c}
            aria-label={nomTissu(c)}
            onClick={() => maj({ coloris: c, teteRef: null })}
            className={cn(
              "flex size-11 items-center justify-center justify-self-center rounded-full",
              compo.coloris === c ? "ring-2 ring-navy ring-offset-2 ring-offset-ivory" : "ring-1 ring-linen"
            )}
            style={{ background: TISSUS[c]?.teinte ?? "#CCC" }}
          />
        ))}
      </div>
      {compo.coloris && <p className="adl-entree text-center font-serif text-[32px] leading-none text-navy">{nomTissu(compo.coloris)}</p>}
      <p className="text-xs text-graphite">Teintes indicatives : les vignettes faites sur les nuanciers arrivent.</p>
    </div>
  );
}

function EtapeTete({ compo, o, maj, allerA }: { compo: Compo; o: OptionsProjet; maj: (c: Partial<Compo>) => void; allerA: (e: number) => void }) {
  const dispo = compo.coloris ? o.tetes.filter((t) => t.coloris.includes(compo.coloris!)) : [];
  return (
    <div className="flex flex-col gap-4">
      <BulleAnne>Souhaitez-vous compléter votre ensemble et lui apporter plus de prestance avec une tête de lit ?</BulleAnne>
      {!compo.coloris ? (
        <Lien onClick={() => allerA(3)}>Choisir d&apos;abord le coloris</Lien>
      ) : (
        <>
          <p className="text-sm text-graphite">
            {dispo.length} modèle{dispo.length > 1 ? "s" : ""} existe{dispo.length > 1 ? "nt" : ""} en {nomTissu(compo.coloris)}.
          </p>
          <div className="flex flex-col gap-2">
            {dispo.map((t) => (
              <CarteOption
                key={t.vue.ref}
                vue={t.vue}
                description={[t.vue.epaisseurCm && `${cm(t.vue.epaisseurCm)} d'épaisseur`, "120 cm de haut"].filter(Boolean).join(" · ")}
                coche={compo.teteRef === t.vue.ref}
                onToggle={() => maj({ teteRef: compo.teteRef === t.vue.ref ? null : t.vue.ref, pasDeTete: false })}
              />
            ))}
          </div>
        </>
      )}
      {compo.teteRef && compo.sommierRef && (
        <div className="adl-entree flex flex-col gap-3">
          <BulleAnne>
            Votre lit est complet : on le monte jusque dans votre chambre, on l&apos;installe, et on repart avec l&apos;ancien. C&apos;est offert.
          </BulleAnne>
          <CarteCadeau titre="Livraison dans votre chambre, installation et reprise de l'ancien lit" valeur={prixLivraison(3)} offert="Offerte" />
        </div>
      )}
      {!compo.teteRef && !compo.pasDeTete && <Lien onClick={() => maj({ pasDeTete: true, teteRef: null })}>Pas de tête de lit</Lien>}
      {compo.pasDeTete && !compo.teteRef && <p className="text-sm text-graphite">Pas de tête de lit : c&apos;est noté.</p>}
    </div>
  );
}

// Une carte de cadeau, comme celle du protège-matelas : le nom, sa valeur, « offert ».
function CarteCadeau({ titre, valeur, offert }: { titre: string; valeur: number; offert: string }) {
  return (
    <div className="ml-12 flex items-center gap-3 rounded-[20px] border border-gold bg-white p-4">
      <Gift aria-hidden className="size-5 shrink-0 text-gold-deep" />
      <div className="flex-1">
        <p className="text-[15px] text-navy">{titre}</p>
        <p className="text-xs text-graphite">
          {euros(valeur)} → <b className="font-medium text-navy">{offert}</b>
        </p>
      </div>
    </div>
  );
}

function EtapeProtection({ compo, o, maj }: { compo: Compo; o: OptionsProjet; maj: (c: Partial<Compo>) => void }) {
  const p = o.protection;
  if (!p) return null;
  const offert = !!compo.sommierRef;
  return (
    <div className="flex flex-col gap-4">
      <BulleAnne>
        {offert
          ? "Votre protège-matelas absorbant est offert avec votre sommier. Il arrive avant votre lit."
          : "Un protège-matelas absorbant garde votre matelas comme au premier jour : une tache peut faire refuser la garantie."}
      </BulleAnne>
      <div className="flex items-center gap-3 rounded-[20px] border border-linen bg-white p-4">
        <div className="flex-1">
          <p className="text-[15px] font-medium text-navy">{p.nom}</p>
          <p className="text-xs text-graphite">Molleton 100 % coton · {p.dimension && dimensionLisible(p.dimension)}</p>
          {offert ? (
            <>
              <p className="mt-1 text-sm text-navy">Offert avec votre sommier</p>
              <p className="text-xs text-graphite">Offert · au lieu de {euros(p.prix ?? 0)}, envoyé avant votre lit</p>
            </>
          ) : (
            <p className="mt-1 text-sm text-navy">{euros(p.prix ?? 0)}</p>
          )}
        </div>
        {!offert && (
          <button
            onClick={() => maj({ protection: !compo.protection })}
            aria-pressed={!!compo.protection}
            className={cn(
              "min-h-11 shrink-0 rounded-full px-4 text-sm",
              compo.protection ? "bg-navy text-ivory" : "border border-linen bg-white text-navy"
            )}
          >
            {compo.protection ? "Ajouté" : "Ajouter"}
          </button>
        )}
      </div>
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
  const total = totalMonLit(etat);
  const conseille = totalConseilleMonLit(etat);
  const couches = couchesRemplies(compo);
  const n = Object.values(couches).filter(Boolean).length;
  const suivante = etape < 5 ? ETAPES[etape] : null;
  const faites = useMemo(
    () => ({ 1: true, 2: !!compo.sommierRef || !!compo.gardeSommier, 3: !!compo.coloris, 4: !!compo.teteRef || !!compo.pasDeTete, 5: false }),
    [compo]
  ) as Record<number, boolean>;

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex-1 overflow-y-auto">
        <div className="mx-auto flex w-full max-w-2xl flex-col gap-5 px-5 pb-6 pt-5 md:px-8">
          <div className="flex justify-end">
            <button onClick={onQuestion} className="min-h-11 rounded-full border border-linen bg-white px-4 text-sm text-navy">
              Une question ?
            </button>
          </div>
          <div>
            <h2 className="font-serif text-[36px] leading-none text-navy">
              Votre lit, <i>à composer</i>
            </h2>
            <p className="mt-2 text-sm text-graphite">
              {dimensionLisible(compo.dimension)} ·{" "}
              <button onClick={onChangerTaille} className="text-gold-deep underline underline-offset-4">
                changer la taille
              </button>
            </p>
          </div>

          {/* Les étapes : seule l'étape en cours affiche son nom ; les étapes faites affichent ✓ */}
          <ol className="m-0 flex list-none flex-wrap items-center gap-1.5 p-0" aria-label="Étapes de votre lit">
            {ETAPES.map((nom, i) => {
              const num = i + 1;
              const enCours = num === etape;
              return (
                <li key={nom}>
                  <button
                    onClick={() => num > 1 && allerA(num)}
                    aria-current={enCours ? "step" : undefined}
                    aria-label={`Étape ${num} : ${nom}${faites[num] ? ", faite" : ""}`}
                    className={cn(
                      "flex h-11 min-w-11 items-center justify-center gap-2 whitespace-nowrap rounded-full border px-3 text-sm",
                      enCours ? "border-navy bg-navy text-ivory" : faites[num] ? "border-navy bg-white text-navy" : "border-linen bg-white text-graphite"
                    )}
                  >
                    {faites[num] && !enCours ? <Check className="size-4" aria-hidden /> : <span>{num}</span>}
                    {enCours && <span>{nom}</span>}
                  </button>
                </li>
              );
            })}
          </ol>

          <div key={etape} className="adl-entree">
            {etape === 2 && <EtapeSommier compo={compo} o={options} aimeMoelleux={aimeMoelleux} accesDifficile={accesDifficile} maj={onMaj} />}
            {etape === 3 && <EtapeColoris compo={compo} o={options} maj={onMaj} />}
            {etape === 4 && <EtapeTete compo={compo} o={options} maj={onMaj} allerA={allerA} />}
            {etape === 5 && <EtapeProtection compo={compo} o={options} maj={onMaj} />}
          </div>
        </div>
      </div>

      {/* « Mon lit » collé en bas */}
      <div className="border-t border-linen bg-white">
        <div className="mx-auto flex w-full max-w-2xl flex-col gap-3 px-5 py-3 md:px-8">
          <button onClick={onOuvrirMonLit} className="flex items-end justify-between gap-3 text-left" aria-label="Ouvrir Mon lit">
            <span>
              <span className="block text-[11px] font-medium tracking-[0.16em] text-gold-deep">
                MON LIT · {n} COUCHE{n > 1 ? "S" : ""} SUR 5
              </span>
              <span className="mt-1 flex gap-1" aria-hidden>
                {/* Les couches se remplissent dans l'ordre, de gauche à droite */}
                {COUCHES.map((c, i) => (
                  <span key={c} className={cn("h-1 w-8 rounded-full", i < n ? "bg-gold" : "bg-linen")} />
                ))}
              </span>
            </span>
            <PrixAnne prix={total} prixConseille={conseille} taille="ligne" align="end" />
          </button>
          <Cadeaux compo={compo} options={options} retrait={retrait} />
          <button
            onClick={() => (suivante ? allerA(etape + 1) : onCommander())}
            className="min-h-12 w-full rounded-full bg-navy px-6 text-[15px] font-medium text-ivory"
          >
            {suivante ? `Étape suivante : ${majuscule(suivante.toLowerCase())}` : "Voir mon lit et commander"}
          </button>
        </div>
      </div>
    </div>
  );
}
