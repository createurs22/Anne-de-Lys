"use client";

// Après le paiement (19/12/2026, 18 h 07) : une seule question, la position, puis deux ou trois oreillers.
// Rien n'est coché d'office ; « Non merci » mène à la suite. Paiement séparé (Stripe de test).
import { Check } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { euros, type VueProduit } from "@/lib/vue-produit";
import { POSITIONS, type Position } from "@/lib/oreillers";
import { BulleAnne } from "@/components/anne/bulles";

export function Oreillers({
  commande,
  session,
  avecSommier,
  protection,
}: {
  commande: string;
  session: string;
  avecSommier: boolean;
  protection: { nom: string; prix: number } | null;
}) {
  const [position, setPosition] = useState<Position | null>(null);
  const [liste, setListe] = useState<{ vue: VueProduit; sensation: string }[]>([]);
  const [choisis, setChoisis] = useState<string[]>([]);
  const [prot, setProt] = useState(false);
  const [fini, setFini] = useState(false);
  const [statut, setStatut] = useState<"repos" | "envoi" | "erreur">("repos");
  const [msg, setMsg] = useState("");

  const choisir = async (p: Position) => {
    setPosition(p);
    const r = await fetch(`/api/oreillers?position=${p}`).catch(() => null);
    const d = r ? await r.json().catch(() => ({})) : {};
    setListe(d.oreillers ?? []);
  };
  const payer = async () => {
    setStatut("envoi");
    const r = await fetch("/api/paiement/oreillers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ commande, session, refs: choisis, protection: prot }),
    }).catch(() => null);
    const d = r ? await r.json().catch(() => ({})) : {};
    if (r?.ok && d.url) return void (window.location.href = d.url);
    setMsg(d.erreur ?? "Le paiement n'a pas pu démarrer.");
    setStatut("erreur");
  };
  if (fini) return <BulleAnne>C&apos;est noté. Je vous écris dès que votre date de livraison est confirmée.</BulleAnne>;
  const total = liste.filter((o) => choisis.includes(o.vue.ref)).reduce((s, o) => s + (o.vue.prix ?? 0), 0) + (prot && protection ? protection.prix : 0);

  return (
    <div className="flex flex-col gap-4">
      <BulleAnne>
        Votre lit est commandé. Voulez-vous des oreillers assortis ?{" "}
        {avecSommier ? "Ils arriveront avec votre protège-matelas, avant votre lit." : "Ils arriveront avant votre lit."}
      </BulleAnne>
      <div className="ml-12 flex flex-wrap gap-2" role="radiogroup" aria-label="Votre position de sommeil">
        {POSITIONS.map((p) => (
          <button
            key={p.id}
            role="radio"
            aria-checked={position === p.id}
            onClick={() => choisir(p.id)}
            className={cn("min-h-11 rounded-full border px-4 text-sm", position === p.id ? "border-navy bg-navy text-ivory" : "border-linen bg-white text-navy")}
          >
            {p.libelle}
          </button>
        ))}
      </div>
      {liste.length > 0 && (
        <ul className="m-0 flex list-none flex-col gap-2 p-0">
          {liste.map((o) => {
            const ok = choisis.includes(o.vue.ref);
            return (
              <li key={o.vue.ref} className={cn("flex items-center gap-3 rounded-[20px] bg-white p-4", ok ? "border-2 border-navy" : "border border-linen")}>
                <div className="min-w-0 flex-1">
                  <p className="text-[15px] font-medium text-navy">Oreiller {o.vue.nom}</p>
                  <p className="text-xs text-graphite">{o.sensation}</p>
                  <p className="mt-1 text-sm text-navy">{euros(o.vue.prix ?? 0)}</p>
                </div>
                <button
                  onClick={() => setChoisis((c) => (ok ? c.filter((x) => x !== o.vue.ref) : [...c, o.vue.ref]))}
                  aria-pressed={ok}
                  className={cn("min-h-11 shrink-0 rounded-full px-4 text-sm", ok ? "bg-navy text-ivory" : "border border-linen text-navy")}
                >
                  {ok ? (
                    <span className="flex items-center gap-1.5">
                      <Check className="size-4" aria-hidden /> Ajouté
                    </span>
                  ) : (
                    "Ajouter"
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {!avecSommier && protection && (
        <div className="flex flex-col gap-2">
          <BulleAnne>Un protège-matelas garde votre matelas impeccable : un matelas taché peut perdre sa garantie.</BulleAnne>
          <div className={cn("flex items-center gap-3 rounded-[20px] bg-white p-4", prot ? "border-2 border-navy" : "border border-linen")}>
            <div className="flex-1">
              <p className="text-[15px] font-medium text-navy">Protège-matelas {protection.nom}</p>
              <p className="text-sm text-navy">{euros(protection.prix)}</p>
            </div>
            <button onClick={() => setProt((x) => !x)} aria-pressed={prot} className={cn("min-h-11 rounded-full px-4 text-sm", prot ? "bg-navy text-ivory" : "border border-linen text-navy")}>
              {prot ? "Ajouté" : "Ajouter"}
            </button>
          </div>
        </div>
      )}
      {total > 0 && (
        <>
          <p className="rounded-2xl border border-navy px-4 py-2 text-center text-sm text-navy" role="note">
            Paiement de démonstration : aucun débit
          </p>
          <button onClick={payer} disabled={statut === "envoi"} className="min-h-12 w-full rounded-full bg-navy px-6 text-[15px] font-medium text-ivory disabled:opacity-60">
            {statut === "envoi" ? "Un instant…" : `Payer · ${euros(total)}`}
          </button>
          {statut === "erreur" && <p className="text-xs text-graphite">{msg}</p>}
        </>
      )}
      <button onClick={() => setFini(true)} className="min-h-11 self-start text-sm text-gold-deep underline underline-offset-4">
        Non merci
      </button>
    </div>
  );
}
