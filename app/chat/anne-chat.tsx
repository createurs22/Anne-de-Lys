"use client";

import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, type UIMessage } from "ai";
import { ArrowUp, BedDouble } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import type { EtatMonLit } from "@/lib/mon-lit";
import { cn } from "@/lib/utils";
import { ecrireEnCours, emailClient, enregistrerProjet, lireEnCours, lireProjet, nouvelId, oublierEnCours, type ConversationEnCours } from "@/lib/projets";
import { estPiste, totalMonLit } from "@/lib/mon-lit";
import { GarderMonLit, PanneauMonLit, ResumeMonLit, type StatutEnregistrement } from "@/components/anne/mon-lit/panneau";
import { AnneEcrit, AvatarAnne, BulleAnne } from "@/components/anne/bulles";
import { Puces, type Puce } from "@/components/anne/puces";
import { InvitationConjoint } from "@/components/anne/conjoint/invitation";
import { DeuxProfils, resumePourAnne } from "@/components/anne/conjoint/deux-profils";
import type { EtatInvitation } from "@/lib/conjoint";
import { INVITATION_CONJOINT } from "@/lib/fonctionnalites";
import { EnvoiRecap } from "@/components/anne/recap/envoi-recap";
import type { Deballe, Presentation, Recommandation } from "@/lib/recommandation";
import { DeballeAnne } from "@/components/anne/deballe/deballe";
import { dimensionLisible, type VueProduit } from "@/lib/vue-produit";
import { CarteProduit } from "@/components/anne/carte-produit";
import { LiensLegaux } from "@/components/site-footer";
import { PresentationRecommandation } from "@/components/anne/reco/recommandation";
import { ModeProjet } from "@/components/anne/projet/mode-projet";
import { SelecteurConfort } from "@/components/anne/selecteur-confort";
import { DernierMot, JeCherche, MONTREZ_MOI, type CleResume } from "@/components/anne/dernier-mot";
import { AvantPaiement } from "@/components/anne/projet/avant-paiement";
import { ParcoursLivraison } from "@/components/anne/livraison/parcours-livraison";
import type { Coordonnees } from "@/lib/coordonnees";
import { etatProjet, prixInstallation, type Compo, type OptionsProjet } from "@/lib/projet";
import { prixLivraison } from "@/lib/livraison";

// Accueil d'Anne (décision d'Alex du 18/12/2026) : version du jour (A) et version du soir (C).
const SUGGESTIONS = [
  "Mon lit me déçoit",
  "Je déménage ou j'emménage",
  "Envie d'un lit plus confortable",
  "Je regarde, sans projet précis",
];

const ACCUEIL_JOUR = [
  "Bonjour, je suis Anne de Lys, une IA, conseillère en literie formée par des experts qui cumulent 25 ans en boutiques de marque.",
  "En une minute, nous allons trouver le lit qui vous va.",
  "Qu'est-ce qui vous amène aujourd'hui ?",
];
const ACCUEIL_SOIR = [
  "Bonsoir. Il est tard et vous pensez à votre lit : c'est souvent le signe qu'il est temps d'en parler.",
  "Je suis Anne de Lys, conseillère literie (une IA).",
  "Qu'est-ce qui vous amène ?",
];
// Le soir : de 20 h à 5 h, à l'heure du client.
const estLeSoir = () => {
  const h = new Date().getHours();
  return h >= 20 || h < 5;
};

// La connexion du client est coupée (fetch en échec dans le navigateur), ou c'est le serveur qui a répondu en erreur.
function reseauCoupe(e: Error) {
  if (typeof navigator !== "undefined" && navigator.onLine === false) return true;
  return e instanceof TypeError || /failed to fetch|networkerror|load failed|network/i.test(e.message);
}

// Avant de quitter une conversation, l'ancien lit rejoint les projets enregistrés s'il contient au moins un produit.
async function garderSiProduit(c: ConversationEnCours) {
  const etat = dernierEtat(c.messages);
  let compo: unknown = null;
  try {
    compo = JSON.parse(localStorage.getItem(`adl:compo:${c.id}`) ?? "null");
  } catch {}
  const produit = (etat?.lignes ?? []).some((l) => l.categorie !== "service" && !estPiste(l));
  if (!etat || (!produit && !compo)) return;
  await enregistrerProjet({ id: c.id, total: totalMonLit(etat), etat, messages: c.messages, nom: c.nom, compo: compo ?? undefined }).catch(() => null);
}

// Le dernier message ne montre rien au client : ni texte, ni question, ni carte.
const VISIBLES = ["tool-poser_question", "tool-montrer_piece", "tool-choisir_confort", "tool-resumer_profil", "tool-presenter_deballe", "tool-presenter_recommandation", "tool-proposer_garder_lit"];
function silence(messages: UIMessage[]) {
  const m = messages.at(-1);
  if (!m) return false;
  if (m.role === "user") return true;
  return !m.parts.some((p) => (p.type === "text" && p.text.trim()) || VISIBLES.includes(p.type));
}

// Le dernier état de « Mon lit » envoyé par Anne.
function dernierEtat(messages: UIMessage[]): EtatMonLit | undefined {
  for (let i = messages.length - 1; i >= 0; i--) {
    const parts = messages[i].parts;
    for (let j = parts.length - 1; j >= 0; j--) {
      const part = parts[j] as { type: string; state?: string; input?: unknown; output?: { etat?: EtatMonLit } };
      // Seulement l'état revérifié par le site (prix du catalogue, et aucune pièce sans le clic du client).
      if (part.type === "tool-mettre_a_jour_mon_lit" && part.state === "output-available" && part.output?.etat) return part.output.etat;
    }
  }
  return undefined;
}

// Mise en forme légère : **gras** et retours à la ligne.
// Message qui porte une présentation : le texte écrit à côté la répéterait (message en double vu au test du 18/12).
const contientPresentation = (m: UIMessage) =>
  m.parts.some((p) => p.type === "tool-presenter_deballe" || p.type === "tool-presenter_recommandation");

function Texte({ texte }: { texte: string }) {
  return (
    <div className="mb-2 rounded-[20px] rounded-tl-md border border-linen bg-white px-4 py-3">
      {texte.split(/\n{2,}/).map((para, i) => (
        <p key={i} className="mb-3 last:mb-0">
          {para.split(/(\*\*[^*]+\*\*)/g).map((bout, k) =>
            bout.startsWith("**") && bout.endsWith("**") ? (
              <strong key={k} className="font-medium text-navy">
                {bout.slice(2, -2)}
              </strong>
            ) : (
              <span key={k}>
                {bout.split("\n").map((ligne, l, arr) => (
                  <span key={l}>
                    {ligne}
                    {l < arr.length - 1 && <br />}
                  </span>
                ))}
              </span>
            )
          )}
        </p>
      ))}
    </div>
  );
}

type Question = { question?: string; reponses?: { libelle?: string; detail?: string }[] };

export function AnneChat({
  premierMessage,
  projetId,
  conversationId,
  presentation = "deballe",
}: {
  premierMessage?: string;
  projetId?: string;
  conversationId?: string;
  presentation?: Presentation;
}) {
  const [initial, setInitial] = useState<{ id: string; messages: UIMessage[]; nom?: string; reprise?: boolean } | null>(null);
  const [nouvelle, setNouvelle] = useState(0);
  // « Bon retour » (bêta test du 20/12/2026) : le client revient par l'accueil avec une conversation sur l'appareil.
  const [bonRetour, setBonRetour] = useState<ConversationEnCours | null>(null);
  useEffect(() => {
    let actif = true;
    (async () => {
      // 1. Un lit enregistré (?projet=…). 2. La conversation en cours sur cet appareil (?c=…, ou /chat sans rien).
      // 3. Sinon une nouvelle conversation (ex. depuis la page d'accueil, avec ?q=…).
      const existant = projetId ? await lireProjet(projetId) : undefined;
      const enCours = conversationId ? lireEnCours(conversationId) : lireEnCours();
      const aUnClient = !!enCours?.messages.some((m) => m.role === "user");
      // Une question tapée sur l'accueil part dans une conversation neuve ; l'ancien lit est gardé dans les projets.
      if (!nouvelle && !projetId && !conversationId && premierMessage && enCours && aUnClient) await garderSiProduit(enCours);
      const depuisAccueil = (() => {
        try {
          const drapeau = sessionStorage.getItem("adl:depuis-accueil") === "1";
          sessionStorage.removeItem("adl:depuis-accueil");
          const r = document.referrer ? new URL(document.referrer) : null;
          return drapeau || (!!r && r.host === location.host && r.pathname === "/");
        } catch {
          return false;
        }
      })();
      if (!nouvelle && !projetId && !conversationId && !premierMessage && enCours && aUnClient && depuisAccueil) {
        if (actif) setBonRetour(enCours);
        return;
      }
      const reprendre = !nouvelle && enCours && enCours.messages.length && (conversationId ? enCours.id === conversationId : !premierMessage);
      // Un identifiant inconnu sur cet appareil garde son identifiant (jamais une autre conversation à sa place).
      // Le lit composé d'un projet enregistré revient avec lui (autre appareil, navigation privée).
      if (existant?.compo)
        try {
          if (!localStorage.getItem(`adl:compo:${existant.id}`)) localStorage.setItem(`adl:compo:${existant.id}`, JSON.stringify(existant.compo));
        } catch {
          /* stockage indisponible */
        }
      const choix = existant
        ? { id: existant.id, messages: existant.messages, nom: existant.nom }
        : reprendre
          ? { id: enCours.id, messages: enCours.messages, nom: enCours.nom, reprise: true }
          : { id: !nouvelle && conversationId ? conversationId : nouvelId(), messages: [] };
      if (!actif) return;
      // L'adresse garde l'identifiant (et perd ?q=…) : recharger la page reprend la même conversation.
      if (!existant) window.history.replaceState(null, "", `/chat?c=${encodeURIComponent(choix.id)}`);
      setInitial(choix);
    })();
    return () => {
      actif = false;
    };
  }, [projetId, conversationId, premierMessage, nouvelle]);
  if (bonRetour) {
    const dim = dernierEtat(bonRetour.messages)?.profil?.dimension;
    return (
      <div className="flex-1 overflow-y-auto">
        <div className="mx-auto flex w-full max-w-2xl flex-col gap-4 px-5 py-8 md:px-8">
          <BulleAnne>
            {/* Validé par Alex (20/12/2026) */}
            Bon retour. On reprend votre lit{dim ? ` ${dimensionLisible(dim.replace(/\s*[x×]\s*/i, "x"))}` : ""} ?
          </BulleAnne>
          <div className="ml-12 flex flex-wrap gap-2">
            <button
              onClick={() => {
                const c = bonRetour;
                setBonRetour(null);
                window.history.replaceState(null, "", `/chat?c=${encodeURIComponent(c.id)}`);
                setInitial({ id: c.id, messages: c.messages, nom: c.nom, reprise: true });
              }}
              className="min-h-11 rounded-full bg-navy px-5 text-sm font-medium text-ivory"
            >
              Reprendre mon lit
            </button>
            <button
              onClick={async () => {
                await garderSiProduit(bonRetour);
                oublierEnCours(bonRetour.id);
                setBonRetour(null);
                setNouvelle((n) => n + 1);
              }}
              className="min-h-11 rounded-full border border-linen bg-white px-5 text-sm text-navy"
            >
              Commencer un autre lit
            </button>
          </div>
        </div>
      </div>
    );
  }
  if (!initial) return <div className="flex-1" />;
  return (
    <ChatAnne
      key={initial.id}
      projetId={initial.id}
      messagesInitiaux={initial.messages}
      nomInitial={initial.nom}
      presentation={presentation}
      premierMessage={initial.messages.length || initial.reprise ? undefined : conversationId ? undefined : premierMessage}
      onRecommencer={() => {
        oublierEnCours(initial.id);
        setInitial(null);
        setNouvelle((n) => n + 1);
      }}
    />
  );
}

function ChatAnne({
  premierMessage,
  projetId,
  messagesInitiaux,
  nomInitial,
  presentation,
  onRecommencer,
}: {
  premierMessage?: string;
  projetId: string;
  messagesInitiaux: UIMessage[];
  nomInitial?: string;
  presentation: Presentation;
  onRecommencer: () => void;
}) {
  const { messages, sendMessage, status, error, regenerate } = useChat({
    id: projetId,
    messages: messagesInitiaux,
    transport: new DefaultChatTransport({ api: "/api/chat", body: { presentation } }),
  });
  const [sauvegarde, setSauvegarde] = useState<{ pour?: unknown; statut: StatutEnregistrement }>({ statut: "non" });
  const [nomLit, setNomLit] = useState(nomInitial ?? "");
  const [confirmer, setConfirmer] = useState(false);
  const [connecte, setConnecte] = useState(false);
  const [emailConnu, setEmailConnu] = useState<string | undefined>();
  useEffect(() => {
    emailClient().then((e) => {
      setConnecte(!!e);
      if (e) setEmailConnu(e);
    });
  }, []);

  // Invitation du conjoint : on suit sa réponse (toutes les 15 s tant qu'il n'a pas répondu).
  const [invitation, setInvitation] = useState<EtatInvitation | null>(null);
  const [invitationChargee, setInvitationChargee] = useState(false);
  useEffect(() => {
    if (!INVITATION_CONJOINT) return; // invitation retirée du MVP (interrupteur éteint)
    let actif = true;
    let minuteur: ReturnType<typeof setTimeout> | undefined;
    const suivre = async () => {
      const d = await fetch(`/api/conjoint?projet=${encodeURIComponent(projetId)}`, { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : null))
        .catch(() => null);
      if (!actif) return;
      setInvitationChargee(true);
      if (d) setInvitation(d);
      if (d && !d.repondu) minuteur = setTimeout(suivre, 15_000);
    };
    suivre();
    return () => {
      actif = false;
      clearTimeout(minuteur);
    };
  }, [projetId, invitation?.jeton]);
  const [saisie, setSaisie] = useState("");
  const [panneauOuvert, setPanneauOuvert] = useState(false);
  const finRef = useRef<HTMLDivElement>(null);
  const saisieRef = useRef<HTMLTextAreaElement>(null);
  const [precision, setPrecision] = useState(false);
  // ChatAnne ne s'affiche qu'après le chargement côté navigateur : l'heure du client est fiable ici.
  const [soir] = useState(estLeSoir);
  const envoye = useRef(false);

  useEffect(() => {
    if (premierMessage && !envoye.current) {
      envoye.current = true;
      sendMessage({ text: premierMessage });
    }
  }, [premierMessage, sendMessage]);

  useEffect(() => {
    finRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, status]);

  const etatChat = useMemo(() => dernierEtat(messages), [messages]);

  // La conversation est gardée sur l'appareil à chaque message (un rechargement reprend là où on en était).
  useEffect(() => {
    if (messages.length && status !== "streaming") ecrireEnCours({ id: projetId, messages, nom: nomLit || undefined });
  }, [messages, status, projetId, nomLit]);

  // Le mode projet (19/12/2026, 1 h 25) : dès que le matelas est choisi, le client compose son lit.
  // Il est gardé dans ce navigateur, par projet. « Mon lit » suit alors le lit composé.
  const cleCompo = `adl:compo:${projetId}`;
  const [compo, setCompo] = useState<Compo | null>(() => {
    try {
      const v = localStorage.getItem(cleCompo);
      return v ? (JSON.parse(v) as Compo) : null;
    } catch {
      return null;
    }
  });
  const [vue, setVue] = useState<"chat" | "projet" | "livraison" | "paiement">(() => (compo ? "projet" : "chat"));
  // Les coordonnées de livraison, gardées sur cet appareil seulement (rien n'est envoyé avant le paiement).
  const cleCoord = `adl:coord:${projetId}`;
  const [coord, setCoord] = useState<{ brouillon?: Partial<Coordonnees>; valide?: Coordonnees } | null>(() => {
    try {
      const v = localStorage.getItem(cleCoord);
      return v ? JSON.parse(v) : null;
    } catch {
      return null;
    }
  });
  const majCoord = (c: { brouillon?: Partial<Coordonnees>; valide?: Coordonnees }) => {
    setCoord(c);
    try {
      localStorage.setItem(cleCoord, JSON.stringify(c));
    } catch {}
  };
  const [options, setOptions] = useState<OptionsProjet | null>(null);
  const [retrait, setRetrait] = useState<string | null>(null);
  const aimeMoelleux = /moelleux|enveloppant|cocoon/i.test(etatChat?.profil.confort ?? "");
  useEffect(() => {
    try {
      if (compo) localStorage.setItem(cleCompo, JSON.stringify(compo));
    } catch {
      /* stockage indisponible : le lit composé vit le temps de la visite */
    }
  }, [compo, cleCompo]);
  useEffect(() => {
    if (!compo) return;
    let actif = true;
    const q = new URLSearchParams({ matelas: compo.matelasRef, dimension: compo.dimension, moelleux: aimeMoelleux ? "1" : "0" });
    fetch(`/api/projet?${q}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((o) => actif && setOptions(o));
    return () => {
      actif = false;
    };
  }, [compo?.matelasRef, compo?.dimension, aimeMoelleux]); // eslint-disable-line react-hooks/exhaustive-deps
  const etatCompose = useMemo(
    () => (compo && options && options.matelas.ref === compo.matelasRef ? etatProjet(compo, options, etatChat?.profil) : undefined),
    [compo, options, etatChat]
  );
  const etat = etatCompose ?? etatChat;

  // Un cadeau qui repart quand le client retire le sommier ou la tête de lit : Anne le dit en une phrase.
  const majCompo = (c: Partial<Compo>) => {
    if (!compo) return;
    const suivant = { ...compo, ...c };
    if (compo.sommierRef && !suivant.sommierRef)
      setRetrait(
        `Sans sommier, le protège-matelas n'est plus offert${options?.protection?.prix ? ` : il est à ${options.protection.prix} €` : ""}.`
      );
    else if (compo.sommierRef && compo.teteRef && !suivant.teteRef)
      setRetrait(
        `Sans tête de lit, la livraison dans votre chambre n'est plus offerte : elle reste possible en option, à ${prixLivraison(2)} €.`
      );
    else if (c.sommierRef || c.teteRef) setRetrait(null);
    setCompo(suivant);
  };
  // Le statut « enregistré » ne vaut que pour l'état du lit au moment de l'enregistrement.
  const enregistre = sauvegarde.pour === etat || sauvegarde.statut === "erreur" ? sauvegarde.statut : "non";
  const total = totalMonLit(etat);
  const occupe = status === "submitted" || status === "streaming";

  const envoyer = (texte: string, ajouts?: string[]) => {
    const t = texte.trim();
    if (!t || occupe) return;
    // Anne reçoit l'état du lit composé en mode projet, pour répondre sans le redemander.
    // « ajouts » : la pièce que le client vient de choisir d'un clic (seule façon d'entrer dans « Mon lit »).
    sendMessage({ text: t, ...(ajouts?.length ? { metadata: { ajouts } } : {}) }, etatCompose ? { body: { projet: etatCompose } } : undefined);
    setRepris(false);
    setSaisie("");
    setPrecision(false);
  };

  const garderLeLit = async () => {
    if (!etat) return;
    const r = await enregistrerProjet({ id: projetId, total, etat, messages, nom: nomLit || undefined, compo: compo ?? undefined });
    setSauvegarde({ pour: etat, statut: !r ? "erreur" : r.enLigne ? "ok" : "local" });
    return r?.projet ?? null;
  };
  // « Je vous garde votre lit ? » n'apparaît dans le chat qu'à deux moments : juste après le premier
  // « C'est celui-là » (un lit vient d'être choisi) et quand Anne l'appelle parce que le client va réfléchir.
  const litChoisi = (etat?.lignes ?? []).some((l) => l.categorie !== "service" && !estPiste(l));
  const indexPremierChoix = messages.findIndex(
    (m) => m.role === "user" && m.parts.some((pt) => pt.type === "text" && /^c'est celui-là/i.test(pt.text))
  );
  const carteGarder = (
    <GarderMonLit connecte={connecte} enregistre={enregistre} onEnregistrer={garderLeLit} retour={`/chat?projet=${projetId}`} />
  );

  // « Anne retient : … » : ce qu'Anne a retenu de la réponse du client (champ retient de mettre_a_jour_mon_lit).
  // Pendant les questions (avant la présentation), seul le badge « Mon lit mis à jour » s'affiche (18/12 au soir).
  const indexPresentation = messages.findIndex((m) => contientPresentation(m));
  const retenuApres = (idx: number) => {
    const suivant = messages[idx + 1];
    if (!suivant || suivant.role !== "assistant") return null;
    // Le dernier mot : pas de « Anne retient » sous la réponse au budget (la carte en tient lieu),
    // mais oui sous une correction (19/12/2026, 2 h 20).
    const resume = suivant.parts.find((pt) => pt.type === "tool-resumer_profil") as { input?: { corrige?: string } } | undefined;
    if (resume && !resume.input?.corrige) return null;
    if (!resume && (indexPresentation < 0 || idx < indexPresentation)) return null;
    for (const pt of suivant.parts) {
      const r = (pt as { type: string; input?: { retient?: string } }).type === "tool-mettre_a_jour_mon_lit"
        ? (pt as { input?: { retient?: string } }).input?.retient
        : undefined;
      if (r) return r.replace(/\.?$/, ".");
    }
    return null;
  };

  // Déballe : présentation en cours (une seule à la fois). Si le client écrit, elle se met en pause ; « Je reprends ? ».
  const [deballeFinie, setDeballeFinie] = useState(true);
  const [repris, setRepris] = useState(false);
  const surEtatDeballe = setDeballeFinie;
  const indexDeballe = messages.findLastIndex((m) =>
    m.parts.some((pt) => pt.type === "tool-presenter_deballe" && (pt as { state?: string }).state === "output-available")
  );
  const deballeInterrompue = indexDeballe >= 0 && indexDeballe < messages.length - 1;
  const deballeEnPause = deballeInterrompue && !deballeFinie && !repris;

  // « C'est celui-là » : le matelas entre dans « Mon lit » et le mode projet démarre (19/12/2026, 1 h 25).
  // Sans dimension connue (ancienne présentation), on laisse Anne confirmer le choix.
  const choisirProduit = (p: VueProduit) => {
    if (!p.dimension) return envoyer(`C'est celui-là : le ${p.nom}.`, [p.ref]);
    setCompo({ matelasRef: p.ref, dimension: p.dimension, etape: 2, gardeSommier: false });
    setRetrait(null);
    setVue("projet");
  };
  const poserQuestion = (texte = "") => {
    setVue("chat");
    setSaisie(texte);
    setTimeout(() => saisieRef.current?.focus(), 50);
  };

  const preciser = () => {
    setPrecision(true);
    saisieRef.current?.focus();
  };

  // Texte du message client qui suit un message d'Anne (la réponse choisie).
  const reponseApres = (index: number) => {
    const suivant = messages[index + 1];
    if (!suivant || suivant.role !== "user") return undefined;
    return suivant.parts.map((p) => (p.type === "text" ? p.text : "")).join("").trim();
  };

  // La réassurance sur le choix en ligne : une seule fois par conversation, même si Anne la redemande.
  const premiereReassurance = (idx: number) =>
    !messages
      .slice(0, idx)
      .some((m) => m.parts.some((pt) => pt.type === "tool-poser_question" && (pt as { input?: { rassurer?: boolean } }).input?.rassurer));

  // « C'est tout, montrez-moi » : « Je cherche votre lit. » jusqu'à la présentation.
  const dernierClient = messages.findLast((m) => m.role === "user");
  const chercheLeLit =
    !!dernierClient &&
    dernierClient.parts.some((pt) => pt.type === "text" && pt.text.startsWith(MONTREZ_MOI.slice(0, 12))) &&
    !messages.at(-1)?.parts.some((pt) => pt.type === "tool-presenter_deballe" && (pt as { state?: string }).state === "output-available");
  const rechercheEnCours = messages.at(-1)?.parts.some(
    (p) => p.type === "tool-rechercher_produits" && (p as { state?: string }).state !== "output-available"
  );

  return (
    <div className="flex min-h-0 flex-1">
      {compo && options && etatCompose && vue === "projet" ? (
        <section className="flex min-w-0 flex-1 flex-col">
          <ModeProjet
            compo={compo}
            options={options}
            etat={etatCompose}
            aimeMoelleux={aimeMoelleux}
            accesDifficile={/escalier|etroit|étroit|couloir|colima|sans ascenseur|tourne/i.test(etatChat?.profil.acces ?? "")}
            retrait={retrait}
            onMaj={majCompo}
            onQuestion={() => poserQuestion()}
            onChangerTaille={() => poserQuestion("Je voudrais changer la taille de mon lit.")}
            onCommander={() => setVue(coord?.valide?.relu ? "paiement" : "livraison")}
            onOuvrirMonLit={() => setPanneauOuvert(true)}
            onDemander={(t) => {
              setVue("chat");
              envoyer(t);
            }}
          />
        </section>
      ) : compo && options && etatCompose && (vue === "livraison" || (vue === "paiement" && !coord?.valide?.relu)) ? (
        <section className="flex min-w-0 flex-1 flex-col">
          <ParcoursLivraison
            installation={!!(compo.installation || (compo.sommierRef && compo.teteRef))}
            prerempli={{
              email: emailConnu,
              acces: etatChat?.profil.acces,
              residenceSecondaire: /secondaire/i.test(etatChat?.profil.logement ?? ""),
            }}
            initial={coord?.valide ?? coord?.brouillon}
            onRetour={() => setVue("projet")}
            onQuestion={() => poserQuestion()}
            onGarder={() => setPanneauOuvert(true)}
            onBrouillon={(b) => majCoord({ brouillon: b })}
            onTermine={(c) => {
              majCoord({ valide: c });
              setVue("paiement");
            }}
            onDemandeIle={async (c) => {
              majCoord({ brouillon: c });
              const r = await fetch("/api/demande-ile", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ etat: etatCompose, coordonnees: c, conversation: projetId }),
              }).catch(() => null);
              return !!r?.ok;
            }}
          />
        </section>
      ) : compo && options && etatCompose && vue === "paiement" ? (
        <section className="flex min-w-0 flex-1 flex-col">
          <AvantPaiement
            etat={etatCompose}
            matelas={options.matelas}
            onRetour={() => setVue("projet")}
            garder={carteGarder}
            onGarder={garderLeLit}
            retour={`/chat?projet=${projetId}`}
            coordonnees={coord?.valide}
            onModifierCoordonnees={() => {
              majCoord({ brouillon: coord?.valide ? { ...coord.valide, relu: undefined } : undefined });
              setVue("livraison");
            }}
            conversation={projetId}
            installation={{
              cochee: !!compo.installation,
              prix: prixInstallation(compo, options),
              offerte: !!(compo.matelasRef && compo.sommierRef && compo.teteRef),
              onBasculer: () => majCompo({ installation: !compo.installation }),
            }}
          />
        </section>
      ) : (
      /* Conversation */
      <section className="flex min-w-0 flex-1 flex-col">
        <div className="flex-1 overflow-y-auto">
          <div className="mx-auto w-full max-w-2xl px-5 pb-6 pt-8 md:px-8">
            {/* Présentation d'Anne */}
            <div className="mb-8 flex items-center gap-4">
              <AvatarAnne taille={56} />
              <div className="flex-1">
                <p className="font-serif text-2xl leading-none text-navy">Anne de Lys</p>
                <p className="mt-1.5 text-[11px] font-medium tracking-[0.16em] text-gold-deep">
                  CONSEILLÈRE LITERIE · IA
                </p>
              </div>
              {messages.length > 0 &&
                (confirmer ? (
                  <span className="flex items-center gap-3 text-sm">
                    {litChoisi || compo ? (
                      <>
                        {/* Validé par Alex (20/12/2026) : sans connexion, le lit n'est gardé que sur cet appareil. */}
                        <span className="text-graphite">
                          {connecte ? "Je garde ce lit dans vos projets avant de recommencer ?" : "Je garde ce lit sur cet appareil avant de recommencer ?"}
                        </span>
                        <button
                          onClick={async () => {
                            await garderLeLit();
                            onRecommencer();
                          }}
                          className="min-h-11 text-navy underline underline-offset-4"
                        >
                          Oui, gardez-le
                        </button>
                        <button onClick={onRecommencer} className="min-h-11 text-gold-deep underline underline-offset-4">
                          Non, effacez tout
                        </button>
                      </>
                    ) : (
                      <>
                        <span className="text-graphite">Tout effacer ?</span>
                        <button onClick={onRecommencer} className="min-h-11 text-navy underline underline-offset-4">
                          Oui
                        </button>
                        <button onClick={() => setConfirmer(false)} className="min-h-11 text-gold-deep underline underline-offset-4">
                          Non
                        </button>
                      </>
                    )}
                  </span>
                ) : (
                  <button onClick={() => setConfirmer(true)} className="min-h-11 text-sm text-gold-deep underline underline-offset-4">
                    Recommencer
                  </button>
                ))}
            </div>

            {/* Le message d'accueil reste en tête de la conversation (il disparaissait après une erreur). */}
            {(
              <div className="flex gap-3">
                <AvatarAnne />
                <div className="rounded-[20px] rounded-tl-md border border-linen bg-white px-4 py-3 text-[15px] leading-relaxed text-graphite">
                  {(soir ? ACCUEIL_SOIR : ACCUEIL_JOUR).map((ligne) => (
                    <p key={ligne} className="mb-3 last:mb-0">
                      {ligne}
                    </p>
                  ))}
                </div>
              </div>
            )}

            <div className="space-y-6">
              {messages.map((m, idx) =>
                m.role === "user" ? (
                  <div key={m.id} className="flex flex-col items-end gap-1">
                    <div className="max-w-[85%] rounded-2xl rounded-br-md bg-navy px-4 py-2.5 text-[15px] leading-relaxed text-ivory">
                      {m.parts.map((p, i) => (p.type === "text" ? <span key={i}>{p.text}</span> : null))}
                    </div>
                    {!!(m.metadata as { ajouts?: string[] } | undefined)?.ajouts?.length &&
                      (() => {
                        const t = m.parts.map((p) => (p.type === "text" ? p.text : "")).join("");
                        return /^Ajouter /.test(t) ? (
                          <p className="adl-entree max-w-[85%] text-right text-xs text-gold-deep">
                            Ajouté à votre lit : {t.replace(/^Ajouter /, "").replace(/\.$/, "")}
                          </p>
                        ) : null;
                      })()}
                    {retenuApres(idx) && (
                      <p className="adl-entree max-w-[85%] text-right text-xs text-graphite">Anne retient : {retenuApres(idx)}</p>
                    )}
                  </div>
                ) : (
                  <div key={m.id} className="flex gap-3">
                    <AvatarAnne />
                    <div className="min-w-0 flex-1 text-[15px] leading-relaxed text-graphite">
                      {m.parts.map((p, i) => {
                        if (p.type === "text")
                          return contientPresentation(m) ? null : <Texte key={i} texte={p.text} />;
                        if (p.type === "tool-poser_question") {
                          const q = (p as { input?: Question }).input;
                          const sortie = (p as { state?: string; output?: { ok?: boolean; reponse?: string | null; reaction?: null } }).output;
                          // Une question refusée par le garde-fou (pas de réponse au client) ne s'affiche pas : la relance la remplace.
                          if (!q || (p as { state?: string }).state !== "output-available" || sortie?.ok === false) return null;
                          const derniere = idx === messages.length - 1;
                          return (
                            <Puces
                              key={i}
                              reponse={sortie?.reponse ?? undefined}
                              reaction={sortie?.reaction === null ? undefined : (q as { reaction?: string }).reaction}
                              rassurer={(q as { rassurer?: boolean }).rassurer && premiereReassurance(idx)}
                              question={q.question}
                              reponses={(q.reponses ?? []).filter((r): r is Puce => !!r?.libelle)}
                              active={derniere && !occupe}
                              choisie={reponseApres(idx)}
                              onChoisir={envoyer}
                              onPreciser={preciser}
                            />
                          );
                        }
                        if (p.type === "tool-montrer_piece") {
                          const o = (p as { state?: string; output?: { produit?: VueProduit; bouton?: string; phrase?: string | null } }).output;
                          if (!o?.produit || !o.bouton) return null;
                          const deja = (dernierEtat(messages)?.lignes ?? []).some((l) => l.ref === o.produit!.ref);
                          const active = idx === messages.length - 1 && !occupe && !deja;
                          return (
                            <div key={i} className="ml-12 flex max-w-sm flex-col gap-3">
                              {o.phrase && <p className="text-[15px] text-graphite">{o.phrase}</p>}
                              <CarteProduit produit={o.produit} />
                              {deja ? null : (
                                <button
                                  disabled={!active}
                                  onClick={() => envoyer(`${o.bouton}.`, [o.produit!.ref])}
                                  className="min-h-12 rounded-full bg-navy px-6 text-[15px] font-medium text-ivory disabled:opacity-50"
                                >
                                  {o.bouton}
                                </button>
                              )}
                            </div>
                          );
                        }
                        if (p.type === "tool-choisir_confort") {
                          const cf = (p as { input?: { proposition?: number; sensations?: number[] } }).input;
                          if (!cf?.proposition) return null;
                          return (
                            <SelecteurConfort
                              key={i}
                              proposition={cf.proposition}
                              sensations={(cf.sensations ?? [cf.proposition]).filter((n) => n >= 1 && n <= 7)}
                              active={idx === messages.length - 1 && !occupe}
                              onValider={envoyer}
                            />
                          );
                        }
                        if (p.type === "tool-resumer_profil") {
                          const corrige = (p as { input?: { corrige?: CleResume } }).input?.corrige;
                          const profil = dernierEtat(messages.slice(0, idx + 1))?.profil ?? {};
                          return (
                            <DernierMot
                              key={i}
                              profil={profil}
                              corrige={corrige}
                              active={idx === messages.length - 1 && !occupe}
                              onChoisir={envoyer}
                              onAutre={preciser}
                            />
                          );
                        }
                        if (p.type === "tool-presenter_deballe") {
                          const sortie = (p as { state?: string; output?: Deballe | { ok: false } }).output;
                          if (!sortie || !sortie.ok || idx !== indexDeballe) return null;
                          return (
                            <DeballeAnne
                              key={i}
                              d={sortie}
                              enDirect={idx === messages.length - 1}
                              enPause={deballeInterrompue && !repris}
                              onEtat={surEtatDeballe}
                              onChoisir={choisirProduit}
                              onQuestion={preciser}
                            />
                          );
                        }
                        if (p.type === "tool-presenter_recommandation") {
                          const sortie = (p as { state?: string; output?: Recommandation | { ok: false } }).output;
                          if (!sortie || !sortie.ok) return null;
                          return (
                            <PresentationRecommandation
                              key={i}
                              reco={sortie}
                              active={idx === messages.length - 1 && !occupe}
                              onChoisir={choisirProduit}
                            />
                          );
                        }
                        if (p.type === "tool-proposer_garder_lit") return litChoisi ? <div key={i} className="my-2">{carteGarder}</div> : null;
                        if (p.type === "tool-envoyer_recapitulatif")
                          return <EnvoiRecap key={i} etat={etat} nom={nomLit || undefined} />;
                        if (p.type === "tool-inviter_conjoint" && INVITATION_CONJOINT)
                          return (
                            <InvitationConjoint
                              key={i}
                              projetId={projetId}
                              existante={invitation}
                              chargee={invitationChargee}
                              onMaj={setInvitation}
                            />
                          );
                        if (
                          p.type === "tool-mettre_a_jour_mon_lit" &&
                          (p as { state?: string }).state === "output-available"
                        )
                          return (
                            <button
                              key={i}
                              onClick={() => setPanneauOuvert(true)}
                              className="my-2 inline-flex items-center gap-1.5 rounded-full border border-linen bg-ivory px-3 py-1 text-xs text-gold-deep lg:pointer-events-none"
                            >
                              <BedDouble className="size-3.5" aria-hidden />
                              Mon lit mis à jour
                            </button>
                          );
                        return null;
                      })}
                      {idx === indexPremierChoix + 1 && litChoisi && <div className="my-2">{carteGarder}</div>}
                    </div>
                  </div>
                )
              )}

              {INVITATION_CONJOINT && invitation?.repondu && (
                <DeuxProfils
                  invitation={invitation}
                  etat={etat}
                  dejaEnvoye={messages.some(
                    (m) => m.role === "user" && m.parts.some((pt) => pt.type === "text" && pt.text.includes("a répondu aux trois questions"))
                  )}
                  onDemander={() => envoyer(resumePourAnne(invitation))}
                />
              )}

              {deballeEnPause && status === "ready" && (
                <div className="flex justify-center">
                  <button
                    onClick={() => setRepris(true)}
                    className="min-h-11 rounded-full border border-gold bg-white px-5 text-sm text-navy"
                  >
                    Je reprends la présentation ?
                  </button>
                </div>
              )}

              {occupe && chercheLeLit ? (
                <JeCherche />
              ) : (
                (status === "submitted" || rechercheEnCours) && (
                  <AnneEcrit texte={rechercheEnCours ? "Anne consulte le catalogue" : "Anne écrit"} />
                )
              )}

              {/* Anne s'est tue (test du 19/12, 19 h : « J'ai acheté un matelas chez Emma ») : jamais de silence sans issue. */}
              {!error && status === "ready" && silence(messages) && (
                <div className="rounded-xl border border-linen bg-ivory px-4 py-3 text-sm text-graphite">
                  Anne n&apos;a pas terminé sa réponse.{" "}
                  <button onClick={() => regenerate()} className="min-h-11 text-navy underline underline-offset-4">
                    Lui redemander
                  </button>
                </div>
              )}
              {/* Bêta test du 20/12 (3 h) : le message ne doit plus accuser le client quand la panne vient du serveur. */}
              {error && (
                <div className="flex flex-col items-start gap-2 rounded-xl border border-linen bg-ivory px-4 py-3 text-sm text-graphite" role="alert">
                  <p>
                    {reseauCoupe(error)
                      ? "La connexion semble coupée. Votre lit est gardé : réessayez dès qu'elle revient."
                      : "Je suis momentanément indisponible. Votre lit est gardé : réessayez dans quelques minutes."}
                  </p>
                  {process.env.NEXT_PUBLIC_VERCEL_ENV !== "production" && (
                    <p className="break-all text-[11px] text-graphite/80">Détail (préprod seulement) : {error.message}</p>
                  )}
                  <button onClick={() => regenerate()} className="min-h-11 rounded-full border border-navy bg-white px-5 text-navy">
                    Réessayer
                  </button>
                </div>
              )}
            </div>
            <div ref={finRef} />
          </div>
        </div>

        {/* Saisie */}
        <div className="border-t border-border bg-white">
          <div className="mx-auto w-full max-w-2xl px-5 py-4 md:px-8">
            {compo && options && (
              <button
                onClick={() => setVue("projet")}
                className="mb-3 min-h-11 w-full rounded-full border border-gold bg-ivory px-5 text-sm text-navy"
              >
                Reprendre la composition de mon lit
              </button>
            )}
            {messages.length === 0 && (
              <div className="mb-3 flex flex-wrap gap-2">
                {SUGGESTIONS.map((s) => (
                  <button
                    key={s}
                    onClick={() => envoyer(s)}
                    className="rounded-full border border-linen bg-ivory px-3.5 py-1.5 text-sm text-navy transition-colors hover:border-gold"
                  >
                    {s}
                  </button>
                ))}
              </div>
            )}
            <form noValidate
              onSubmit={(e) => {
                e.preventDefault();
                envoyer(saisie);
              }}
              className="flex items-end gap-2 rounded-3xl border border-input bg-white py-1.5 pl-5 pr-1.5 focus-within:ring-2 focus-within:ring-gold/40"
            >
              <textarea
                ref={saisieRef}
                value={saisie}
                onChange={(e) => setSaisie(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    envoyer(saisie);
                  }
                }}
                rows={1}
                placeholder={
                  indexDeballe >= 0 && !deballeFinie
                    ? "Une question ? Je vous écoute."
                    : precision
                      ? "Dites-en plus à Anne avec vos mots…"
                      : "Écrivez à Anne…"
                }
                aria-label="Votre message à Anne"
                className="max-h-40 min-h-[40px] flex-1 resize-none bg-transparent py-2 text-[15px] text-navy outline-none placeholder:text-muted-foreground"
              />
              <button
                type="submit"
                aria-label="Envoyer"
                disabled={!saisie.trim() || occupe}
                className="flex size-10 shrink-0 items-center justify-center rounded-full bg-navy text-ivory transition-opacity disabled:opacity-30"
              >
                <ArrowUp className="size-4" />
              </button>
            </form>
            <p className="mt-2 text-center text-[11px] text-muted-foreground">
              Anne est une intelligence artificielle. Elle peut se tromper : vérifiez les points importants avant de commander.
            </p>
            {/* Pied de page discret dans le chat : sous le champ, jamais par-dessus (bêta test du 20/12/2026). */}
            <LiensLegaux className="-mb-1 [&_a]:min-h-7 [&_ul]:text-[11px]" />
          </div>
        </div>

        {/* Résumé collant de « Mon lit » sur mobile */}
        <ResumeMonLit etat={etat} total={total} onOuvrir={() => setPanneauOuvert(true)} />
      </section>
      )}

      {/* Panneau « Mon lit » : colonne fixe sur ordinateur, panneau qui monte depuis le bas sur mobile */}
      {panneauOuvert && (
        <button
          aria-label="Fermer « Mon lit »"
          onClick={() => setPanneauOuvert(false)}
          className={cn("fixed inset-0 z-40 bg-navy/30", vue === "projet" && compo ? "" : "lg:hidden")}
        />
      )}
      <aside
        className={cn(
          "flex-col border-l border-border bg-ivory",
          // Mode projet (B26) : sur ordinateur, un seul panneau « Mon lit » (celui du mode projet) ; celui-ci ne s'ouvre qu'à la demande.
          vue === "projet" && compo
            ? panneauOuvert
              ? "adl-monte fixed inset-x-0 bottom-0 top-12 z-50 flex rounded-t-[20px] lg:left-auto lg:w-[420px] lg:rounded-none"
              : "hidden"
            : cn(
                "lg:static lg:flex lg:w-[380px] xl:w-[420px]",
                panneauOuvert ? "adl-monte fixed inset-x-0 bottom-0 top-12 z-50 flex rounded-t-[20px] lg:rounded-none" : "hidden"
              )
        )}
      >
        <PanneauMonLit
          etat={etat}
          nom={nomLit}
          onRenommer={(n) => setNomLit(n)}
          total={total}
          enregistre={enregistre}
          connecte={connecte}
          retour={`/chat?projet=${projetId}`}
          onEnregistrer={garderLeLit}
          onFermer={() => setPanneauOuvert(false)}
        />
      </aside>
    </div>
  );
}
