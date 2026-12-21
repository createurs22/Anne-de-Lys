"use client";

// Juste avant le paiement (prompt CTO du 19/12/2026, 1 h 25, section 6), dans l'ordre :
// 1. la phrase d'Anne sur la négociation, une seule fois dans tout le parcours ;
// 2. le récapitulatif ligne par ligne (prix d'Anne et prix conseillé, « prix Epeda » pour les pieds, cadeaux) et le total ;
// 3. le bloc bleu nuit, le seul du parcours ;
// 4. les deux envois ;
// 5. le bouton « Passer au paiement ».
import { ArrowLeft, Check, Package, Recycle, Users } from "lucide-react";
import type { Coordonnees } from "@/lib/coordonnees";
import { useState } from "react";
import { dimensionLisible, euros } from "@/lib/vue-produit";
import { estPiste, totalConseilleMonLit, totalMonLit, totalProduitsMonLit, type EtatMonLit } from "@/lib/mon-lit";
import { LIBELLE_INSTALLATION, REF_LIVRAISON } from "@/lib/projet";
import { cn } from "@/lib/utils";
import { BulleAnne } from "@/components/anne/bulles";
import { PrixAnne } from "@/components/anne/prix-anne";
import { Reassurance } from "@/components/anne/deballe/deballe";
import type { VueProduit } from "@/lib/vue-produit";

export function AvantPaiement({
  etat,
  matelas,
  onRetour,
  garder,
  installation,
  conversation,
  coordonnees,
  onModifierCoordonnees,
  onGarder,
  retour,
}: {
  coordonnees?: Coordonnees | null;
  onModifierCoordonnees?: () => void;
  etat: EtatMonLit;
  matelas: VueProduit;
  onRetour: () => void;
  // L'option « livraison dans votre chambre, installation et reprise », cochée par le client (sauf lit complet : offerte).
  installation?: { cochee: boolean; prix: number; offerte: boolean; onBasculer: () => void };
  conversation?: string;
  garder: React.ReactNode; // « Je vous garde votre lit ? », en attendant le paiement en ligne
  onGarder?: () => Promise<unknown>; // enregistre le lit (appareil, et compte si connecté)
  retour?: string; // l'adresse où le lit attend le client
}) {
  // Paiement Stripe en mode test : page hébergée par Stripe, aucun débit (19/12/2026, 15 h).
  const [paiement, setPaiement] = useState<"repos" | "envoi" | "indisponible">("repos");
  const [message, setMessage] = useState("");
  const payer = async () => {
    // Aucune commande sans coordonnées relues (19/12/2026, 23 h 30) : le serveur refuse aussi.
    if (!coordonnees?.relu) return onModifierCoordonnees?.();
    setPaiement("envoi");
    const r = await fetch("/api/paiement", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ etat, conversation, coordonnees }),
    }).catch(() => null);
    const d = r ? await r.json().catch(() => ({})) : {};
    if (r?.ok && d.url) return void (window.location.href = d.url);
    setMessage(d.erreur ?? "Le paiement n'a pas pu démarrer. Réessayez dans un instant.");
    setPaiement("indisponible");
  };
  const lignes = etat.lignes.filter((l) => !estPiste(l));
  const total = totalMonLit(etat);
  const conseille = totalConseilleMonLit(etat);
  const produits = totalProduitsMonLit(etat);
  const protection = lignes.find((l) => l.envoi === 1);
  const installee = lignes.some((l) => l.ref === REF_LIVRAISON);
  const complet = lignes.some((l) => l.categorie === "sommier") && lignes.some((l) => l.categorie === "tete_de_lit");
  const avecSommier = lignes.some((l) => l.categorie === "sommier");
  // Ordre du récapitulatif (7.3) : matelas, sommier, tête de lit, pieds, coloris, protection, livraison.
  const coloris = lignes.find((l) => (l.categorie === "sommier" || l.categorie === "tete_de_lit") && / · /.test(l.nom))?.nom.split(" · ")[1];
  const pieces = lignes.filter((l) => l.categorie !== "service" && l.envoi !== 1);
  const reste = lignes.filter((l) => !pieces.includes(l));

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="mx-auto flex w-full max-w-2xl flex-col gap-5 px-5 pb-10 pt-5 md:px-8">
        <button onClick={onRetour} className="flex min-h-11 items-center gap-2 self-start text-sm text-gold-deep">
          <ArrowLeft className="size-4" aria-hidden /> Modifier mon lit
        </button>
        <BulleAnne>Parfait. Voici votre récapitulatif.</BulleAnne>
        <h2 className="font-serif text-[36px] leading-none text-navy">
          Votre lit, <i>{complet ? "complet" : "prêt"}</i>
        </h2>

        {conseille && conseille > produits && (
          <BulleAnne>
            J&apos;ai négocié nos prix directement avec les fabricants. Votre lit {complet ? "complet " : ""}vous revient à{" "}
            {euros(produits)}, au lieu des {euros(conseille)} conseillés par Epeda.
          </BulleAnne>
        )}

        <ul className="m-0 flex list-none flex-col divide-y divide-linen rounded-[20px] border border-linen bg-white p-0 px-4">
          {[...pieces, ...(coloris ? ["coloris" as const] : []), ...reste].map((l) =>
            l === "coloris" ? (
              <li key="coloris" className="flex items-start justify-between gap-4 py-3">
                <p className="text-[15px] text-navy">Coloris</p>
                <p className="text-sm text-navy">{coloris}</p>
              </li>
            ) : (
            <li key={l.ref} className="flex items-start justify-between gap-4 py-3">
              <div className="min-w-0">
                <p className="text-[15px] text-navy">
                  {(l.quantite ?? 1) > 1 && l.categorie !== "pieds" ? `${l.quantite} × ` : ""}
                  {l.nom}
                </p>
                {l.dimension && l.categorie !== "service" && <p className="text-xs text-graphite">{dimensionLisible(l.dimension)}</p>}
              </div>
              <div className="shrink-0 text-right">
                {l.offertAuLieuDe !== undefined ? (
                  <>
                    <p className="text-sm font-medium text-navy">{l.categorie === "service" ? "Offerte" : "Offert"}</p>
                    <p className="text-xs text-graphite">au lieu de {euros(l.offertAuLieuDe)}</p>
                  </>
                ) : l.prixConseille ? (
                  <>
                    <p className="text-sm font-medium text-navy">{euros(l.prixUnitaire * (l.quantite ?? 1))}</p>
                    <p className="text-xs text-graphite">conseillé {euros(l.prixConseille * (l.quantite ?? 1))}</p>
                  </>
                ) : (
                  <>
                    <p className="text-sm font-medium text-navy">
                      {l.prixUnitaire === 0 && l.categorie === "service" ? "Gratuite" : euros(l.prixUnitaire * (l.quantite ?? 1))}
                    </p>
                    {l.categorie === "pieds" && <p className="text-xs text-graphite">prix Epeda</p>}
                  </>
                )}
              </div>
            </li>
            )
          )}
          <li className="py-4">
            <PrixAnne prix={total} prixConseille={conseille} taille="total" mention="Total TTC, éco-participation incluse" />
          </li>
        </ul>

        {installation && !installation.offerte && (
          <button
            onClick={installation.onBasculer}
            aria-pressed={installation.cochee}
            className={cn(
              "flex items-center gap-3 rounded-[20px] border bg-white p-4 text-left",
              installation.cochee ? "border-navy ring-1 ring-navy" : "border-linen"
            )}
          >
            <span className="flex-1">
              <span className="block text-[15px] text-navy">{LIBELLE_INSTALLATION}</span>
              <span className="block text-xs text-graphite">
                En option : {euros(installation.prix)}. Sans elle, la livraison au pied de l&apos;immeuble est gratuite. Offerte avec un lit
                complet (sommier et tête de lit).
              </span>
            </span>
            <span className={cn("min-h-11 shrink-0 rounded-full px-4 py-3 text-sm", installation.cochee ? "bg-navy text-ivory" : "border border-linen text-navy")}>
              {installation.cochee ? "Ajoutée" : "Ajouter"}
            </span>
          </button>
        )}

        <Reassurance p={matelas} avecSommier={avecSommier} />

        {/* La livraison en trois lignes, chacune avec son icône */}
        <ul className="m-0 flex list-none flex-col gap-3 rounded-[20px] border border-linen bg-white p-4">
          {protection && (
            <li className="flex items-start gap-3 text-sm text-graphite">
              <Package className="size-5 shrink-0 text-navy" strokeWidth={1.5} aria-hidden />
              Votre protège-matelas part par la poste : il arrive en premier.
            </li>
          )}
          {installee ? (
            <>
              <li className="flex items-start gap-3 text-sm text-graphite">
                <Users className="size-5 shrink-0 text-navy" strokeWidth={1.5} aria-hidden />
                Votre lit est livré et installé dans votre chambre par deux personnes.
              </li>
              <li className="flex items-start gap-3 text-sm text-graphite">
                <Recycle className="size-5 shrink-0 text-navy" strokeWidth={1.5} aria-hidden />
                Elles repartent avec votre ancien lit.
              </li>
            </>
          ) : (
            <li className="flex items-start gap-3 text-sm text-graphite">
              <Users className="size-5 shrink-0 text-navy" strokeWidth={1.5} aria-hidden />
              Votre lit est livré au pied de l&apos;immeuble.
            </li>
          )}
        </ul>

        {coordonnees && (
          <div className="flex items-start justify-between gap-3 rounded-[20px] border border-linen bg-white p-4 text-sm text-graphite">
            <p>
              <span className="block text-navy">
                {coordonnees.prenom} {coordonnees.nom}
              </span>
              {coordonnees.adresse}, {coordonnees.codePostal} {coordonnees.ville}
            </p>
            {onModifierCoordonnees && (
              <button onClick={onModifierCoordonnees} className="min-h-11 shrink-0 text-gold-deep underline underline-offset-4">
                Modifier
              </button>
            )}
          </div>
        )}

        <p className="text-sm text-navy">Après la livraison, je reste là pour les 100 nuits et le SAV.</p>

        {/* 7.4 : le bandeau est un simple texte, sans contour ni allure de bouton. */}
        <p className="text-center text-[11.5px] text-graphite" role="note">
          Paiement de démonstration : aucun débit
        </p>
        <button
          onClick={payer}
          disabled={paiement === "envoi" || !coordonnees?.relu}
          className="min-h-12 w-full rounded-full bg-navy px-6 text-[15px] font-medium text-ivory disabled:opacity-60"
        >
          {paiement === "envoi" ? "Un instant…" : `Passer au paiement · ${euros(total)}`}
        </button>
        {/* 7.3 : deux liens discrets pour celui qui hésite (ils n'existent pas après le paiement). */}
        <div className="flex flex-col items-center gap-1">
          {onGarder ? <GarderPlusTard email={coordonnees?.email} onGarder={onGarder} retour={retour ?? "/chat"} /> : garder}
          <PartageConjoint etat={etat} emailParDefaut={coordonnees?.email} />
        </div>
        {paiement === "indisponible" && (
          <div className="adl-entree flex flex-col gap-3">
            <BulleAnne>{message}</BulleAnne>
          </div>
        )}
      </div>
    </div>
  );
}

// « Le partager avec mon conjoint » : deux adresses, un lien en lecture seule envoyé au conjoint seulement.
function PartageConjoint({ etat, emailParDefaut }: { etat: EtatMonLit; emailParDefaut?: string }) {
  const [ouvert, setOuvert] = useState(false);
  const [vous, setVous] = useState(emailParDefaut ?? "");
  const [conjoint, setConjoint] = useState("");
  const [statut, setStatut] = useState<"repos" | "envoi" | "envoye" | "erreur">("repos");
  const [msg, setMsg] = useState("");
  const envoyer = async () => {
    setStatut("envoi");
    const r = await fetch("/api/recap/partager", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ etat, vous, conjoint }),
    }).catch(() => null);
    const d = r ? await r.json().catch(() => ({})) : {};
    if (r?.ok) return setStatut("envoye");
    setMsg(d.erreur ?? "L'envoi a échoué. Réessayez dans un instant.");
    setStatut("erreur");
  };
  if (!ouvert)
    return (
      <button onClick={() => setOuvert(true)} className="min-h-11 text-[13px] text-navy underline underline-offset-4">
        Le montrer à mon conjoint
      </button>
    );
  if (statut === "envoye")
    return (
      <p className="flex items-center gap-2 rounded-[20px] border border-linen bg-white p-4 text-sm text-navy">
        <Check className="size-4 text-gold-deep" aria-hidden /> C&apos;est envoyé. Son adresse n&apos;a servi qu&apos;à cet envoi.
      </p>
    );
  const champ = "h-[46px] w-full rounded-xl border border-linen bg-white px-3 text-[15px] text-navy outline-none focus:border-navy";
  return (
    <div className="flex w-full flex-col gap-3 rounded-[20px] border border-linen bg-white p-4">
      <label className="flex flex-col gap-1.5 text-[13px] font-medium text-navy">
        Votre e-mail
        <input type="email" autoComplete="email" value={vous} onChange={(e) => setVous(e.target.value)} className={champ} />
      </label>
      <label className="flex flex-col gap-1.5 text-[13px] font-medium text-navy">
        L&apos;e-mail de votre conjoint
        <input type="email" autoComplete="off" value={conjoint} onChange={(e) => setConjoint(e.target.value)} className={champ} />
      </label>
      <p className="text-xs text-graphite">Je lui envoie un lien vers votre lit, en lecture seule. Son adresse ne sert qu&apos;à cet envoi.</p>
      {statut === "erreur" && <p className="text-xs text-graphite">{msg}</p>}
      <button onClick={envoyer} disabled={statut === "envoi"} className="min-h-12 rounded-full bg-navy px-6 text-[15px] text-ivory disabled:opacity-60">
        {statut === "envoi" ? "Un instant…" : "Envoyer le lien"}
      </button>
    </div>
  );
}

// « Garder mon lit pour plus tard » (7.3) : l'e-mail est déjà connu, Anne ne le redemande pas.
function GarderPlusTard({ email, onGarder, retour }: { email?: string; onGarder: () => Promise<unknown>; retour: string }) {
  const [etape, setEtape] = useState<"repos" | "question" | "autre" | "envoi" | "envoye" | "erreur">("repos");
  const [adresse, setAdresse] = useState("");
  const envoyer = async (a: string) => {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(a.trim())) return setEtape("erreur");
    setEtape("envoi");
    const projet = await onGarder();
    const r = await fetch("/api/auth/lien", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: a.trim(), retour, projet: projet ?? undefined }),
    }).catch(() => null);
    setEtape(r?.ok ? "envoye" : "erreur");
  };
  if (etape === "repos")
    return (
      <button onClick={() => setEtape(email ? "question" : "autre")} className="min-h-11 text-[13px] text-navy underline underline-offset-4">
        Garder mon lit pour plus tard
      </button>
    );
  if (etape === "envoye") return <BulleAnne>C&apos;est envoyé. Votre lit vous attend, tel quel.</BulleAnne>;
  if (etape === "question" && email)
    return (
      <div className="flex w-full flex-col gap-2">
        <BulleAnne>Je vous envoie votre récapitulatif à {email} ?</BulleAnne>
        <div className="ml-12 flex flex-wrap justify-end gap-2">
          <button onClick={() => setEtape("autre")} className="min-h-11 rounded-full border border-navy bg-white px-5 text-sm text-navy">
            Une autre adresse
          </button>
          <button onClick={() => envoyer(email)} className="min-h-11 rounded-full bg-navy px-5 text-sm font-medium text-ivory">
            Oui, envoyez-le
          </button>
        </div>
      </div>
    );
  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        envoyer(adresse);
      }}
      className="flex w-full flex-col gap-2 rounded-[20px] border border-linen bg-white p-4"
    >
      <label className="flex flex-col gap-1.5 text-[13px] font-medium text-navy">
        Votre e-mail
        <input
          type="email"
          autoComplete="email"
          value={adresse}
          onChange={(e) => setAdresse(e.target.value)}
          className="h-[46px] w-full rounded-xl border border-linen bg-white px-3 text-[15px] text-navy outline-none focus:border-navy"
        />
      </label>
      {etape === "erreur" && <p className="text-xs text-graphite">Cet e-mail semble incomplet.</p>}
      <button type="submit" disabled={etape === "envoi"} className="min-h-11 rounded-full bg-navy px-6 text-sm text-ivory disabled:opacity-60">
        {etape === "envoi" ? "Un instant…" : "Envoyer"}
      </button>
    </form>
  );
}
