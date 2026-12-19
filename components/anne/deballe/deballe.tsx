"use client";

// La déballe en version chat (maquettes du 18/12/2026, page 3) : Anne présente comme en boutique,
// un message court à la fois, un seul visuel par message. Petit séquenceur côté navigateur :
// le modèle n'est pas rappelé entre les messages.
import { useEffect, useRef, useState } from "react";
import { euros, dimensionLisible, phraseGarnissage, type VueProduit } from "@/lib/vue-produit";
import type { Deballe, MessageDeballe } from "@/lib/recommandation";
import { AnneEcrit, BulleAnne } from "@/components/anne/bulles";
import { PhotoProduit } from "@/components/anne/carte-produit";
import Image from "next/image";
import { Preuves } from "@/components/anne/preuves";
import { MarqueProduit } from "@/components/anne/marque-produit";
import { FicheComplete } from "@/components/anne/reco/fiche-complete";
import { SchemaCoupe, SchemaZones } from "./schemas";

const mots = (t: string) => t.trim().split(/\s+/).length;
// Rythme (DA, 18/12/2026 au soir) : « Anne écrit… » 0,9 s (1,2 s au-delà de 35 mots) ;
// lecture 1,5 s + 20 ms par mot, plafonnée à 2,5 s ; un visuel ajoute 0,6 s d'arrivée et 1 s de regard.
const ecrit = (m: MessageDeballe) => (mots(m.texte) > 35 ? 1200 : 900);
const attente = (m: MessageDeballe) => Math.min(2500, 1500 + 20 * mots(m.texte)) + (m.visuel === "aucun" ? 0 : 1000);
const REGARD_REVELATION_MS = 5000; // après la révélation : on attend que le client fasse défiler, sinon 5 s

// La réassurance (test du 18/12/2026) : un seul bloc bleu nuit, le seul de la présentation.
function Reassurance({ p }: { p: VueProduit }) {
  return (
    <div className="flex flex-col gap-3 rounded-[20px] bg-navy p-5 text-ivory">
      <p className="text-[11px] font-medium tracking-[0.18em] text-gold-light">VOUS ÊTES TRANQUILLE</p>
      <p className="font-serif text-[40px] leading-none">
        100 nuits <i className="text-gold-light">d&apos;essai</i>
      </p>
      <p className="text-[15px] leading-relaxed text-ivory/90">
        Après 15 jours d&apos;adaptation, si le confort ne vous va pas,{" "}
        <b className="font-medium text-ivory">c&apos;est moi qui m&apos;occupe de l&apos;échange.</b>
      </p>
      <span className="h-px bg-ivory/20" />
      <p className="text-[15px] text-ivory/90">
        <b className="font-medium text-ivory">10 ans de garantie</b>, avec le sommier associé.
      </p>
      {p.fabriqueEnFrance && (
        <p className="text-[15px] text-ivory/90">
          <b className="font-medium text-ivory">Fabriqué en France</b>, en Normandie, à Criquebeuf-sur-Seine.
        </p>
      )}
    </div>
  );
}

// La marque : l'hôtellerie d'abord (test du 18/12/2026). Noms en texte, jamais de logos d'hôtels.
function CarteHotels({ marque, logo }: { marque: string; logo: string | null }) {
  if (marque.toLowerCase() !== "epeda") return null;
  return (
    <div className="flex flex-col gap-3 rounded-[20px] border border-linen bg-white p-5">
      <div className="flex items-center justify-between gap-3">
        <p className="text-[11px] font-medium tracking-[0.18em] text-gold-deep">LA LITERIE DES GRANDS HÔTELS</p>
        {logo && <Image src={logo} alt="Epeda" width={32} height={32} unoptimized className="size-8 object-contain" />}
      </div>
      <p className="font-serif text-[32px] leading-[1.05] text-navy">
        Près de 4 000 hôtels <i>lui font confiance</i>
      </p>
      <p className="text-sm text-graphite">selon Epeda, en France et à l&apos;étranger, dont&nbsp;:</p>
      <ul className="m-0 flex list-none flex-wrap gap-x-4 gap-y-1 p-0 font-serif text-[24px] leading-tight text-navy">
        {["Sofitel", "Oetker Collection", "Accor", "Barrière"].map((h) => (
          <li key={h}>{h}</li>
        ))}
      </ul>
      <p className="border-t border-linen pt-3 text-xs text-graphite">Fabriqué en Normandie, à Criquebeuf-sur-Seine, depuis 1929.</p>
    </div>
  );
}

// La montée en gamme annoncée : un encart à filet or, dans la bulle d'Anne. Jamais « le meilleur » :
// le choix d'Anne reste le bon choix, l'option du dessus est un plaisir en plus (Alex, 18/12/2026, 23 h 39).
function EncartMeilleur({ d }: { d: Deballe }) {
  if (!d.montee) return null;
  return (
    <div className="mt-3 rounded-2xl border border-gold p-4">
      <p className="text-[11px] font-medium tracking-[0.18em] text-gold-deep">SI VOUS VOULEZ VOUS FAIRE PLAISIR</p>
      <MarqueProduit produit={d.montee} className="mt-2" />
      <div className="mt-1 flex items-baseline justify-between gap-3">
        <p className="font-serif text-[28px] leading-none text-navy">{d.montee.nom}</p>
        {d.montee.prix !== null && <p className="text-lg font-medium text-navy">{euros(d.montee.prix)}</p>}
      </div>
      {d.differences && <p className="mt-2 text-sm text-graphite">{d.differences}</p>}
    </div>
  );
}

function EcartPrix({ d }: { d: Deballe }) {
  if (!d.montee || d.montee.prix === null || d.produit.prix === null) return null;
  const ecart = d.montee.prix - d.produit.prix;
  return (
    <p className="pl-12 text-xs text-graphite">
      Prix en {dimensionLisible(d.dimension)}
      {ecart > 0 ? `, soit ${euros(ecart)} de plus que le ${d.produit.nom}.` : "."}
    </p>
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
            <MarqueProduit produit={p} className="mb-1" />
            <p className="font-serif text-[28px] leading-none text-navy">{p.nom}</p>
            <p className="mt-1 text-xs text-graphite">
              {[p.dimension && dimensionLisible(p.dimension), p.epaisseurCm && `${p.epaisseurCm} cm`].filter(Boolean).join(" · ")}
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

// Le face-à-face en photos (test du 18/12/2026) : le client choisit en touchant une carte.
function FaceAFacePhotos({
  d,
  choisi,
  onChoisir,
}: {
  d: Deballe;
  choisi: string | null;
  onChoisir: (p: VueProduit) => void;
}) {
  const cartes = [
    { p: d.produit, zones: d.zones.produit },
    ...(d.montee ? [{ p: d.montee, zones: d.zones.montee }] : []),
  ];
  return (
    <div className={cartes.length > 1 ? "grid grid-cols-2 gap-2" : "max-w-[220px]"}>
      {cartes.map(({ p, zones }) => {
        const estChoisi = choisi === p.ref;
        return (
          <button
            key={p.ref}
            onClick={() => onChoisir(p)}
            disabled={!!choisi}
            aria-pressed={estChoisi}
            aria-label={`Choisir le ${p.nom}`}
            className={
              "flex flex-col overflow-hidden rounded-[20px] border bg-white text-left transition-[border-color,opacity] duration-300 " +
              (estChoisi ? "border-navy ring-2 ring-navy" : choisi ? "border-linen opacity-50" : "border-linen hover:border-gold")
            }
          >
            {p.photo ? <PhotoProduit produit={p} className="aspect-square w-full" sizes="45vw" /> : <span className="aspect-square w-full bg-ivory" />}
            <span className="flex flex-1 flex-col gap-0.5 p-3">
              <MarqueProduit produit={p} className="text-[11px]" />
              <span className="font-serif text-[24px] leading-tight text-navy">{p.nom}</span>
              <span className="text-xs text-graphite">
                {[p.epaisseurCm && `${p.epaisseurCm} cm`, zones && `${zones} zones`].filter(Boolean).join(" · ")}
              </span>
              {p.prix !== null && <span className="mt-1 text-[15px] font-medium text-navy">{euros(p.prix)}</span>}
              <span className="mt-2 text-xs text-gold-deep">{estChoisi ? "Votre choix" : "Toucher pour choisir"}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}

// La révélation : le lever de rideau, puis le filet or fait une seule fois le tour de la carte.
// Un toucher sur la carte passe l'animation. Sans animation (réglage du téléphone), tout est affiché d'emblée.
function Revelation({ p, onFiche }: { p: VueProduit; onFiche: () => void }) {
  const [passe, setPasse] = useState(false);
  return (
    <div
      className={"adl-rideau relative overflow-hidden rounded-[20px] bg-navy text-ivory" + (passe ? " adl-sans-anim" : "")}
      onClick={() => setPasse(true)}
    >
      <svg className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden preserveAspectRatio="none">
        <rect
          width="100%"
          height="100%"
          rx="20"
          fill="none"
          stroke="#C9A55A"
          strokeWidth="3"
          pathLength={100}
          strokeDasharray="100"
          className="adl-filet"
        />
      </svg>
      {p.photo ? (
        <div className="adl-rideau-lumiere m-2 overflow-hidden rounded-2xl bg-ivory">
          <PhotoProduit produit={p} ambiance className="aspect-[4/3]" />
        </div>
      ) : null}
      <div className="flex flex-col gap-1 px-5 pb-5 pt-3">
        <p className="adl-rideau-texte text-[11px] font-medium tracking-[0.18em] text-gold-light" style={{ animationDelay: "1600ms" }}>
          CHOISI POUR VOUS
        </p>
        <p className="adl-rideau-texte flex items-center gap-2 text-xs text-ivory/80" style={{ animationDelay: "1750ms" }}>
          {p.logoMarque && <Image src={p.logoMarque} alt="" width={20} height={20} unoptimized className="size-5 rounded-sm object-contain" />}
          <span>
            <span className="font-medium text-ivory">{p.marque}</span> · {p.collection}
          </span>
        </p>
        <p className="adl-rideau-texte font-serif text-[40px] leading-none" style={{ animationDelay: "1900ms" }}>
          {p.nom}
        </p>
        <div className="adl-rideau-texte mt-1 flex items-end justify-between gap-3" style={{ animationDelay: "2050ms" }}>
          <span className="text-sm text-ivory/80">
            {[p.dimension && dimensionLisible(p.dimension), p.epaisseurCm && `${p.epaisseurCm} cm`].filter(Boolean).join(" · ")}
          </span>
          {p.prix !== null && <span className="text-xl font-medium">{euros(p.prix)}</span>}
        </div>
        <button
          onClick={(e) => {
            e.stopPropagation();
            onFiche();
          }}
          className="adl-rideau-texte mt-3 min-h-11 self-start text-sm text-gold-light underline underline-offset-4"
          style={{ animationDelay: "2050ms" }}
        >
          Voir la fiche
        </button>
      </div>
    </div>
  );
}

// Pause 2 : le bouton le plus important de la déballe.
function BoutonDecouvrir({ resume, onClick }: { resume?: string; onClick: () => void }) {
  return (
    <div className="flex flex-col gap-2">
      <button onClick={onClick} className="w-full rounded-[20px] bg-navy p-1.5 text-left text-ivory">
        <span className="flex flex-col gap-1 rounded-2xl border border-gold-light px-5 py-4">
          <span className="text-[11px] font-medium tracking-[0.18em] text-gold-light">CHOISI POUR VOUS</span>
          <span className="font-serif text-[28px] leading-tight">
            Découvrir <i>mon</i> matelas
          </span>
        </span>
      </button>
      {resume && <p className="text-xs text-graphite">À partir de vos réponses : {resume}.</p>}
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
  void onQuestion; // plus de bouton « J'ai une question » (pause 3 en version A) : le champ de saisie reste disponible
  const total = d.messages.length;
  const [vus, setVus] = useState(enDirect ? 1 : total); // messages affichés
  const [phase, setPhase] = useState<"ecrit" | "texte" | "visuel">(enDirect ? "ecrit" : "visuel");
  const [pausesPassees, setPausesPassees] = useState<Set<string>>(() => new Set(enDirect ? [] : ["voir", "decouvrir"]));
  const [regardFini, setRegardFini] = useState(!enDirect);
  const [fiche, setFiche] = useState<VueProduit | null>(null);
  const [choisi, setChoisi] = useState<string | null>(null);
  const finRef = useRef<HTMLDivElement>(null);
  const fini = vus >= total && phase === "visuel";
  const courant = d.messages[vus - 1];
  // Pause en cours : le message est affiché et attend le bouton du client.
  const pause = courant && phase === "visuel" && courant.pause && !pausesPassees.has(courant.pause) ? courant.pause : null;
  // Après la révélation : on attend que le client fasse défiler (ou 5 s).
  const regard = !!courant && courant.visuel === "revelation" && phase === "visuel" && !regardFini;

  useEffect(() => {
    onEtat(fini);
  }, [fini, onEtat]);

  // Suit la présentation à l'écran tant que le client ne l'a pas interrompue.
  useEffect(() => {
    if (enDirect && !enPause) finRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [vus, phase, pause, enDirect, enPause]);

  // Regard sur la révélation : le premier défilement du client, ou 5 s, fait arriver la suite.
  useEffect(() => {
    if (!regard) return;
    const fin = () => setRegardFini(true);
    const t = setTimeout(fin, REGARD_REVELATION_MS);
    // On laisse passer le défilement automatique vers la carte avant d'écouter celui du client.
    const ecoute = setTimeout(() => {
      window.addEventListener("wheel", fin, { once: true, passive: true });
      window.addEventListener("touchmove", fin, { once: true, passive: true });
    }, 1200);
    return () => {
      clearTimeout(t);
      clearTimeout(ecoute);
      window.removeEventListener("wheel", fin);
      window.removeEventListener("touchmove", fin);
    };
  }, [regard]);

  useEffect(() => {
    if (!courant || enPause || pause || regard) return;
    if (phase === "ecrit") {
      const t = setTimeout(() => setPhase("texte"), ecrit(courant));
      return () => clearTimeout(t);
    }
    if (phase === "texte") {
      const t = setTimeout(() => setPhase("visuel"), courant.visuel === "aucun" ? 0 : 600);
      return () => clearTimeout(t);
    }
    if (vus >= total) return;
    const t = setTimeout(
      () => {
        setVus((v) => v + 1);
        setPhase("ecrit");
      },
      courant.visuel === "revelation" ? 0 : attente(courant)
    );
    return () => clearTimeout(t);
  }, [courant, phase, vus, total, enPause, pause, regard]);

  const avancer = (p: string) => setPausesPassees((s) => new Set(s).add(p));

  const passer = () => {
    setPausesPassees(new Set(["voir", "decouvrir"]));
    setRegardFini(true);
    setVus(total);
    setPhase("visuel");
  };

  const visuel = (m: MessageDeballe) => {
    switch (m.visuel) {
      case "hotels":
        return <CarteHotels marque={d.produit.marque} logo={d.produit.logoMarque} />;
      case "zones":
        return <SchemaZones zones={d.zones.produit} collection={`Collection ${d.produit.collection}`} />;
      case "coupe":
        return <SchemaCoupe capitonne={d.produit.capitonne} garnissage={phraseGarnissage(d.produit.garnissage)} />;
      case "revelation":
        return <Revelation p={d.produit} onFiche={() => setFiche(d.produit)} />;
      case "produit":
        return <CarteProduitDeballe p={d.produit} capitonne={d.produit.capitonne} onFiche={() => setFiche(d.produit)} />;
      case "reassurance":
        return <Reassurance p={d.produit} />;
      case "preuves":
        return <Preuves fabriqueEnFrance={d.produit.fabriqueEnFrance} />;
      case "montee":
        return null; // l'encart est dans la bulle
      case "choix":
        return (
          <FaceAFacePhotos
            d={d}
            choisi={choisi}
            onChoisir={(p) => {
              setChoisi(p.ref);
              onChoisir(p);
            }}
          />
        );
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
        const montreVisuel = !estCourant || phase === "visuel";
        return (
          <div key={m.n} className="flex flex-col gap-3">
            <BulleAnne>
              <p className="sr-only">
                {m.n} · {m.titre}
              </p>
              <p>{m.texte}</p>
              {m.visuel === "montee" && montreVisuel && <EncartMeilleur d={d} />}
            </BulleAnne>
            {m.visuel === "montee" && montreVisuel && <EcartPrix d={d} />}
            {montreVisuel && m.visuel !== "aucun" && m.visuel !== "montee" && <div className="adl-entree pl-12">{visuel(m)}</div>}
          </div>
        );
      })}
      {pause === "voir" && (
        <div className="adl-entree pl-12">
          <Bouton plein onClick={() => avancer("voir")}>
            Voir comment il est fait
          </Bouton>
        </div>
      )}
      {pause === "decouvrir" && (
        <div className="adl-entree pl-12">
          <BoutonDecouvrir resume={d.resumeReponses} onClick={() => avancer("decouvrir")} />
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
