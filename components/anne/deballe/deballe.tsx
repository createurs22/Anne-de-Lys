"use client";

// La déballe en version chat (maquettes du 18/12/2026, page 3) : Anne présente comme en boutique,
// un message court à la fois, un seul visuel par message. Petit séquenceur côté navigateur :
// le modèle n'est pas rappelé entre les messages.
import { useCallback, useEffect, useRef, useState } from "react";
import { euros, dimensionLisible, phraseGarnissage, type VueProduit, cm } from "@/lib/vue-produit";
import type { Deballe, MessageDeballe } from "@/lib/recommandation";
import { AnneEcrit, BulleAnne } from "@/components/anne/bulles";
import { PhotoProduit } from "@/components/anne/carte-produit";
import Image from "next/image";
import { Preuves } from "@/components/anne/preuves";
import { MarqueProduit } from "@/components/anne/marque-produit";
import { FicheComplete } from "@/components/anne/reco/fiche-complete";
import { SchemaCoupe, SchemaZones } from "./schemas";
import { FicheRevelee } from "./fiche-revelee";
import { Eventail } from "./eventail";
import { PrixAnne } from "@/components/anne/prix-anne";
import { ArrowRight } from "lucide-react";

const mots = (t: string) => t.trim().split(/\s+/).length;
// Rythme (DA, 18/12/2026 au soir) : « Anne écrit… » 0,9 s (1,2 s au-delà de 35 mots) ;
// lecture 1,5 s + 20 ms par mot, plafonnée à 2,5 s ; un visuel ajoute 0,6 s d'arrivée et 1 s de regard.
const ecrit = (m: MessageDeballe) => (mots(m.texte) > 35 ? 1200 : 900);
// Plus lent (test du 19/12/2026, 18 h : « Pourquoi elle va trop vite ? ») : un message avec un visuel reste au moins
// 4 s, plus 0,3 s par mot ; sans visuel, 1,5 s + 20 ms par mot, plafonné à 2,5 s.
const attente = (m: MessageDeballe) =>
  m.visuel === "aucun" ? Math.min(2500, 1500 + 20 * mots(m.texte)) : 4000 + 300 * mots(m.texte);

// La réassurance : un seul bloc bleu nuit, le seul du parcours (juste avant le paiement depuis le 19/12/2026).
// avecSommier (21/12/2026) : les promesses suivent la composition ; non précisé (déballe), la phrase d'origine.
export function Reassurance({ p, avecSommier }: { p: VueProduit; avecSommier?: boolean }) {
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
        {avecSommier === false ? (
          <>
            <b className="font-medium text-ivory">7 ans de garantie</b> pour le matelas.
          </>
        ) : avecSommier ? (
          <b className="font-medium text-ivory">10 ans de garantie avec le sommier</b>
        ) : (
          <>
            <b className="font-medium text-ivory">10 ans de garantie</b>, avec le sommier associé.
          </>
        )}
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
      <p className="mt-1 font-serif text-[28px] leading-none text-navy">{d.montee.nom}</p>
      {d.differences && <p className="mt-2 text-sm text-graphite">{d.differences}</p>}
      {d.montee.prix !== null && (
        <PrixAnne prix={d.montee.prix} prixConseille={d.montee.prixConseille} marque={d.montee.marque} taille="encart" className="mt-3" />
      )}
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
              {[p.dimension && dimensionLisible(p.dimension), p.epaisseurCm && `${cm(p.epaisseurCm)}`].filter(Boolean).join(" · ")}
            </p>
          </div>
        </div>
        {p.prix !== null && <PrixAnne prix={p.prix} prixConseille={p.prixConseille} marque={p.marque} taille="face" className="mt-2" />}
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
            <span className="flex min-w-0 flex-1 flex-col gap-0.5 p-3">
              <MarqueProduit produit={p} className="text-[11px]" />
              <span className="font-serif text-[24px] leading-tight text-navy">{p.nom}</span>
              <span className="text-xs text-graphite">
                {[p.epaisseurCm && `${cm(p.epaisseurCm)}`, zones && `${zones} zones`].filter(Boolean).join(" · ")}
              </span>
              {p.prix !== null && (
                <PrixAnne prix={p.prix} prixConseille={p.prixConseille} marque={p.marque} taille="face" className="mt-2" />
              )}
              <span className="mt-2 text-xs text-gold-deep">{estChoisi ? "Votre choix" : "Toucher pour choisir"}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}

// La révélation : le lever de rideau, puis un trait d'or fait une seule fois le tour de la carte
// (prompt CTO du 19/12/2026, section 4). Total 1,8 s pour le rideau ; un toucher sur la carte saute à la fin.
// Les styles de base sont l'état final : sans animation (toucher, réglage du téléphone, rechargement), tout est en place.
function Revelation({ p, anime, onFiche }: { p: VueProduit; anime: boolean; onFiche: () => void }) {
  const [passe, setPasse] = useState(!anime);
  const texte = (i: number) => ({ animationDelay: `${1600 + i * 80}ms` });
  return (
    <div
      className={"adl-rideau relative overflow-hidden rounded-[20px] bg-navy text-ivory md:grid md:grid-cols-2" + (passe ? " adl-sans-anim" : "")}
      onClick={() => setPasse(true)}
    >
      {/* Le filet or de la carte, fermé une fois le tour fait */}
      <span aria-hidden className="adl-filet-ferme pointer-events-none absolute inset-0 rounded-[20px] border border-gold-light" />
      {/* Le trait d'or qui fait le tour, une seule fois */}
      <svg className="adl-trace pointer-events-none absolute inset-0 h-full w-full overflow-visible" aria-hidden>
        <rect
          x="0.75"
          y="0.75"
          width="99%"
          height="99%"
          rx="19.5"
          fill="none"
          stroke="#C9A55A"
          strokeWidth="1.5"
          pathLength={1000}
          strokeDasharray="120 880"
          className="adl-trace-trait"
          style={{ width: "calc(100% - 1.5px)", height: "calc(100% - 1.5px)" }}
        />
      </svg>
      {p.photo ? (
        <div className="relative m-2 overflow-hidden rounded-2xl bg-ivory md:m-3">
          <PhotoProduit produit={p} ambiance className="aspect-[4/3] md:h-full" />
          {/* Le voile bleu nuit, qui s'ouvre comme deux rideaux */}
          <span aria-hidden className="adl-voile adl-voile-g absolute inset-y-0 left-0 w-1/2 bg-navy" />
          <span aria-hidden className="adl-voile adl-voile-d absolute inset-y-0 right-0 w-1/2 bg-navy" />
        </div>
      ) : null}
      <div className="flex flex-col gap-1 px-5 pb-5 pt-3 md:justify-center md:py-6">
        <p className="adl-rideau-texte text-[11px] font-medium tracking-[0.18em] text-gold-light" style={texte(0)}>
          LE CHOIX D&apos;ANNE
        </p>
        <p className="adl-rideau-texte flex items-center gap-2 text-xs text-ivory/80" style={texte(1)}>
          {p.logoMarque && <Image src={p.logoMarque} alt="" width={20} height={20} unoptimized className="size-5 rounded-sm object-contain" />}
          <span>
            <span className="font-medium text-ivory">{p.marque}</span> · {p.collection}
          </span>
        </p>
        <p className="adl-rideau-texte font-serif text-[40px] leading-none md:text-[48px]" style={texte(2)}>
          {p.nom}
        </p>
        <p className="adl-rideau-texte text-sm text-ivory/80" style={texte(2)}>
          {[p.dimension && dimensionLisible(p.dimension), p.epaisseurCm && `${cm(p.epaisseurCm)}`].filter(Boolean).join(" · ")}
        </p>
        {p.prix !== null && (
          <div className="adl-rideau-texte mt-3 border-t border-linen/25 pt-3" style={texte(3)}>
            <PrixAnne prix={p.prix} prixConseille={p.prixConseille} marque={p.marque} taille="carte" surNuit />
          </div>
        )}
        <button
          onClick={(e) => {
            e.stopPropagation();
            onFiche();
          }}
          className="adl-rideau-texte mt-3 min-h-11 self-start text-sm text-gold-light underline underline-offset-4"
          style={texte(4)}
        >
          Voir la fiche
        </button>
      </div>
    </div>
  );
}

// Pause 2 : le bouton le plus important de la déballe (bleu nuit, arrondi 18 px, filet or clair intérieur).
function BoutonDecouvrir({ resume, onClick }: { resume?: string; onClick: () => void }) {
  return (
    <div className="flex flex-col gap-2">
      <button onClick={onClick} className="w-full rounded-[18px] bg-navy p-1.5 text-left text-ivory">
        {/* L'anneau or respire lentement deux fois, « mon matelas » se souligne, la flèche avance : deux fois, et c'est tout */}
        <span className="adl-anneau flex items-center justify-between gap-4 rounded-[13px] border border-gold-light px-5 py-4">
          <span className="flex flex-col gap-1">
            <span className="text-[11px] font-medium tracking-[0.18em] text-gold-light">CHOISI POUR VOUS</span>
            <span className="font-serif text-[28px] leading-tight">
              Découvrir{" "}
              <span className="adl-souligne">
                <i>mon</i> matelas
              </span>
            </span>
          </span>
          <span aria-hidden className="flex size-11 shrink-0 items-center justify-center rounded-full border border-gold-light text-gold-light">
            <ArrowRight className="adl-fleche size-5" />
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
  const [pausesPassees, setPausesPassees] = useState<Set<string>>(() => new Set(enDirect ? [] : ["voir", "continuer", "decouvrir"]));
  // Le client remonte pour relire : la présentation s'arrête, plus aucun défilement automatique ; « Reprendre ↓ ».
  const [relit, setRelit] = useState(false);
  const enAttente = enPause || relit;
  const [basAtteint, setBasAtteint] = useState(!enDirect); // le client a fait défiler jusqu'au bas de la fiche révélée
  const [fiche, setFiche] = useState<VueProduit | null>(null);
  const [choisi, setChoisi] = useState<string | null>(null);
  const finRef = useRef<HTMLDivElement>(null);
  const revelationRef = useRef<HTMLDivElement>(null);
  // 3.6 : « Voir les autres choix ↓ » reste visible dès l'ouverture de la fiche, jusqu'à ce que l'éventail entre dans l'écran.
  const [eventailVu, setEventailVu] = useState(false);
  const eventailRef = useCallback((el: HTMLDivElement | null) => {
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver((e) => {
      if (e.some((x) => x.isIntersecting)) {
        setEventailVu(true);
        io.disconnect();
      }
    });
    io.observe(el);
  }, []);
  const fini = vus >= total && phase === "visuel";
  const courant = d.messages[vus - 1];
  // Pause en cours : le message est affiché et attend le bouton du client.
  const pause = courant && phase === "visuel" && courant.pause && !pausesPassees.has(courant.pause) ? courant.pause : null;
  // Après la révélation : rien n'arrive tant que le client n'a pas atteint le bas de la fiche (19/12/2026, 1 h 25).
  const regard = !!courant && courant.visuel === "revelation" && phase === "visuel" && !basAtteint;

  useEffect(() => {
    onEtat(fini);
  }, [fini, onEtat]);

  // Suit la présentation à l'écran tant que le client ne l'a pas interrompue. Sur la fiche révélée, on s'arrête
  // en haut de la fiche : c'est le client qui la fait défiler.
  useEffect(() => {
    if (!enDirect || enAttente) return;
    if (regard) revelationRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    else finRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
    // Le bouton « Découvrir mon matelas » monte dans l'écran (défilement doux).
  }, [vus, phase, pause, enDirect, enAttente, regard]);

  // Détecte le client qui remonte, d'après SON geste (molette, doigt, touches), jamais d'après la position seule :
  // quand le contenu raccourcit (« Anne écrit » qui disparaît), le navigateur recule tout seul, ce qui figeait
  // la présentation et rendait « Reprendre ↓ » sans effet (test d'Alex du 20/12/2026, 1 h 34).
  // Revenir près du bas relance la présentation.
  useEffect(() => {
    if (!enDirect || fini) return;
    let el: HTMLElement | null = finRef.current?.parentElement ?? null;
    while (el && !/(auto|scroll)/.test(getComputedStyle(el).overflowY)) el = el.parentElement;
    const zone = el;
    const cible: HTMLElement | Window = zone ?? window;
    const presDuBas = () =>
      zone
        ? zone.scrollHeight - zone.scrollTop - zone.clientHeight < 120
        : document.documentElement.scrollHeight - window.scrollY - window.innerHeight < 120;
    const remonte = () => requestAnimationFrame(() => !presDuBas() && setRelit(true));
    const surMolette = (e: Event) => (e as WheelEvent).deltaY < -2 && remonte();
    let doigt: number | null = null;
    const surToucher = (e: Event) => (doigt = (e as TouchEvent).touches[0]?.clientY ?? null);
    const surGlisser = (e: Event) => {
      const y = (e as TouchEvent).touches[0]?.clientY;
      if (doigt !== null && y !== undefined && y - doigt > 12) remonte();
      if (y !== undefined) doigt = y;
    };
    const surTouche = (e: KeyboardEvent) => ["ArrowUp", "PageUp", "Home"].includes(e.key) && remonte();
    const surDefilement = () => presDuBas() && setRelit(false);
    cible.addEventListener("wheel", surMolette, { passive: true });
    cible.addEventListener("touchstart", surToucher, { passive: true });
    cible.addEventListener("touchmove", surGlisser, { passive: true });
    cible.addEventListener("scroll", surDefilement, { passive: true });
    window.addEventListener("keydown", surTouche);
    return () => {
      cible.removeEventListener("wheel", surMolette);
      cible.removeEventListener("touchstart", surToucher);
      cible.removeEventListener("touchmove", surGlisser);
      cible.removeEventListener("scroll", surDefilement);
      window.removeEventListener("keydown", surTouche);
    };
  }, [enDirect, fini]);

  useEffect(() => {
    if (!courant || enAttente || pause || regard) return;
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
      // Le client vient de toucher le bouton de la pause (« Continuer »…) : la suite arrive tout de suite,
      // sans attendre le temps de lecture du message (test d'Alex du 20/12/2026, 1 h 43 : « ça bug encore »).
      courant.visuel === "revelation" ? 1200 : courant.pause && pausesPassees.has(courant.pause) ? 400 : attente(courant)
    );
    return () => clearTimeout(t);
  }, [courant, phase, vus, total, enAttente, pause, regard, pausesPassees]);

  const avancer = (p: string) => setPausesPassees((s) => new Set(s).add(p));
  // Le bas de la fiche ne compte qu'une fois le lever de rideau joué (2 s), pour une fiche qui tient dans l'écran.
  const finDeFiche = useCallback(() => {
    setTimeout(() => setBasAtteint(true), 2000);
  }, []);

  // « Passer la présentation » mène directement à la révélation ; la suite se joue ensuite normalement.
  const iRevelation = d.messages.findIndex((m) => m.visuel === "revelation");
  const passer = () => {
    setPausesPassees(new Set(["voir", "decouvrir"]));
    if (iRevelation < 0 || vus > iRevelation) {
      setBasAtteint(true);
      setVus(total);
    } else setVus(iRevelation + 1);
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
        return d.pourquoi ? (
          <FicheRevelee p={d.produit} pourquoi={d.pourquoi} zones={d.zones.produit} anime={enDirect} onBas={finDeFiche} />
        ) : (
          <Revelation p={d.produit} anime={enDirect} onFiche={() => setFiche(d.produit)} />
        );
      case "eventail":
        return (
          <Eventail
            d={d}
            choisi={choisi}
            onChoisir={(p) => {
              setChoisi(p.ref);
              onChoisir(p);
            }}
          />
        );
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
      {!fini && (iRevelation < 0 || vus <= iRevelation) && (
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
          <div
            key={m.n}
            className="flex flex-col gap-3"
            ref={m.visuel === "revelation" ? revelationRef : m.visuel === "eventail" ? eventailRef : undefined}
          >
            <BulleAnne>
              {/* Lecteurs d'écran (B29) : les étapes se numérotent 1, 2, 3… dans l'ordre affiché. */}
              <p className="sr-only">
                {i + 1} · {m.titre}
              </p>
              <p>{m.texte}</p>
              {m.visuel === "montee" && montreVisuel && <EncartMeilleur d={d} />}
            </BulleAnne>
            {m.visuel === "montee" && montreVisuel && <EcartPrix d={d} />}
            {montreVisuel && m.visuel !== "aucun" && m.visuel !== "montee" && (
              // La fiche révélée et l'éventail prennent toute la largeur du téléphone.
              <div className={m.visuel === "revelation" || m.visuel === "eventail" ? "adl-entree md:pl-12" : "adl-entree pl-12"}>{visuel(m)}</div>
            )}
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
      {pause === "continuer" && (
        <div className="adl-entree pl-12">
          <Bouton plein onClick={() => avancer("continuer")}>
            Continuer
          </Bouton>
        </div>
      )}
      {pause === "decouvrir" && (
        <div className="adl-entree pl-12">
          <BoutonDecouvrir resume={d.resumeReponses} onClick={() => avancer("decouvrir")} />
        </div>
      )}
      {iRevelation >= 0 && vus > iRevelation && !eventailVu && !relit && d.messages.some((m) => m.visuel === "eventail") && (
        <div className="sticky bottom-3 z-20 flex justify-center">
          <button
            onClick={() => finRef.current?.scrollIntoView({ behavior: "smooth", block: "end" })}
            className="min-h-11 rounded-full border border-linen bg-white px-4 text-[13px] text-navy"
          >
            Voir les autres choix ↓
          </button>
        </div>
      )}
      {relit && !fini && (
        <div className="sticky bottom-3 z-20 flex justify-center">
          <button
            onClick={() => {
              setRelit(false);
              finRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
            }}
            className="min-h-11 rounded-full border border-linen bg-white px-5 text-sm text-navy shadow-sm"
          >
            Reprendre ↓
          </button>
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
