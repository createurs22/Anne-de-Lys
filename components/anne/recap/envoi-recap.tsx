"use client";

// « Je vous envoie le récapitulatif de votre lit » : le lien est créé dès l'affichage de la carte,
// pour que le toucher sur « Envoyer » ouvre le partage du téléphone tout de suite
// (leçon du bug de l'invitation : iPhone et Android refusent le partage s'il attend le serveur).
import { Check, Copy, Send } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { EtatMonLit } from "@/lib/mon-lit";

export function EnvoiRecap({ etat, nom }: { etat?: EtatMonLit; nom?: string }) {
  const [lien, setLien] = useState<string | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);
  const [etape, setEtape] = useState<"pret" | "envoye" | "copie">("pret");
  const fait = useRef(false);

  useEffect(() => {
    if (fait.current || !etat?.lignes?.length) return;
    fait.current = true;
    fetch("/api/recap", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ etat, nom }),
    })
      .then(async (r) => {
        const d = await r.json().catch(() => ({}));
        if (r.ok && d.lien) setLien(d.lien);
        else setErreur(d.erreur ?? "Le récapitulatif n'a pas pu être créé.");
      })
      .catch(() => setErreur("Le récapitulatif n'a pas pu être créé."));
  }, [etat, nom]);

  const texte = "Voici le lit que je prépare avec Anne de Lys :";
  const copier = () => {
    if (!lien) return;
    navigator.clipboard?.writeText(`${texte} ${lien}`).catch(() => null);
    setEtape("copie");
  };
  // Aucun « await » avant navigator.share : il doit partir dans le toucher.
  const envoyer = () => {
    if (!lien) return;
    if (typeof navigator.share !== "function") return copier();
    navigator
      .share({ title: "Mon lit · Anne de Lys", text: texte, url: lien })
      .then(() => setEtape("envoye"))
      .catch(() => null);
  };

  if (!etat?.lignes?.length)
    return <p className="text-sm text-graphite">Votre lit est encore vide : je vous enverrai le récapitulatif dès qu&apos;il aura pris forme.</p>;

  return (
    <div className="adl-entree my-1 rounded-[20px] border border-linen bg-white p-5">
      <p className="text-[11px] font-medium tracking-[0.18em] text-gold-deep">LE RÉCAPITULATIF DE VOTRE LIT</p>
      <p className="mt-1 text-sm text-graphite">En lecture seule, valable 30 jours. La personne qui l&apos;ouvre n&apos;a besoin de rien d&apos;autre.</p>
      {etape !== "pret" && (
        <p className="mt-3 flex items-center gap-2 text-sm text-navy">
          <Check className="size-4 text-gold-deep" aria-hidden /> {etape === "copie" ? "Lien copié : collez-le dans votre message." : "Récapitulatif envoyé."}
        </p>
      )}
      <div className="mt-4 grid gap-2 sm:grid-cols-2">
        <button
          onClick={envoyer}
          disabled={!lien}
          className="flex min-h-11 items-center justify-center gap-2 rounded-full bg-navy text-sm font-medium text-ivory disabled:opacity-60"
        >
          <Send className="size-4" aria-hidden /> {lien ? "Envoyer le récapitulatif" : "Un instant…"}
        </button>
        <button
          onClick={copier}
          disabled={!lien}
          className="flex min-h-11 items-center justify-center gap-2 rounded-full border border-linen text-sm text-navy hover:border-gold disabled:opacity-60"
        >
          <Copy className="size-4" aria-hidden /> Copier le lien
        </button>
      </div>
      {erreur && <p className="mt-2 text-xs text-destructive">{erreur}</p>}
    </div>
  );
}
