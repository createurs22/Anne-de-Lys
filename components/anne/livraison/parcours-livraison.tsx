"use client";

// De la composition au récapitulatif (prompt complet de la DA du 19/12/2026, 18 h, sections 7.1 et 7.2) :
// la bascule, la carte « Votre livraison », le code postal d'abord, la carte « Vos coordonnées », la relecture.
// Le champ de saisie du chat n'existe pas ici : il est masqué tant que la carte est ouverte.
import { ArrowLeft, ArrowRight } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { ENGAGEMENTS, MESSAGE_DEMANDE_ILE, phraseZone, zoneDe, type Engagement } from "@/lib/livraison-config";
import { erreurChamp, normaliserTel, phraseRelecture, type Champ, type Coordonnees } from "@/lib/coordonnees";
import { AvatarAnne, BulleAnne, BulleClient } from "@/components/anne/bulles";
import { FleurDeLys } from "@/components/anne/prix-anne";

export type Prerempli = { email?: string; acces?: string; residenceSecondaire?: boolean };
type Brouillon = Partial<Coordonnees> & { codePostal?: string };
type Saisie = Omit<Coordonnees, "relu">;

function IconeEngagement({ i }: { i: Engagement["icone"] }) {
  const p = { fill: "none", stroke: "#162442", strokeWidth: 1.5, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  return (
    <svg viewBox="0 0 24 24" className="size-6 shrink-0" aria-hidden>
      {i === "escalier" && <path d="M3 20h5v-5h5v-5h5V5h3" {...p} />}
      {i === "calendrier" && (
        <g {...p}>
          <rect x="4" y="5" width="16" height="15" rx="2" />
          <path d="M4 10h16M9 3v4M15 3v4" />
          <path d="M9 15l2 2 4-4" stroke="#A68234" />
        </g>
      )}
      {i === "livreurs" && (
        <g {...p}>
          <circle cx="8" cy="7" r="2.5" />
          <circle cx="16" cy="7" r="2.5" />
          <path d="M4 20v-5a4 4 0 0 1 8 0v5M12 20v-5a4 4 0 0 1 8 0v5" />
        </g>
      )}
      {i === "telephone" && (
        <g {...p}>
          <rect x="7" y="3" width="10" height="18" rx="2" />
          <path d="M11 18h2" stroke="#A68234" />
        </g>
      )}
      {i === "coche" && (
        <g {...p}>
          <circle cx="12" cy="12" r="8.5" />
          <path d="M8.5 12l2.5 2.5 4.5-5" stroke="#A68234" />
        </g>
      )}
    </svg>
  );
}

export function Filet({ texte }: { texte: string }) {
  return (
    <div className="flex items-center gap-3" role="separator" aria-label={texte}>
      <span className="h-px flex-1 bg-linen" />
      <span className="text-[11px] font-medium tracking-[0.18em] text-gold-deep">{texte.toUpperCase()}</span>
      <span className="h-px flex-1 bg-linen" />
    </div>
  );
}

function CarteLivraison({ installation }: { installation: boolean }) {
  const lignes = ENGAGEMENTS.filter((e) => e.actif && (!e.seulementInstallation || installation));
  return (
    <div className="ml-12 rounded-[18px] border border-linen bg-white p-5">
      <p className="flex items-center gap-1.5 text-[11px] font-medium tracking-[0.16em] text-gold-deep">
        <FleurDeLys className="size-3.5" /> CE DONT JE M&apos;OCCUPE
      </p>
      <p className="mt-1 font-serif text-[28px] leading-tight text-navy">Votre livraison</p>
      <ul className="m-0 mt-3 flex list-none flex-col gap-3 p-0">
        {lignes.map((e) => (
          <li key={e.id} className="flex items-start gap-3 text-[14px] leading-snug text-graphite">
            <IconeEngagement i={e.icone} />
            <span>{e.texte}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

type Suggestion = { label: string; rue: string; codePostal: string; ville: string; numero: boolean };

// L'API Adresse (Base Adresse Nationale), servie par la Géoplateforme de l'IGN depuis 2025 : gratuite, sans clé.
async function chercherAdresses(q: string, cp?: string): Promise<Suggestion[]> {
  const u = new URL("https://data.geopf.fr/geocodage/search");
  u.searchParams.set("q", q);
  u.searchParams.set("limit", "5");
  u.searchParams.set("autocomplete", "1");
  u.searchParams.set("index", "address");
  if (cp && /^\d{5}$/.test(cp)) u.searchParams.set("postcode", cp);
  const r = await fetch(u).catch(() => null);
  if (!r?.ok) return [];
  const d = (await r.json().catch(() => ({}))) as { features?: { properties: Record<string, string> }[] };
  return (d.features ?? []).map(({ properties: p }) => ({
    label: p.label,
    rue: p.name ?? p.label,
    codePostal: p.postcode ?? "",
    ville: p.city ?? "",
    numero: p.type === "housenumber",
  }));
}

function Champ_({
  id,
  libelle,
  valeur,
  onChange,
  erreur,
  onBlur,
  note,
  className,
  ...reste
}: {
  id: string;
  libelle: string;
  valeur: string;
  onChange: (v: string) => void;
  erreur?: string | null;
  onBlur?: () => void;
  note?: string;
  className?: string;
} & Omit<React.InputHTMLAttributes<HTMLInputElement>, "onChange" | "onBlur" | "value" | "id">) {
  return (
    <div className={cn("flex min-w-0 flex-col gap-1.5", className)}>
      <label htmlFor={id} className="text-[13px] font-medium text-navy">
        {libelle}
      </label>
      <input
        id={id}
        value={valeur}
        onChange={(e) => onChange(e.target.value)}
        onBlur={onBlur}
        aria-invalid={!!erreur}
        aria-describedby={erreur ? `${id}-err` : note ? `${id}-note` : undefined}
        className={cn(
          "h-[46px] w-full rounded-xl border bg-white px-3 text-[15px] text-navy outline-none focus:border-navy focus:ring-[0.5px] focus:ring-navy",
          erreur ? "border-gold-deep" : "border-linen"
        )}
        {...reste}
      />
      {erreur ? (
        <p id={`${id}-err`} className="flex items-center gap-1.5 text-xs text-graphite" role="alert">
          <span aria-hidden className="size-1.5 shrink-0 rounded-full bg-gold-deep" /> {erreur}
        </p>
      ) : note ? (
        <p id={`${id}-note`} className="text-xs text-gold-deep">
          {note}
        </p>
      ) : null}
    </div>
  );
}

function Bloc({ titre, sousTitre, children, note }: { titre: string; sousTitre: string; children: React.ReactNode; note?: string }) {
  return (
    <fieldset className="m-0 flex flex-col gap-3 border-0 border-t border-linen p-0 pt-4 first:border-t-0 first:pt-0">
      <legend className="contents">
        <span className="block font-serif text-[24px] leading-tight text-navy">{titre}</span>
      </legend>
      <p className="-mt-2 text-[13px] text-graphite">{sousTitre}</p>
      {note && <p className="-mt-1 text-xs text-gold-deep">{note}</p>}
      {children}
    </fieldset>
  );
}

const CHAMPS_OBLIGATOIRES: Champ[] = ["prenom", "nom", "email", "telephone", "adresse", "codePostal", "ville", "etage"];

function CarteCoordonnees({
  initial,
  prerempli,
  ouvrirSur,
  onValider,
}: {
  initial: Brouillon;
  prerempli: Prerempli;
  ouvrirSur?: "chambre";
  onValider: (c: Saisie) => void;
}) {
  const [v, setV] = useState<Brouillon>(() => ({
    facturationIdentique: true,
    nouvelles: false,
    ...initial,
    email: initial.email ?? prerempli.email ?? "",
    motLivreurs: initial.motLivreurs ?? prerempli.acces ?? "",
  }));
  const [erreurs, setErreurs] = useState<Partial<Record<Champ, string | null>>>({});
  const [erreurAsc, setErreurAsc] = useState(false);
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const chambre = useRef<HTMLDivElement>(null);
  const maj = (k: keyof Brouillon, val: unknown) => setV((x) => ({ ...x, [k]: val }));
  const verifier = (c: Champ) => setErreurs((e) => ({ ...e, [c]: erreurChamp(c, String(v[c] ?? "")) }));

  useEffect(() => {
    if (ouvrirSur === "chambre") chambre.current?.scrollIntoView({ block: "start", behavior: "smooth" });
  }, [ouvrirSur]);

  // Suggestions dès 3 caractères, 5 au plus.
  const adresse = v.adresse ?? "";
  useEffect(() => {
    if (adresse.trim().length < 3) return;
    const t = setTimeout(() => chercherAdresses(adresse, v.codePostal).then(setSuggestions), 250);
    return () => clearTimeout(t);
  }, [adresse, v.codePostal]);

  const valider = () => {
    const errs = Object.fromEntries(CHAMPS_OBLIGATOIRES.map((c) => [c, erreurChamp(c, String(v[c] ?? ""))])) as Record<Champ, string | null>;
    setErreurs(errs);
    setErreurAsc(!v.ascenseur);
    const premier = Object.entries(errs).find(([, e]) => e)?.[0] ?? (!v.ascenseur ? "asc-oui" : undefined);
    if (premier) return document.getElementById(`co-${premier}`)?.focus();
    onValider({
      prenom: v.prenom!.trim(),
      nom: v.nom!.trim(),
      email: v.email!.trim(),
      telephone: normaliserTel(v.telephone!),
      adresse: v.adresse!.trim(),
      complement: v.complement?.trim() ?? "",
      codePostal: v.codePostal!,
      ville: v.ville!.trim(),
      etage: v.etage!.trim(),
      ascenseur: v.ascenseur!,
      codeAcces: v.codeAcces?.trim() ?? "",
      motLivreurs: v.motLivreurs?.trim() ?? "",
      facturationIdentique: v.facturationIdentique ?? true,
      facturation: v.facturationIdentique ? undefined : v.facturation,
      nouvelles: !!v.nouvelles,
      nouvellesLe: v.nouvelles ? (v.nouvellesLe ?? new Date().toISOString()) : undefined,
    });
  };

  const c = (k: Champ) => ({
    id: `co-${k}`,
    valeur: String(v[k] ?? ""),
    onChange: (x: string) => {
      maj(k, x);
      if (erreurs[k]) setErreurs((e) => ({ ...e, [k]: null }));
    },
    onBlur: () => verifier(k),
    erreur: erreurs[k],
  });

  return (
    <div className="ml-9 flex flex-col gap-5 rounded-[18px] border border-linen bg-white p-5">
      <div>
        <p className="flex items-center gap-1.5 text-[11px] font-medium tracking-[0.16em] text-gold-deep">
          <FleurDeLys className="size-3.5" /> POUR VOUS LIVRER
        </p>
        <p className="mt-1 font-serif text-[28px] leading-tight text-navy">Vos coordonnées</p>
      </div>

      <Bloc titre="Vous" sousTitre="Pour savoir à qui je parle.">
        <div className="grid grid-cols-2 gap-3">
          <Champ_ libelle="Prénom" autoComplete="given-name" {...c("prenom")} />
          <Champ_ libelle="Nom" autoComplete="family-name" {...c("nom")} />
        </div>
      </Bloc>

      <Bloc titre="Vous joindre" sousTitre="E-mail : votre confirmation et le suivi de votre lit. Téléphone : le livreur vous appelle le jour de la livraison.">
        <Champ_
          libelle="E-mail"
          type="email"
          autoComplete="email"
          inputMode="email"
          note={prerempli.email && v.email === prerempli.email ? "Déjà noté : vous me l'avez donné pour garder votre lit." : undefined}
          {...c("email")}
        />
        <Champ_ libelle="Téléphone mobile" type="tel" autoComplete="tel" inputMode="tel" {...c("telephone")} />
      </Bloc>

      <div ref={chambre} className="scroll-mt-4">
        <Bloc
          titre="Votre chambre"
          sousTitre="Pour que les livreurs arrivent préparés."
          note={prerempli.residenceSecondaire ? "Déjà noté : c'est pour votre résidence secondaire." : undefined}
        >
          <div className="relative">
            <Champ_ libelle="Adresse" autoComplete="address-line1" {...c("adresse")} onFocus={() => setSuggestions([])} />
            {suggestions.length > 0 && adresse.trim().length >= 3 && (
              <ul className="absolute inset-x-0 top-full z-10 m-0 mt-1 list-none overflow-hidden rounded-xl border border-linen bg-white p-0 shadow-sm" role="listbox">
                {suggestions.map((s) => (
                  <li key={s.label}>
                    <button
                      type="button"
                      role="option"
                      aria-selected={false}
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => {
                        setV((x) => ({ ...x, adresse: s.rue, codePostal: s.codePostal, ville: s.ville }));
                        setSuggestions([]);
                        setErreurs((e) => ({ ...e, adresse: s.numero ? null : "Il manque le numéro de rue.", codePostal: null, ville: null }));
                      }}
                      className="min-h-11 w-full px-3 py-2 text-left text-sm text-navy hover:bg-ivory focus:bg-ivory"
                    >
                      {s.label}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div className="grid grid-cols-[2fr_3fr] gap-3">
            <Champ_ libelle="Code postal" autoComplete="postal-code" inputMode="numeric" maxLength={5} {...c("codePostal")} />
            <Champ_ libelle="Ville" autoComplete="address-level2" {...c("ville")} />
          </div>
          <Champ_
            id="co-complement"
            libelle="Bâtiment, appartement (facultatif)"
            autoComplete="address-line2"
            valeur={v.complement ?? ""}
            onChange={(x) => maj("complement", x)}
          />
          <div className="grid grid-cols-2 gap-3">
            <Champ_ libelle="Étage" inputMode="numeric" maxLength={3} {...c("etage")} />
            <div className="flex flex-col gap-1.5">
              <span className="text-[13px] font-medium text-navy" id="co-asc">
                Ascenseur
              </span>
              <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-labelledby="co-asc">
                {(["oui", "non"] as const).map((x) => (
                  <button
                    key={x}
                    id={`co-asc-${x}`}
                    type="button"
                    role="radio"
                    aria-checked={v.ascenseur === x}
                    onClick={() => {
                      maj("ascenseur", x);
                      setErreurAsc(false);
                    }}
                    className={cn(
                      "h-[46px] rounded-xl border text-sm",
                      v.ascenseur === x ? "border-navy bg-navy text-ivory" : erreurAsc ? "border-gold-deep bg-white text-navy" : "border-linen bg-white text-navy"
                    )}
                  >
                    {x === "oui" ? "Oui" : "Non"}
                  </button>
                ))}
              </div>
              {erreurAsc && (
                <p className="flex items-center gap-1.5 text-xs text-graphite" role="alert">
                  <span aria-hidden className="size-1.5 shrink-0 rounded-full bg-gold-deep" /> Oui ou non ?
                </p>
              )}
            </div>
          </div>
          <Champ_ id="co-acces" libelle="Code d'accès ou interphone" valeur={v.codeAcces ?? ""} onChange={(x) => maj("codeAcces", x)} />
          <div className="flex flex-col gap-1.5">
            <label htmlFor="co-mot" className="text-[13px] font-medium text-navy">
              Un mot pour les livreurs (facultatif)
            </label>
            <textarea
              id="co-mot"
              rows={3}
              value={v.motLivreurs ?? ""}
              onChange={(e) => maj("motLivreurs", e.target.value)}
              className="w-full rounded-xl border border-linen bg-white px-3 py-2 text-[15px] text-navy outline-none focus:border-navy focus:ring-[0.5px] focus:ring-navy"
            />
            {prerempli.acces && v.motLivreurs === prerempli.acces && (
              <p className="text-xs text-gold-deep">Déjà noté : vous me l&apos;avez signalé avant ma recommandation.</p>
            )}
          </div>
        </Bloc>
      </div>

      <div className="flex flex-col gap-3 border-t border-linen pt-4 text-[12.5px] text-graphite">
        <label className="flex min-h-11 items-start gap-2.5 text-[13px] text-navy">
          <input type="checkbox" className="mt-0.5 size-5 accent-[#162442]" checked={v.facturationIdentique ?? true} onChange={(e) => maj("facturationIdentique", e.target.checked)} />
          Adresse de facturation identique à l&apos;adresse de livraison
        </label>
        {!v.facturationIdentique && (
          <div className="flex flex-col gap-3">
            {(
              [
                ["nom", "Nom sur la facture", "billing name"],
                ["adresse", "Adresse de facturation", "billing address-line1"],
                ["codePostal", "Code postal", "billing postal-code"],
                ["ville", "Ville", "billing address-level2"],
              ] as const
            ).map(([k, l, ac]) => (
              <Champ_
                key={k}
                id={`co-fact-${k}`}
                libelle={l}
                autoComplete={ac}
                inputMode={k === "codePostal" ? "numeric" : undefined}
                valeur={v.facturation?.[k] ?? ""}
                onChange={(x) => setV((y) => ({ ...y, facturation: { nom: "", adresse: "", codePostal: "", ville: "", ...y.facturation, [k]: x } }))}
              />
            ))}
          </div>
        )}
        <p>Votre espace client est créé avec votre e-mail.</p>
        <p>
          Vos coordonnées servent à votre commande et à votre livraison ; elles sont transmises au transporteur pour vous livrer.{" "}
          <a href="/confidentialite" className="underline underline-offset-2">
            Politique de confidentialité
          </a>
        </p>
        <div className="h-px bg-linen" />
        <label className="flex min-h-11 items-start gap-2.5 text-[13px] text-navy">
          <input
            type="checkbox"
            className="mt-0.5 size-5 accent-[#162442]"
            checked={!!v.nouvelles}
            onChange={(e) => setV((x) => ({ ...x, nouvelles: e.target.checked, nouvellesLe: e.target.checked ? new Date().toISOString() : undefined }))}
          />
          Recevoir les conseils et nouvelles d&apos;Anne
        </label>
      </div>
      <button onClick={valider} className="min-h-12 w-full rounded-full bg-navy px-6 text-[15px] font-medium text-ivory">
        Valider mes coordonnées
      </button>
    </div>
  );
}

type Phase = "cp" | "carte" | "relecture" | "corriger";

export function ParcoursLivraison({
  installation,
  prerempli,
  initial,
  onRetour,
  onGarder,
  onBrouillon,
  onTermine,
  onDemandeIle,
  onQuestion,
}: {
  onQuestion?: () => void;
  installation: boolean;
  prerempli: Prerempli;
  initial?: Brouillon;
  onRetour: () => void;
  onGarder: () => void;
  onBrouillon: (b: Brouillon) => void;
  onTermine: (c: Coordonnees) => void;
  onDemandeIle: (c: Coordonnees) => Promise<boolean>;
}) {
  const [cp, setCp] = useState(initial?.codePostal ?? "");
  const [cpEnvoye, setCpEnvoye] = useState(initial?.codePostal ?? "");
  const [ville, setVille] = useState<string | null>(initial?.ville ?? null);
  const [phase, setPhase] = useState<Phase>(initial?.codePostal ? (initial.prenom ? "relecture" : "carte") : "cp");
  const [coords, setCoords] = useState<Saisie | null>(initial?.prenom ? (initial as Saisie) : null);
  const [ile, setIle] = useState<"envoyee" | "erreur" | null>(null);
  const fin = useRef<HTMLDivElement>(null);
  useEffect(() => {
    fin.current?.scrollIntoView({ block: "end", behavior: "smooth" });
  }, [phase, cpEnvoye, ile]);

  const envoyerCp = async () => {
    if (!/^\d{5}$/.test(cp)) return;
    setCpEnvoye(cp);
    onBrouillon({ ...initial, codePostal: cp });
    // La ville du code postal, pour la phrase d'Anne (API Adresse) ; sans réponse, Anne parle du code postal.
    const r = await chercherAdresses(cp).catch(() => []);
    setVille(r.find((s) => s.codePostal === cp)?.ville ?? null);
    setPhase("carte");
  };
  const horsZone = !!cpEnvoye && !zoneDe(cpEnvoye);

  return (
    <div className="relative flex-1 overflow-y-auto">
      {/* 7.2 b : le client n'est jamais enfermé dans la carte, « Une question ? » reste visible en bas à droite. */}
      {onQuestion && (
        <button
          onClick={onQuestion}
          className="fixed bottom-5 right-5 z-30 min-h-11 rounded-full border border-linen bg-white px-4 text-sm text-navy shadow-sm lg:right-[400px] xl:right-[440px]"
        >
          Une question ?
        </button>
      )}
      <div className="mx-auto flex w-full max-w-2xl flex-col gap-4 px-5 pb-24 pt-5 md:px-8">
        <button onClick={onRetour} className="flex min-h-11 items-center gap-2 self-start text-sm text-gold-deep">
          <ArrowLeft className="size-4" aria-hidden /> Modifier mon lit
        </button>
        <Filet texte="Votre lit est composé" />
        <BulleAnne>Le plus important est fait : vous avez choisi votre lit. Maintenant, c&apos;est mon métier de vous le livrer comme il faut.</BulleAnne>
        <CarteLivraison installation={installation} />

        <div className="adl-entree flex gap-3">
          <AvatarAnne />
          <div className="min-w-0 flex-1 rounded-[20px] rounded-tl-md border border-linen bg-white px-4 py-3 text-[15px] leading-relaxed text-graphite">
            <p>Pour vous livrer, j&apos;ai besoin de savoir où, et comment vous joindre.</p>
            <p className="mt-1 font-medium text-navy">D&apos;abord, votre code postal ?</p>
            {!cpEnvoye && (
              <form noValidate
                className="mt-3 flex gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  envoyerCp();
                }}
              >
                <label htmlFor="cp-entree" className="sr-only">
                  Code postal
                </label>
                <input
                  id="cp-entree"
                  value={cp}
                  onChange={(e) => setCp(e.target.value.replace(/\D/g, "").slice(0, 5))}
                  inputMode="numeric"
                  autoComplete="postal-code"
                  className="h-[46px] min-w-0 flex-1 rounded-xl border border-linen bg-white px-3 text-[15px] text-navy outline-none focus:border-navy focus:ring-[0.5px] focus:ring-navy"
                />
                <button type="submit" disabled={cp.length !== 5} aria-label="Envoyer le code postal" className="flex size-[46px] items-center justify-center rounded-full bg-navy text-ivory disabled:opacity-40">
                  <ArrowRight className="size-5" aria-hidden />
                </button>
              </form>
            )}
          </div>
        </div>

        {cpEnvoye && (
          <>
            <BulleClient>{cpEnvoye}</BulleClient>
            <BulleAnne>{phraseZone(cpEnvoye, ville)}</BulleAnne>
            {horsZone && (
              <button
                onClick={() => {
                  setCpEnvoye("");
                  setPhase("cp");
                }}
                className="ml-12 min-h-11 self-start text-sm text-gold-deep underline underline-offset-4"
              >
                Changer de code postal
              </button>
            )}
          </>
        )}

        {(phase === "carte" || phase === "corriger") && (
          <>
            {phase === "corriger" && (
              <>
                <BulleClient>Corriger</BulleClient>
                <BulleAnne>Bien sûr. Qu&apos;est-ce qui change ?</BulleAnne>
              </>
            )}
            <CarteCoordonnees
              key={phase}
              initial={{ ...(coords ?? initial), codePostal: coords?.codePostal ?? cpEnvoye, ville: coords?.ville ?? ville ?? undefined }}
              prerempli={prerempli}
              ouvrirSur={phase === "corriger" ? "chambre" : undefined}
              onValider={(c) => {
                setCoords(c);
                onBrouillon(c);
                setPhase("relecture");
              }}
            />
          </>
        )}

        {phase === "relecture" && coords && ile !== "envoyee" && (
          <>
            <BulleAnne>{phraseRelecture(coords)}</BulleAnne>
            <div className="ml-12 flex flex-wrap items-center gap-4">
              <button
                onClick={async () => {
                  const c = { ...coords, relu: true as const };
                  // Île : pas de paiement ; la demande part à l'équipe, qui rappelle le client (Alex, 20/12/2026).
                  if (!zoneDe(c.codePostal)) {
                    setIle(await onDemandeIle(c) ? "envoyee" : "erreur");
                    return;
                  }
                  onTermine(c);
                }}
                className="min-h-12 rounded-full bg-navy px-6 text-[15px] font-medium text-ivory">
                Oui, c&apos;est juste
              </button>
              <button onClick={() => setPhase("corriger")} className="min-h-11 text-sm text-gold-deep underline underline-offset-4">
                Corriger
              </button>
            </div>
          </>
        )}
        {ile === "envoyee" && (
          <>
            <BulleClient>Oui, c&apos;est juste</BulleClient>
            <BulleAnne>{MESSAGE_DEMANDE_ILE}</BulleAnne>
            <button onClick={onGarder} className="ml-12 min-h-12 self-start rounded-full border border-navy bg-white px-6 text-[15px] text-navy">
              Garder mon lit
            </button>
          </>
        )}
        {ile === "erreur" && <p className="ml-12 text-xs text-graphite">L&apos;envoi a échoué. Réessayez dans un instant.</p>}
        <div ref={fin} />
      </div>
    </div>
  );
}
