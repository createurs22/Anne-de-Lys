"use client";

import { useState } from "react";

export function FormulaireConnexion({ lienExpire, retour }: { lienExpire: boolean; retour: string }) {
  const [email, setEmail] = useState("");
  const [etat, setEtat] = useState<"saisie" | "envoi" | "envoye">("saisie");
  const [erreur, setErreur] = useState(lienExpire ? "Ce lien a expiré ou a déjà servi. Demandez-en un nouveau." : "");

  if (etat === "envoye")
    return (
      <div className="mt-8 rounded-xl border border-linen bg-ivory px-5 py-4 text-sm text-navy">
        <p className="font-medium">Vérifiez votre boîte de réception.</p>
        <p className="mt-1 text-graphite">
          Un lien de connexion vient d&apos;être envoyé à <strong className="font-medium text-navy">{email}</strong>. Il est valable 15 minutes.
        </p>
      </div>
    );

  return (
    // Un seul système d'erreur, celui du site (noValidate : aucune bulle du navigateur), dit au départ du champ et à l'envoi.
    <form
      className="mt-8"
      noValidate
      onSubmit={async (e) => {
        e.preventDefault();
        setErreur("");
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())) {
          setErreur("Entrez une adresse e-mail valide.");
          return;
        }
        setEtat("envoi");
        const r = await fetch("/api/auth/lien", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, retour }),
        }).catch(() => null);
        if (r?.ok) setEtat("envoye");
        else {
          setEtat("saisie");
          setErreur((await r?.json().catch(() => null))?.erreur ?? "L'envoi a échoué. Réessayez dans un instant.");
        }
      }}
    >
      <label htmlFor="email" className="text-[11px] font-medium tracking-[0.16em] text-gold-deep">
        VOTRE ADRESSE E-MAIL
      </label>
      <input
        id="email"
        type="email"
        autoComplete="email"
        value={email}
        onChange={(e) => {
          setEmail(e.target.value);
          setErreur("");
        }}
        onBlur={() => email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim()) && setErreur("Entrez une adresse e-mail valide.")}
        aria-invalid={!!erreur}
        aria-describedby={erreur ? "email-erreur" : undefined}
        placeholder="prenom@exemple.fr"
        className={`mt-2 h-12 w-full rounded-full border bg-white px-5 text-navy outline-none focus:border-navy focus:ring-[0.5px] focus:ring-navy ${erreur ? "border-gold-deep" : "border-input"}`}
      />
      {/* Erreurs : filet or foncé et phrase en graphite, jamais de rouge (charte). */}
      {erreur && (
        <p id="email-erreur" role="alert" className="mt-2 flex items-center gap-1.5 text-sm text-graphite">
          <span aria-hidden className="size-1.5 shrink-0 rounded-full bg-gold-deep" /> {erreur}
        </p>
      )}
      <button
        type="submit"
        disabled={etat === "envoi"}
        className="mt-5 h-12 w-full rounded-full bg-navy text-sm font-medium text-ivory hover:bg-[#22355E] disabled:opacity-60"
      >
        {etat === "envoi" ? "Envoi…" : "Recevoir mon lien"}
      </button>
    </form>
  );
}
