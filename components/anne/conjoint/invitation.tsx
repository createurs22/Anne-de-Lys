"use client";

// Écran 1 : l'invitation, côté client. « Son avis compte autant que le vôtre. »
// Corrigé après le test du 18/12/2026 :
// - le lien est créé dès que la carte s'affiche : le toucher sur « Envoyer par message » ouvre le partage
//   du téléphone tout de suite (iPhone et Android refusent le partage s'il attend une réponse du serveur) ;
// - plus de champ e-mail ici ; après l'envoi, la carte reste et montre où on en est (état gardé avec le projet).
import { Check, Copy, MessageCircle, RotateCw, Send } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { messageInvitation, type EtatInvitation } from "@/lib/conjoint";
import { AvatarAnne } from "@/components/anne/bulles";

const heure = (iso: string) => new Date(iso).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });

export function InvitationConjoint({
  projetId,
  existante,
  chargee,
  onMaj,
}: {
  projetId: string;
  existante?: EtatInvitation | null;
  chargee: boolean; // l'état de l'invitation du projet a été lu (évite d'en créer une deuxième)
  onMaj: (inv: EtatInvitation) => void;
}) {
  const [prenom, setPrenom] = useState(existante?.prenomConjoint ?? "");
  const [message, setMessage] = useState<string | null>(null);
  const [lienCree, setLienCree] = useState<string | null>(null);
  // La carte ne s'affiche que dans le navigateur (chat chargé côté client) : window est disponible.
  const lien = lienCree ?? (existante?.jeton ? `${window.location.origin}/conjoint/${existante.jeton}` : null);
  const [erreur, setErreur] = useState(false);
  const [copie, setCopie] = useState(false);
  const [modifier, setModifier] = useState(false);
  const [plusTard, setPlusTard] = useState(false);
  const creation = useRef(false);
  const texte = message ?? messageInvitation(prenom.trim());
  const envoyee = !!existante?.envoyeeLe && !modifier;

  // Le lien existe avant le toucher.
  useEffect(() => {
    if (lien || !chargee || creation.current) return;
    creation.current = true;
    fetch("/api/conjoint", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ projetId, prenomConjoint: "" }),
    })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d) => {
        setLienCree(d.lien);
        onMaj(d);
      })
      .catch(() => setErreur(true));
  }, [lien, chargee, projetId, onMaj]);

  // Après le partage : prénom et heure d'envoi gardés avec le projet.
  const marquerEnvoyee = () => {
    const jeton = existante?.jeton ?? lien?.split("/conjoint/")[1];
    if (!jeton) return;
    setModifier(false);
    fetch("/api/conjoint", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jeton, prenomConjoint: prenom.trim() }),
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d && onMaj(d))
      .catch(() => null);
  };

  const copier = () => {
    if (!lien) return;
    navigator.clipboard?.writeText(`${texte} ${lien}`).catch(() => null);
    setCopie(true);
    setTimeout(() => setCopie(false), 2500);
    marquerEnvoyee();
  };

  // Appelé directement dans le toucher : aucun « await » avant navigator.share.
  const envoyerParMessage = () => {
    if (!lien) return;
    if (typeof navigator.share !== "function") return copier(); // ordinateur sans partage : on copie le lien
    navigator
      .share({ title: "Anne de Lys", text: texte, url: lien })
      .then(marquerEnvoyee)
      .catch(() => null); // partage annulé : rien ne change
  };

  const whatsapp = () => {
    if (!lien) return;
    window.open(`https://wa.me/?text=${encodeURIComponent(`${texte} ${lien}`)}`, "_blank", "noopener");
    marquerEnvoyee();
  };

  if (plusTard && !envoyee)
    return (
      <p className="adl-entree text-sm text-graphite">
        D&apos;accord. Vous pourrez l&apos;inviter plus tard depuis ce message.{" "}
        <button onClick={() => setPlusTard(false)} className="min-h-11 text-gold-deep underline underline-offset-4">
          Inviter maintenant
        </button>
      </p>
    );

  const qui = existante?.prenomConjoint || prenom.trim() || "votre conjoint";

  if (envoyee)
    return (
      <div className="adl-entree my-1 flex flex-col gap-2">
        <div className="rounded-[20px] border border-linen bg-white p-5">
          <p className="flex items-center gap-2 text-[15px] font-medium text-navy">
            <Check className="size-4 text-gold-deep" aria-hidden /> Invitation envoyée à {qui}
          </p>
          <p className="mt-1 text-sm text-graphite">
            {existante?.repondu ? `${qui} a répondu.` : `En attente de sa réponse · envoyée à ${heure(existante!.envoyeeLe!)}`}
          </p>
          {!existante?.repondu && (
            <div className="mt-3 grid grid-cols-2 gap-2">
              <button
                onClick={() => setModifier(true)}
                className="flex min-h-11 items-center justify-center gap-2 rounded-full border border-linen text-sm text-navy hover:border-gold"
              >
                <RotateCw className="size-4" aria-hidden /> Renvoyer
              </button>
              <button
                onClick={copier}
                className="flex min-h-11 items-center justify-center gap-2 rounded-full border border-linen text-sm text-navy hover:border-gold"
              >
                {copie ? <Check className="size-4" aria-hidden /> : <Copy className="size-4" aria-hidden />}
                {copie ? "Lien copié" : "Copier le lien"}
              </button>
            </div>
          )}
        </div>
        {!existante?.repondu && (
          <div className="flex gap-3">
            <AvatarAnne />
            <p className="rounded-[20px] rounded-tl-md border border-linen bg-white px-4 py-3 text-[15px] leading-relaxed text-graphite">
              Je vous préviens ici dès que {qui} a répondu. En attendant, on continue ?
            </p>
          </div>
        )}
      </div>
    );

  return (
    <div className="adl-entree my-1 rounded-[20px] border border-linen bg-white p-5">
      <p className="text-[11px] font-medium tracking-[0.18em] text-gold-deep">INVITER À DONNER SON AVIS</p>
      <p className="mt-1 font-serif text-[28px] leading-tight text-navy">
        Son avis compte <i>autant</i> que le vôtre.
      </p>
      <form noValidate className="mt-4 flex flex-col gap-3" onSubmit={(e) => e.preventDefault()}>
        <label className="flex flex-col gap-1.5 text-sm text-graphite">
          Son prénom
          <input
            value={prenom}
            onChange={(e) => setPrenom(e.target.value)}
            maxLength={40}
            autoComplete="off"
            className="min-h-11 rounded-full border border-input bg-white px-4 text-[15px] text-navy outline-none focus:border-gold"
          />
        </label>
        <label className="flex flex-col gap-1.5 text-sm text-graphite">
          Le message
          <textarea
            value={texte}
            onChange={(e) => setMessage(e.target.value)}
            rows={3}
            maxLength={300}
            className="resize-none rounded-2xl border border-input bg-ivory px-4 py-3 text-[15px] italic leading-relaxed text-navy outline-none focus:border-gold"
          />
        </label>
        <button
          type="button"
          onClick={envoyerParMessage}
          disabled={!lien}
          className="flex min-h-11 items-center justify-center gap-2 rounded-full bg-navy text-sm font-medium text-ivory disabled:opacity-60"
        >
          <Send className="size-4" aria-hidden /> {lien ? "Envoyer par message" : "Un instant…"}
        </button>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={whatsapp}
            disabled={!lien}
            className="flex min-h-11 items-center justify-center gap-2 rounded-full border border-linen text-sm text-navy hover:border-gold disabled:opacity-60"
          >
            <MessageCircle className="size-4" aria-hidden /> WhatsApp
          </button>
          <button
            type="button"
            onClick={copier}
            disabled={!lien}
            className="flex min-h-11 items-center justify-center gap-2 rounded-full border border-linen text-sm text-navy hover:border-gold disabled:opacity-60"
          >
            {copie ? <Check className="size-4" aria-hidden /> : <Copy className="size-4" aria-hidden />}
            {copie ? "Lien copié" : "Copier le lien"}
          </button>
        </div>
        {erreur && <p className="text-xs text-graphite">Le lien n&apos;a pas pu être créé. Rechargez la page dans un instant.</p>}
        <div className="flex items-center justify-between text-xs text-graphite">
          <span>Chacun répond pour soi.</span>
          {!modifier && (
            <button type="button" onClick={() => setPlusTard(true)} className="min-h-11 text-gold-deep underline underline-offset-4">
              Plus tard
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
