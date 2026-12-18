"use client";

// Panneau « Mon lit » (maquette du 18/12/2026, page 1, écran 4).
import { Check, Pencil, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { estPiste, type EtatMonLit, type LigneMonLit } from "@/lib/mon-lit";
import { cn } from "@/lib/utils";
import { dimensionLisible, euros, type VueProduit } from "@/lib/vue-produit";
import { lireConfort } from "@/components/anne/echelle-confort";
import { SchemaCouches, type CleCouche } from "./couches";

const ETIQUETTE: Record<string, string> = {
  tete_de_lit: "Tête de lit",
  protection: "Protection",
  matelas: "Matelas",
  sommier: "Sommier",
  pieds: "Pieds",
  surmatelas: "Surmatelas",
  oreiller: "Oreiller",
  couette: "Couette",
  pack: "Ensemble",
  service: "Livraison",
};
const ORDRE = ["tete_de_lit", "protection", "matelas", "pack", "surmatelas", "sommier", "pieds", "oreiller", "couette", "service"];

const LIBELLES_PROFIL: Record<string, string> = {
  probleme: "Ce qui ne va pas",
  dormeurs: "Qui dort",
  dimension: "Dimension",
  confort: "Confort",
  position: "Position",
  budget: "Budget",
  acces: "Accès",
  logement: "Logement",
  chambres: "Chambres",
  chambre: "Cette chambre",
};

export type StatutEnregistrement = "non" | "ok" | "local" | "erreur";

export function nomParDefaut(etat?: EtatMonLit) {
  return etat?.profil?.chambre ? `Le lit de la ${etat.profil.chambre}` : "Mon lit";
}

export function sousTitreLit(etat?: EtatMonLit) {
  const p = etat?.profil ?? {};
  return [p.dimension && dimensionLisible(p.dimension.replace(/\s/g, "")), p.dormeurs, p.chambre].filter(Boolean).join(" · ");
}

// Valeurs de la fiche matelas, toutes tirées du catalogue (rien d'inventé).
function ficheMatelas(v: VueProduit): { k: string; v: string }[] {
  const c = lireConfort(v.confort);
  const mot = (x: number | null) => (x === null ? null : x < 0.3 ? "moelleux" : x < 0.65 ? "équilibré" : "ferme");
  const conf = v.confort?.match(/accueil\s+([^,]+)/i)?.[1];
  const sout = v.confort?.match(/soutien\s+([^,]+)/i)?.[1];
  return [
    { k: "Accueil", v: conf ?? mot(c.accueil) },
    { k: "Soutien", v: sout ?? mot(c.soutien) },
    { k: "Épaisseur", v: v.epaisseurCm ? `${v.epaisseurCm} cm` : null },
    { k: "Collection", v: `${v.marque} ${v.collection}` },
    { k: "Fabrication", v: v.fabriqueEnFrance ? "France (Normandie)" : null },
  ].filter((x): x is { k: string; v: string } => !!x.v);
}

function CarteLigne({ ligne, onChoisir }: { ligne: LigneMonLit; onChoisir?: (l: LigneMonLit) => void }) {
  const [ouvert, setOuvert] = useState(false);
  const [vue, setVue] = useState<VueProduit | null>(null);
  const piste = estPiste(ligne);
  const ouvrable = ligne.categorie === "matelas";

  useEffect(() => {
    if (!ouvert || vue || !ouvrable) return;
    const q = new URLSearchParams({ ref: ligne.ref, ...(ligne.dimension ? { dimension: ligne.dimension } : {}) });
    fetch(`/api/produit?${q}`)
      .then((r) => (r.ok ? r.json() : null))
      .then(setVue)
      .catch(() => null);
  }, [ouvert, vue, ouvrable, ligne.ref, ligne.dimension]);

  const prix = ligne.prixUnitaire === 0 ? "Offert" : euros(ligne.prixUnitaire * (ligne.quantite ?? 1));
  const contenu = (
    <>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="text-[11px] font-medium tracking-[0.16em] text-gold-deep">
          {(ETIQUETTE[ligne.categorie] ?? ligne.categorie).toUpperCase()}
          {piste && <span className="block tracking-normal text-graphite normal-case">Première piste d&apos;Anne · pas encore choisi</span>}
        </span>
        <span className="text-[15px] font-medium text-navy">
          {ligne.quantite > 1 ? `${ligne.quantite} × ` : ""}
          {ligne.nom}
        </span>
        {ligne.dimension && <span className="text-xs text-graphite">{dimensionLisible(ligne.dimension)} cm</span>}
      </span>
      <span className={cn("whitespace-nowrap", piste ? "text-sm text-graphite" : "text-[15px] font-medium text-navy")}>{prix}</span>
    </>
  );

  return (
    <li
      className={cn(
        "adl-pose overflow-hidden rounded-2xl bg-white",
        piste ? "border border-dashed border-gold" : "border border-linen"
      )}
    >
      {ouvrable ? (
        <button
          onClick={() => setOuvert((o) => !o)}
          aria-expanded={ouvert}
          className="flex min-h-16 w-full items-center gap-3 px-4 py-3 text-left"
        >
          {contenu}
        </button>
      ) : (
        <div className="flex min-h-16 items-center gap-3 px-4 py-3">{contenu}</div>
      )}
      {ouvrable && ouvert && (
        <div className="adl-entree flex flex-col gap-3 px-4 pb-4">
          <span className="h-px bg-linen" />
          {vue &&
            ficheMatelas(vue).map((f) => (
              <div key={f.k} className="flex justify-between gap-4 text-sm">
                <span className="text-graphite">{f.k}</span>
                <span className="text-right text-navy">{f.v}</span>
              </div>
            ))}
          <p className="text-sm italic leading-normal text-graphite">{ligne.pourquoi}</p>

        </div>
      )}
      {!ouvrable && ligne.categorie !== "service" && ligne.pourquoi && (
        <p className="-mt-1 px-4 pb-3 text-sm leading-snug text-graphite">{ligne.pourquoi}</p>
      )}
      {piste && onChoisir && (
        <div className="px-4 pb-3">
          <button
            onClick={() => onChoisir(ligne)}
            className="min-h-11 rounded-full border border-gold px-4 text-sm text-navy hover:bg-ivory"
          >
            C&apos;est celui-là
          </button>
        </div>
      )}
    </li>
  );
}

// « Je vous garde votre lit ? » : e-mail → lien de connexion (existant), qui rattache le lit au compte.
function GarderMonLit({
  connecte,
  enregistre,
  onEnregistrer,
  retour,
}: {
  connecte: boolean;
  enregistre: StatutEnregistrement;
  onEnregistrer: () => Promise<void>;
  retour: string;
}) {
  const [email, setEmail] = useState("");
  const [etape, setEtape] = useState<"saisie" | "envoi" | "envoye" | "erreur">("saisie");
  const [message, setMessage] = useState("");

  if (enregistre === "ok")
    return (
      <div className="flex items-center justify-between rounded-[20px] bg-navy px-5 py-4 text-sm text-ivory">
        <span className="flex items-center gap-2">
          <Check className="size-4 text-gold-light" aria-hidden /> Votre lit est gardé.
        </span>
        <Link href="/projets" className="underline underline-offset-4">
          Mes projets
        </Link>
      </div>
    );

  return (
    <div className="rounded-[20px] bg-navy px-5 py-5 text-ivory">
      <p className="font-serif text-[28px] leading-tight">
        Je vous garde <i>votre lit</i> ?
      </p>
      {connecte ? (
        <>
          <p className="mt-1 text-sm text-ivory/80">Il vous attendra dans vos projets, prêt à être commandé.</p>
          <button
            onClick={onEnregistrer}
            className="mt-4 min-h-11 w-full rounded-full bg-ivory text-sm font-medium text-navy"
          >
            Garder mon lit
          </button>
        </>
      ) : etape === "envoye" ? (
        <p className="mt-2 text-sm text-ivory/90">
          C&apos;est noté. Ouvrez le lien que je viens d&apos;envoyer à {email} : votre lit vous y attendra.
        </p>
      ) : (
        <form
          className="mt-3 flex flex-col gap-3"
          onSubmit={async (e) => {
            e.preventDefault();
            setEtape("envoi");
            await onEnregistrer(); // d'abord sur l'appareil : rien ne se perd
            const r = await fetch("/api/auth/lien", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ email, retour }),
            }).catch(() => null);
            const d = r ? await r.json().catch(() => ({})) : {};
            if (r?.ok) setEtape("envoye");
            else {
              setMessage(d.erreur ?? "L'envoi a échoué. Réessayez dans un instant.");
              setEtape("erreur");
            }
          }}
        >
          <label className="text-sm text-ivory/80" htmlFor="garder-email">
            Votre e-mail
          </label>
          <input
            id="garder-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="vous@exemple.fr"
            className="min-h-11 rounded-full border border-ivory/30 bg-transparent px-4 text-[15px] text-ivory outline-none placeholder:text-ivory/50 focus:border-gold-light"
          />
          <button
            type="submit"
            disabled={etape === "envoi"}
            className="min-h-11 rounded-full bg-ivory text-sm font-medium text-navy disabled:opacity-60"
          >
            {etape === "envoi" ? "Un instant…" : "Garder mon lit"}
          </button>
          {etape === "erreur" && <p className="text-xs text-gold-light">{message}</p>}
          <p className="text-[11px] text-ivory/70">Un lien suffit, pas de mot de passe. Aucune relance sans votre accord.</p>
        </form>
      )}
    </div>
  );
}

export function PanneauMonLit({
  etat,
  nom,
  onRenommer,
  total,
  enregistre,
  connecte,
  retour,
  onEnregistrer,
  onFermer,
  onChoisirLigne,
}: {
  etat?: EtatMonLit;
  nom?: string;
  onRenommer: (nom: string) => void;
  total: number;
  enregistre: StatutEnregistrement;
  connecte: boolean;
  retour: string;
  onEnregistrer: () => Promise<void>;
  onFermer: () => void;
  onChoisirLigne?: (l: LigneMonLit) => void;
}) {
  const [edition, setEdition] = useState(false);
  const titre = nom || nomParDefaut(etat);
  const lignes = [...(etat?.lignes ?? [])].sort((a, b) => ORDRE.indexOf(a.categorie) - ORDRE.indexOf(b.categorie));
  const presentes = new Set<CleCouche>(
    lignes
      .filter((l) => !estPiste(l))
      .flatMap((l) => (l.categorie === "pack" ? ["matelas", "sommier"] : [l.categorie])) as CleCouche[]
  );
  const pisteMatelas = lignes.some((l) => estPiste(l) && l.categorie === "matelas");
  const profil = Object.entries(etat?.profil ?? {}).filter(([, v]) => v);
  const sousTitre = sousTitreLit(etat);

  return (
    <div className="flex min-h-0 flex-1 flex-col bg-ivory">
      <div className="flex justify-center pt-2 lg:hidden">
        <span className="h-1 w-10 rounded-sm bg-input" />
      </div>
      <div className="flex-1 overflow-y-auto px-5 pb-6 pt-4 lg:px-6 lg:pt-6">
        <div className="mb-4 flex flex-col gap-1.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium tracking-[0.18em] text-gold-deep">MON LIT</span>
            <button onClick={onFermer} aria-label="Fermer" className="flex size-11 items-center justify-center text-navy lg:hidden">
              <X className="size-5" />
            </button>
          </div>
          <div className="flex items-start justify-between gap-3">
            {edition ? (
              <form
                className="flex-1"
                onSubmit={(e) => {
                  e.preventDefault();
                  const v = new FormData(e.currentTarget).get("nom");
                  onRenommer(String(v ?? "").trim());
                  setEdition(false);
                }}
              >
                <label htmlFor="nom-lit" className="sr-only">
                  Nom de votre lit
                </label>
                <input
                  id="nom-lit"
                  name="nom"
                  autoFocus
                  defaultValue={titre}
                  maxLength={60}
                  onBlur={(e) => {
                    onRenommer(e.target.value.trim());
                    setEdition(false);
                  }}
                  className="w-full border-b border-gold bg-transparent font-serif text-[32px] leading-tight text-navy outline-none"
                />
              </form>
            ) : (
              <h2 className="font-serif text-[32px] leading-[1.05] text-navy">{titre}</h2>
            )}
            {!edition && (
              <button
                onClick={() => setEdition(true)}
                aria-label="Renommer le lit"
                className="flex size-11 shrink-0 items-center justify-center rounded-full border border-linen bg-white"
              >
                <Pencil className="size-4 text-navy" aria-hidden />
              </button>
            )}
          </div>
          {sousTitre && <span className="text-[13px] text-graphite">{sousTitre}</span>}
        </div>

        {!etat ? (
          <div className="mt-8 text-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/anne-de-lys-embleme-or.svg" alt="" className="mx-auto mb-5 size-20 opacity-70" />
            <p className="font-serif text-2xl text-navy">Votre lit se dessine ici.</p>
            <p className="mx-auto mt-2 max-w-[260px] text-sm text-graphite">
              Au fil de la conversation, Anne y note ce qu&apos;elle comprend de vous et les produits retenus.
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-[18px]">
            <SchemaCouches presentes={presentes} pisteMatelas={pisteMatelas} />

            {lignes.length > 0 && (
              <ul className="flex flex-col gap-2">
                {lignes.map((l, i) => (
                  <CarteLigne key={`${l.ref}-${l.choisi ? "c" : "p"}-${i}`} ligne={l} onChoisir={onChoisirLigne} />
                ))}
              </ul>
            )}

            {profil.length > 0 && (
              <details className="rounded-2xl border border-linen bg-white px-4 py-3">
                <summary className="cursor-pointer text-[11px] font-medium tracking-[0.16em] text-gold-deep">
                  ANNE RETIENT
                </summary>
                <dl className="mt-3 space-y-1.5 text-sm">
                  {profil.map(([k, v]) => (
                    <div key={k} className="flex gap-2">
                      <dt className="w-32 shrink-0 text-graphite">{LIBELLES_PROFIL[k] ?? k}</dt>
                      <dd className="text-navy">{v}</dd>
                    </div>
                  ))}
                </dl>
              </details>
            )}

            {etat.aVerifier && etat.aVerifier.length > 0 && (
              <div className="rounded-2xl border border-linen bg-white px-4 py-3">
                <p className="mb-1.5 text-[11px] font-medium tracking-[0.16em] text-gold-deep">À VÉRIFIER AVANT DE COMMANDER</p>
                <ul className="list-disc space-y-1 pl-4 text-sm text-graphite">
                  {etat.aVerifier.map((v) => (
                    <li key={v}>{v}</li>
                  ))}
                </ul>
              </div>
            )}

            {total > 0 && (
              <div className="flex flex-col gap-1 px-1">
                <div className="flex items-baseline justify-between">
                  <span className="text-sm text-graphite">Total</span>
                  <span className="font-serif text-[32px] leading-none text-navy">{euros(total)}</span>
                </div>
                <p className="text-xs text-graphite">
                  Prix TTC, éco-participation incluse. 100 nuits pour l&apos;adopter.
                  {pisteMatelas && " Les pistes d'Anne s'ajoutent au total quand vous les choisissez."}
                </p>
              </div>
            )}

            {lignes.length > 0 && (
              <GarderMonLit connecte={connecte} enregistre={enregistre} onEnregistrer={onEnregistrer} retour={retour} />
            )}
            {enregistre === "local" && (
              <p className="text-center text-[11px] text-graphite">Enregistré sur cet appareil.</p>
            )}
            {enregistre === "erreur" && (
              <p className="text-center text-xs text-destructive">
                L&apos;enregistrement n&apos;a pas fonctionné sur ce navigateur (navigation privée ?).
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

// Résumé collant en bas de l'écran (mobile) : « Mon lit · première piste · Bassinot · Suite 2×80 — 3 305 € ».
export function ResumeMonLit({ etat, total, onOuvrir }: { etat?: EtatMonLit; total: number; onOuvrir: () => void }) {
  const lignes = (etat?.lignes ?? []).filter((l) => l.categorie !== "service");
  const piste = lignes.some(estPiste);
  const noms = lignes.map((l) => (l.categorie === "sommier" && l.dimension?.startsWith("2x") ? `${l.nom} 2×80` : l.nom));
  return (
    <button
      onClick={onOuvrir}
      className="flex min-h-14 w-full items-center gap-3 border-t border-linen bg-white px-5 py-2.5 text-left lg:hidden"
    >
      <span className="min-w-0 flex-1">
        <span className="block text-[11px] font-medium tracking-[0.16em] text-gold-deep">
          MON LIT{piste ? " · PREMIÈRE PISTE" : ""}
        </span>
        <span className="block truncate text-sm text-navy">{noms.length ? noms.join(" · ") : "Votre lit se dessine ici"}</span>
      </span>
      {total > 0 && <span className="font-serif text-[24px] text-navy">{euros(total)}</span>}
    </button>
  );
}
