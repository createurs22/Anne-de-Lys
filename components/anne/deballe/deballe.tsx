"use client";

// La déballe en version chat (maquettes du 18/12/2026, page 3) : Anne présente comme en boutique,
// un message court à la fois, un seul visuel par message. Petit séquenceur côté navigateur :
// le modèle n'est pas rappelé entre les messages.
import { useEffect, useRef, useState } from "react";
import { euros, dimensionLisible, type VueProduit } from "@/lib/vue-produit";
import type { Deballe, MessageDeballe } from "@/lib/recommandation";
import { AnneEcrit, BulleAnne } from "@/components/anne/bulles";
import { PhotoProduit } from "@/components/anne/carte-produit";
import { Preuves } from "@/components/anne/preuves";
import { FicheComplete } from "@/components/anne/reco/fiche-complete";
import { SchemaCoupe, SchemaZones } from "./schemas";

const ARRET_APRES = 5; // premier arrêt : après le produit
const mots = (t: string) => t.trim().split(/\s+/).length;
// Attente avant le message suivant : ~0,3 s par mot + 3 s par visuel, entre 4 et 12 s.
const attente = (m: MessageDeballe) => Math.min(12_000, Math.max(4_000, mots(m.texte) * 300 + (m.visuel === "aucun" ? 0 : 3_000)));

function FaceAFace({ d }: { d: Deballe }) {
  if (!d.montee) return null;
  const a = d.produit;
  const b = d.montee;
  const lignes: [string, string, string][] = [
    ["Collection", a.collection, b.collection],
    ["Confort", a.confort ?? "—", b.confort ?? "—"],
    ["Épaisseur", a.epaisseurCm ? `${a.epaisseurCm} cm` : "—", b.epaisseurCm ? `${b.epaisseurCm} cm` : "—"],
    ["Zones", String(d.zones.produit), d.zones.montee ? String(d.zones.montee) : "—"],
    ["Capitonnage", d.capitonneMain.produit ? "fait main" : "—", d.capitonneMain.montee ? "fait main" : "—"],
    ["Label", d.label.produit ?? "—", d.label.montee ?? "—"],
  ];
  return (
    <table className="w-full border-separate border-spacing-0 overflow-hidden rounded-2xl border border-linen bg-white text-sm">
      <caption className="sr-only">
        {a.nom} et {b.nom} face à face
      </caption>
      <thead>
        <tr>
          <th className="w-[34%]" />
          <th scope="col" className="px-3 pb-2 pt-3 text-left font-serif text-[24px] font-normal text-navy">
            {a.nom}
          </th>
          <th scope="col" className="px-3 pb-2 pt-3 text-left font-serif text-[24px] font-normal text-navy">
            {b.nom}
          </th>
        </tr>
      </thead>
      <tbody>
        {lignes.map(([k, va, vb]) => (
          <tr key={k}>
            <th scope="row" className="border-t border-linen px-3 py-2 text-left font-normal text-graphite">
              {k}
            </th>
            <td className="border-t border-linen px-3 py-2 text-navy">{va}</td>
            <td className="border-t border-linen px-3 py-2 text-navy">{vb}</td>
          </tr>
        ))}
        <tr>
          <th scope="row" className="border-t border-linen px-3 py-3 text-left font-normal text-graphite">
            {dimensionLisible(d.dimension)}
          </th>
          <td className="border-t border-linen px-3 py-3 font-medium text-navy">{a.prix !== null ? euros(a.prix) : "—"}</td>
          <td className="border-t border-linen px-3 py-3 font-medium text-navy">{b.prix !== null ? euros(b.prix) : "—"}</td>
        </tr>
      </tbody>
    </table>
  );
}

function CarteProduitDeballe({ p, capitonne, onFiche }: { p: VueProduit; capitonne: boolean; onFiche: () => void }) {
  return (
    <div className="overflow-hidden rounded-[20px] border border-linen bg-white">
      {p.photo && <PhotoProduit produit={p} className="aspect-[4/3]" />}
      <div className="flex flex-col gap-1 p-4">
        {capitonne && (
          <p className="font-serif text-[24px] leading-snug text-navy">
            Capitonné à la main : <i>un confort qui dure.</i>
          </p>
        )}
        <div className="mt-1 flex items-end justify-between gap-3">
          <div>
            <p className="font-serif text-[28px] leading-none text-navy">{p.nom}</p>
            <p className="mt-1 text-xs text-graphite">
              {p.marque} · {p.collection}
              {p.dimension ? ` · ${dimensionLisible(p.dimension)}` : ""}
            </p>
          </div>
          {p.prix !== null && <p className="text-lg font-medium text-navy">{euros(p.prix)}</p>}
        </div>
        <button onClick={onFiche} className="mt-2 min-h-11 self-start text-sm text-gold-deep underline underline-offset-4">
          Voir la fiche
        </button>
      </div>
    </div>
  );
}

function Atelier({ marque }: { marque: string }) {
  if (marque.toLowerCase() !== "epeda") return null;
  return (
    <div className="flex items-center gap-4 rounded-[20px] border border-linen bg-ivory p-4">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/brand/anne-de-lys-embleme-or.svg" alt="" className="size-14 shrink-0 opacity-80" />
      <div>
        <p className="font-serif text-[24px] leading-tight text-navy">L&apos;atelier de Criquebeuf-sur-Seine</p>
        <p className="mt-1 text-xs text-graphite">Hôtels équipés selon Epeda : Sofitel, Pullman, MGallery, Mama Shelter, InterContinental…</p>
      </div>
    </div>
  );
}

function Bouton({ children, onClick, plein = false }: { children: React.ReactNode; onClick: () => void; plein?: boolean }) {
  return (
    <button
      onClick={onClick}
      className={
        plein
          ? "min-h-11 rounded-full bg-navy px-5 text-sm font-medium text-ivory"
          : "min-h-11 rounded-full border border-linen bg-white px-5 text-sm text-navy hover:border-gold"
      }
    >
      {children}
    </button>
  );
}

export function DeballeAnne({
  d,
  enDirect,
  enPause,
  onEtat,
  onChoisir,
  onQuestion,
}: {
  d: Deballe;
  enDirect: boolean; // dernière intervention d'Anne au chargement : on joue la présentation ; sinon on montre tout
  enPause: boolean; // le client a écrit pendant la présentation (et n'a pas demandé « Je reprends ? »)
  onEtat: (fini: boolean) => void;
  onChoisir: (p: VueProduit) => void;
  onQuestion: () => void;
}) {
  const total = d.messages.length;
  const [vus, setVus] = useState(enDirect ? 1 : total); // messages affichés
  const [phase, setPhase] = useState<"ecrit" | "texte" | "visuel">(enDirect ? "ecrit" : "visuel");
  const [continueApresArret, setContinueApresArret] = useState(!enDirect);
  const [fiche, setFiche] = useState<VueProduit | null>(null);
  const finRef = useRef<HTMLDivElement>(null);
  const fini = vus >= total && phase === "visuel";
  const courant = d.messages[vus - 1];
  // Arrêt après M5 : « Continuer · Voir la fiche · J'ai une question ».
  const arret = !!courant && courant.n === ARRET_APRES && phase === "visuel" && !continueApresArret && vus < total;

  useEffect(() => {
    onEtat(fini);
  }, [fini, onEtat]);

  // Suit la présentation à l'écran tant que le client ne l'a pas interrompue.
  useEffect(() => {
    if (enDirect && !enPause) finRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [vus, phase, arret, enDirect, enPause]);

  // Rythme : « Anne écrit… » 1 s → texte → visuel 0,6 s après → attente → message suivant.
  useEffect(() => {
    if (!courant || enPause) return;
    if (phase === "ecrit") {
      const t = setTimeout(() => setPhase("texte"), 1000);
      return () => clearTimeout(t);
    }
    if (phase === "texte") {
      const t = setTimeout(() => setPhase("visuel"), courant.visuel === "aucun" ? 0 : 600);
      return () => clearTimeout(t);
    }
    if (vus >= total) return;
    if (arret) return;
    const t = setTimeout(() => {
      setVus((v) => v + 1);
      setPhase("ecrit");
    }, attente(courant));
    return () => clearTimeout(t);
  }, [courant, phase, vus, total, enPause, arret]);

  const passer = () => {
    setContinueApresArret(true);
    setVus(total);
    setPhase("visuel");
  };

  const visuel = (m: MessageDeballe) => {
    switch (m.visuel) {
      case "atelier":
        return <Atelier marque={d.produit.marque} />;
      case "zones":
        return <SchemaZones zones={d.zones.produit} collection={`Collection ${d.produit.collection}`} />;
      case "coupe":
        return <SchemaCoupe capitonneMain={d.capitonneMain.produit} />;
      case "produit":
        return <CarteProduitDeballe p={d.produit} capitonne={d.capitonneMain.produit} onFiche={() => setFiche(d.produit)} />;
      case "preuves":
        return <Preuves fabriqueEnFrance={d.produit.fabriqueEnFrance} />;
      case "face_a_face":
        return <FaceAFace d={d} />;
      case "choix":
        return enDirect || !enPause ? (
          <div className="flex flex-wrap gap-2">
            <Bouton plein onClick={() => onChoisir(d.produit)}>
              C&apos;est le {d.produit.nom}
            </Bouton>
            {d.montee && <Bouton onClick={() => onChoisir(d.montee!)}>Je prends le {d.montee.nom}</Bouton>}
            <Bouton onClick={onQuestion}>J&apos;ai une question</Bouton>
          </div>
        ) : null;
      default:
        return null;
    }
  };

  return (
    <div className="my-2 flex flex-col gap-5">
      {!fini && (
        <div className="-mb-2 flex justify-end">
          <button onClick={passer} className="min-h-11 text-sm text-gold-deep underline underline-offset-4">
            Passer la présentation
          </button>
        </div>
      )}
      {d.messages.slice(0, vus).map((m, i) => {
        const estCourant = i === vus - 1;
        if (estCourant && phase === "ecrit") return <AnneEcrit key={m.n} />;
        return (
          <div key={m.n} className="flex flex-col gap-3">
            <BulleAnne>
              <p className="sr-only">
                {m.n} · {m.titre}
              </p>
              <p>{m.texte}</p>
            </BulleAnne>
            {(!estCourant || phase === "visuel") && m.visuel !== "aucun" && (
              <div className="adl-entree pl-12">{visuel(m)}</div>
            )}
          </div>
        );
      })}
      {arret && (
        <div className="adl-entree flex flex-wrap gap-2 pl-12">
          <Bouton
            plein
            onClick={() => setContinueApresArret(true)}
          >
            Continuer
          </Bouton>
          <Bouton onClick={() => setFiche(d.produit)}>Voir la fiche</Bouton>
          <Bouton onClick={onQuestion}>J&apos;ai une question</Bouton>
        </div>
      )}
      <div ref={finRef} />
      {fiche && (
        <FicheComplete
          produit={fiche}
          onFermer={() => setFiche(null)}
          onChoisir={() => {
            onChoisir(fiche);
            setFiche(null);
          }}
        />
      )}
    </div>
  );
}
