"use client";

// Écran 1 : l'invitation, côté client. « Son avis compte autant que le vôtre. »
import { Check, Copy, MessageCircle, Send } from "lucide-react";
import { useState } from "react";
import { messageInvitation, type EtatInvitation } from "@/lib/conjoint";

export function InvitationConjoint({
  projetId,
  connecte,
  existante,
  onCreee,
}: {
  projetId: string;
  connecte: boolean;
  existante?: EtatInvitation | null;
  onCreee: (inv: EtatInvitation) => void;
}) {
  const [prenom, setPrenom] = useState(existante?.prenomConjoint ?? "");
  const [message, setMessage] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [lien, setLien] = useState<string | null>(existante ? `/conjoint/${existante.jeton}` : null);
  const [etat, setEtat] = useState<"saisie" | "creation" | "envoye" | "copie" | "plus-tard" | "erreur">(
    existante ? "envoye" : "saisie"
  );
  const texte = message ?? messageInvitation(prenom.trim());

  async function obtenirLien() {
    if (lien) return new URL(lien, window.location.origin).toString();
    setEtat("creation");
    const r = await fetch("/api/conjoint", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ projetId, prenomConjoint: prenom.trim(), emailClient: email.trim() || undefined }),
    }).catch(() => null);
    const d = r ? await r.json().catch(() => null) : null;
    if (!r?.ok || !d?.lien) {
      setEtat("erreur");
      return null;
    }
    setLien(d.lien);
    onCreee(d);
    return d.lien as string;
  }

  async function partager(canal: "message" | "whatsapp" | "copier") {
    const url = await obtenirLien();
    if (!url) return;
    const complet = `${texte} ${url}`;
    if (canal === "whatsapp") {
      window.open(`https://wa.me/?text=${encodeURIComponent(complet)}`, "_blank", "noopener");
      setEtat("envoye");
    } else if (canal === "message" && typeof navigator.share === "function") {
      try {
        await navigator.share({ text: texte, url });
        setEtat("envoye");
      } catch {
        setEtat("saisie"); // partage annulé
      }
    } else {
      await navigator.clipboard?.writeText(complet).catch(() => null);
      setEtat("copie");
    }
  }

  if (etat === "plus-tard")
    return (
      <p className="adl-entree text-sm text-graphite">
        D&apos;accord. Vous pourrez l&apos;inviter plus tard depuis ce message.{" "}
        <button onClick={() => setEtat("saisie")} className="text-gold-deep underline underline-offset-4">
          Inviter maintenant
        </button>
      </p>
    );

  return (
    <div className="adl-entree my-2 rounded-[20px] border border-linen bg-white p-5">
      <p className="text-[11px] font-medium tracking-[0.18em] text-gold-deep">INVITER À DONNER SON AVIS</p>
      <p className="mt-1 font-serif text-[28px] leading-tight text-navy">
        Son avis compte <i>autant</i> que le vôtre.
      </p>

      {etat === "envoye" || etat === "copie" ? (
        <div className="mt-4 flex flex-col gap-2 text-sm text-navy">
          <p className="flex items-center gap-2">
            <Check className="size-4 text-gold-deep" aria-hidden />
            {etat === "copie" ? "Lien copié : collez-le dans votre message." : "Invitation partagée."}
          </p>
          <p className="text-graphite">
            Je vous montre vos deux profils dès que {prenom.trim() || "votre conjoint"} a répondu
            {email || connecte ? ", et je vous préviens par e-mail." : "."}
          </p>
        </div>
      ) : (
        <form className="mt-4 flex flex-col gap-3" onSubmit={(e) => e.preventDefault()}>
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
          {!connecte && (
            <label className="flex flex-col gap-1.5 text-sm text-graphite">
              Votre e-mail, pour être prévenu(e) de sa réponse (facultatif)
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="vous@exemple.fr"
                className="min-h-11 rounded-full border border-input bg-white px-4 text-[15px] text-navy outline-none focus:border-gold"
              />
            </label>
          )}
          <button
            type="button"
            onClick={() => partager("message")}
            disabled={etat === "creation"}
            className="flex min-h-11 items-center justify-center gap-2 rounded-full bg-navy text-sm font-medium text-ivory disabled:opacity-60"
          >
            <Send className="size-4" aria-hidden /> Envoyer par message
          </button>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => partager("whatsapp")}
              disabled={etat === "creation"}
              className="flex min-h-11 items-center justify-center gap-2 rounded-full border border-linen text-sm text-navy hover:border-gold"
            >
              <MessageCircle className="size-4" aria-hidden /> WhatsApp
            </button>
            <button
              type="button"
              onClick={() => partager("copier")}
              disabled={etat === "creation"}
              className="flex min-h-11 items-center justify-center gap-2 rounded-full border border-linen text-sm text-navy hover:border-gold"
            >
              <Copy className="size-4" aria-hidden /> Copier le lien
            </button>
          </div>
          {etat === "erreur" && <p className="text-xs text-destructive">Le lien n&apos;a pas pu être créé. Réessayez dans un instant.</p>}
          <div className="flex items-center justify-between text-xs text-graphite">
            <span>Chacun répond pour soi.</span>
            <button type="button" onClick={() => setEtat("plus-tard")} className="min-h-11 text-gold-deep underline underline-offset-4">
              Plus tard
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
