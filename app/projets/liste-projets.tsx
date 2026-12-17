"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { lireProjets, supprimerProjet, type ProjetEnregistre } from "@/lib/projets";

const euros = (n: number) =>
  new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(n);
const date = (iso: string) =>
  new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }).format(new Date(iso));

export function ListeProjets() {
  const [projets, setProjets] = useState<ProjetEnregistre[] | null>(null);
  useEffect(() => setProjets(lireProjets()), []);

  if (!projets) return null;
  if (!projets.length)
    return (
      <div className="mt-10 rounded-2xl border border-linen bg-ivory px-6 py-10 text-center">
        <p className="font-serif text-2xl text-navy">Aucun projet pour l&apos;instant.</p>
        <p className="mt-2 text-sm text-graphite">Construisez votre lit avec Anne, puis enregistrez-le pour le retrouver ici.</p>
        <Link href="/chat" className="mt-6 inline-block rounded-full bg-navy px-6 py-3 text-sm font-medium text-ivory">
          Créer mon lit
        </Link>
      </div>
    );

  return (
    <ul className="mt-8 divide-y divide-linen border-y border-linen">
      {projets.map((p) => (
        <li key={p.id} className="flex flex-wrap items-center justify-between gap-4 py-5">
          <div className="min-w-0">
            <p className="font-medium text-navy">{p.titre}</p>
            <p className="text-sm text-muted-foreground">
              {p.etat.lignes.length} article{p.etat.lignes.length > 1 ? "s" : ""} · enregistré le {date(p.enregistreLe)}
            </p>
          </div>
          <div className="flex items-center gap-5">
            <span className="font-serif text-2xl text-navy">{euros(p.total)}</span>
            <Link
              href={`/chat?projet=${p.id}`}
              className="rounded-full border border-navy px-4 py-2 text-sm text-navy hover:bg-ivory"
            >
              Reprendre avec Anne
            </Link>
            <button
              onClick={() => {
                supprimerProjet(p.id);
                setProjets(lireProjets());
              }}
              className="text-sm text-muted-foreground underline underline-offset-4"
            >
              Supprimer
            </button>
          </div>
        </li>
      ))}
    </ul>
  );
}
