import { Suspense } from "react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { estPiste, totalConseilleMonLit, totalMonLit } from "@/lib/mon-lit";
import { PrixAnne } from "@/components/anne/prix-anne";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { FleurDeLys } from "@/components/anne/prix-anne";
import { lireRecap, statutRecap } from "@/lib/serveur/recap";
import { vueParRef } from "@/lib/serveur/produits";
import { dimensionLisible, euros } from "@/lib/vue-produit";

// Récapitulatif de « Mon lit », en lecture seule, ouvert sans connexion ni mot de passe (voir proxy.ts).
// Pas de bouton d'achat pour la personne qui regarde. Non indexé.
export const metadata: Metadata = {
  title: "Récapitulatif d'un lit · Anne de Lys",
  robots: { index: false, follow: false },
};

const ETIQUETTE: Record<string, string> = {
  tete_de_lit: "Tête de lit",
  protection: "Protection",
  matelas: "Matelas",
  pack: "Ensemble",
  surmatelas: "Surmatelas",
  sommier: "Sommier",
  pieds: "Pieds",
  service: "Livraison et installation",
};
const ORDRE = ["matelas", "pack", "sommier", "pieds", "tete_de_lit", "protection", "surmatelas", "service"];
const PROFIL: Record<string, string> = {
  probleme: "Ce qui ne va pas",
  dormeurs: "Qui dort",
  dimension: "Dimension",
  confort: "Confort",
  position: "Position",
  logement: "Logement",
  chambre: "Chambre",
};

async function Contenu({ params }: { params: PageProps<"/mon-lit/[jeton]">["params"] }) {
  const { jeton } = await params;
  const recap = await lireRecap(jeton).catch(() => null);
  if (!recap) {
    const statut = await statutRecap(jeton).catch(() => "inconnu" as const);
    return (
      // Même gabarit que la page introuvable (B29).
      <div className="mx-auto flex max-w-md flex-col items-center gap-4 px-6 py-20 text-center">
        <span className="flex size-20 items-center justify-center rounded-full border border-gold bg-white" aria-hidden>
          <FleurDeLys className="size-9 text-gold" />
        </span>
        <h1 className="font-serif text-[28px] font-normal leading-tight text-navy">
          {statut === "expire" ? "Ce récapitulatif a expiré." : "Ce récapitulatif est introuvable."}
        </h1>
        <p className="text-sm text-graphite">{statut === "expire" ? "Les récapitulatifs restent ouverts 30 jours." : "Vérifiez le lien reçu."}</p>
        <Link href="/chat" className="mt-4 inline-flex min-h-11 items-center rounded-full bg-navy px-6 text-sm font-medium text-ivory">
          Créer mon lit avec Anne
        </Link>
      </div>
    );
  }

  const lignes = [...recap.etat.lignes].sort((a, b) => ORDRE.indexOf(a.categorie) - ORDRE.indexOf(b.categorie));
  const vues = lignes.map((l) => ({ l, v: l.categorie === "service" ? null : vueParRef(l.ref, l.dimension) }));
  const total = totalMonLit(recap.etat);
  const profil = Object.entries(recap.etat.profil ?? {}).filter(([k, v]) => v && PROFIL[k]);
  const epeda = vues.find(({ l, v }) => !estPiste(l) && v?.marque.toLowerCase() === "epeda" && ["matelas", "pack", "sommier"].includes(l.categorie));

  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-6 px-5 py-8">
      <header className="flex items-center gap-3">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/anne-avatar.png" alt="" width={44} height={44} className="size-11 rounded-full ring-1 ring-linen" />
        <div>
          <p className="font-serif text-[24px] leading-none text-navy">
            Anne <i>de</i> Lys
          </p>
          <p className="text-[11px] tracking-[0.18em] text-gold-deep">RÉCAPITULATIF D&apos;UN LIT</p>
        </div>
      </header>

      <h1 className="font-serif text-[40px] leading-[1.05] text-navy">{recap.nom || "Le lit préparé avec Anne"}</h1>

      {profil.length > 0 && (
        <section className="rounded-[20px] bg-navy p-5 text-ivory">
          <p className="text-[11px] font-medium tracking-[0.18em] text-gold-light">PROFIL DE DORMEUR</p>
          <dl className="mt-3 space-y-1.5 text-sm">
            {profil.map(([k, v]) => (
              <div key={k} className="flex gap-3">
                <dt className="w-32 shrink-0 text-ivory/70">{PROFIL[k]}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      <section className="flex flex-col gap-2">
        <p className="text-[11px] font-medium tracking-[0.18em] text-gold-deep">LA SÉLECTION</p>
        <ul className="flex flex-col gap-2">
          {vues.map(({ l, v }, i) => {
            const piste = estPiste(l);
            return (
              <li
                key={`${l.ref}-${i}`}
                className={`flex items-center gap-3 rounded-2xl bg-white p-3 ${piste ? "border border-dashed border-gold" : "border border-linen"}`}
              >
                {v?.photo ? (
                  <Image src={v.photo} alt="" width={72} height={72} unoptimized className="size-[72px] shrink-0 rounded-xl bg-ivory object-contain" />
                ) : (
                  <span className="size-[72px] shrink-0 rounded-xl bg-ivory" />
                )}
                <span className="min-w-0 flex-1">
                  <span className="block text-[11px] font-medium tracking-[0.16em] text-gold-deep">
                    {piste ? "PREMIÈRE PISTE D'ANNE · PAS ENCORE CHOISI" : (ETIQUETTE[l.categorie] ?? l.categorie).toUpperCase()}
                  </span>
                  <span className="block text-[15px] font-medium text-navy">
                    {l.quantite > 1 ? `${l.quantite} × ` : ""}
                    {l.nom}
                  </span>
                  {v && (
                    <span className="block text-xs text-graphite">
                      {v.marque} · {v.collection}
                      {l.dimension ? ` · ${dimensionLisible(l.dimension)}` : ""}
                    </span>
                  )}
                </span>
                {!piste && l.prixConseille && l.prixUnitaire > 0 ? (
                  <PrixAnne
                    prix={l.prixUnitaire * (l.quantite ?? 1)}
                    prixConseille={l.prixConseille * (l.quantite ?? 1)}
                    taille="ligne"
                    align="end"
                    className="shrink-0"
                  />
                ) : (
                  <span className={`whitespace-nowrap text-[15px] ${piste ? "text-graphite" : "font-medium text-navy"}`}>
                    {l.prixUnitaire === 0 ? "Offert" : euros(l.prixUnitaire * (l.quantite ?? 1))}
                  </span>
                )}
              </li>
            );
          })}
        </ul>
        <div className="mt-2 flex flex-col gap-3 rounded-[20px] bg-navy p-5 text-ivory">
          <p className="text-sm text-ivory/80">Total du lit</p>
          <PrixAnne
            prix={total}
            prixConseille={totalConseilleMonLit(recap.etat)}
            taille="total"
            surNuit
            mention="Prix TTC, éco-participation incluse. Les pistes pas encore choisies ne sont pas comptées."
          />
        </div>
      </section>

      {epeda && (
        <section className="flex flex-col gap-2 rounded-[20px] border border-linen bg-white p-5 text-[15px] text-navy">
          <p className="text-[11px] font-medium tracking-[0.18em] text-gold-deep">LES GARANTIES</p>
          <p>
            <b className="font-medium">100 nuits d&apos;essai</b> : après 15 jours d&apos;adaptation, Anne s&apos;occupe de l&apos;échange.
          </p>
          <p>
            <b className="font-medium">10 ans de garantie</b> avec le sommier associé.
          </p>
          {epeda.v?.fabriqueEnFrance && (
            <p>
              <b className="font-medium">Fabriqué en France</b>, en Normandie, à Criquebeuf-sur-Seine.
            </p>
          )}
        </section>
      )}

      <footer className="flex flex-col items-center gap-3 border-t border-linen pt-6 text-center">
        <p className="text-sm text-graphite">Préparé avec Anne de Lys, conseillère en literie (une IA).</p>
        <Link href="/chat" className="inline-flex min-h-11 items-center rounded-full bg-navy px-6 text-sm font-medium text-ivory">
          Créer mon lit avec Anne
        </Link>
      </footer>
    </div>
  );
}

export default function PageRecap({ params }: PageProps<"/mon-lit/[jeton]">) {
  return (
    <>
      <SiteHeader />
      <main className="min-h-dvh bg-ivory">
        <Suspense fallback={<div className="min-h-dvh" />}>
          <Contenu params={params} />
        </Suspense>
      </main>
      <SiteFooter />
    </>
  );
}
