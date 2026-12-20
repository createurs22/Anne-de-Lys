"use client";

// Écran 2 : le conjoint répond, sans connexion. Trois questions, une à la fois.
import { useState } from "react";
import { profilDepuisReponses, QUESTIONS_CONJOINT, type ReponsesConjoint } from "@/lib/conjoint";
import { cn } from "@/lib/utils";
import { AvatarAnne } from "@/components/anne/bulles";

export function QuestionsConjoint({
  jeton,
  prenomConjoint,
  prenomClient,
  dejaRepondu,
}: {
  jeton: string;
  prenomConjoint: string;
  prenomClient?: string;
  dejaRepondu: boolean;
}) {
  const [etape, setEtape] = useState(dejaRepondu ? 3 : 0);
  const [reponses, setReponses] = useState<ReponsesConjoint>({});
  const [libre, setLibre] = useState(false);
  const [saisie, setSaisie] = useState("");
  const [erreur, setErreur] = useState(false);
  const client = prenomClient || "La personne qui vous a invité";
  const q = QUESTIONS_CONJOINT[Math.min(etape, 2)];

  async function repondre(valeur: string) {
    const suivantes = { ...reponses, [q.cle]: valeur };
    setReponses(suivantes);
    setLibre(false);
    setSaisie("");
    if (etape < 2) return setEtape(etape + 1);
    const r = await fetch("/api/conjoint", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jeton, reponses: suivantes }),
    }).catch(() => null);
    if (r?.ok) setEtape(3);
    else setErreur(true);
  }

  const profil = profilDepuisReponses(reponses);

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-6 px-5 py-8">
      <div className="flex items-center gap-3">
        <AvatarAnne taille={48} />
        <p className="font-serif text-[28px] leading-none text-navy">
          Anne <i>de</i> Lys
        </p>
      </div>

      <p className="adl-entree rounded-[20px] rounded-tl-md border border-linen bg-white px-4 py-3 text-[15px] leading-relaxed text-graphite">
        Bonjour{prenomConjoint ? ` ${prenomConjoint}` : ""}. {client} prépare votre futur lit et tient à votre avis. Trois
        questions, une à la fois.
      </p>

      {etape < 3 ? (
        <div key={etape} className="adl-entree flex flex-col gap-3">
          <p className="text-[11px] font-medium tracking-[0.18em] text-gold-deep">QUESTION {etape + 1} SUR 3</p>
          <div className="flex gap-1.5" aria-hidden>
            {[0, 1, 2].map((i) => (
              <span key={i} className={cn("h-[3px] w-8 rounded-sm", i <= etape ? "bg-gold" : "bg-linen")} />
            ))}
          </div>
          <p className="font-serif text-[26px] leading-snug text-navy">{q.question}</p>
          <div className="flex flex-col gap-2">
            {q.reponses.map((rep, i) => (
              <button
                key={rep}
                onClick={() => repondre(rep)}
                style={{ animationDelay: `${i * 80}ms` }}
                className="adl-entree min-h-12 rounded-2xl border border-linen bg-white px-4 py-3 text-left text-[15px] font-medium text-navy hover:border-gold"
              >
                {rep}
              </button>
            ))}
          </div>
          {libre ? (
            <form noValidate
              onSubmit={(e) => {
                e.preventDefault();
                if (saisie.trim()) repondre(saisie.trim());
              }}
              className="flex gap-2"
            >
              <label htmlFor="libre" className="sr-only">
                Votre réponse
              </label>
              <input
                id="libre"
                autoFocus
                value={saisie}
                onChange={(e) => setSaisie(e.target.value)}
                maxLength={160}
                className="min-h-11 flex-1 rounded-full border border-input px-4 text-[15px] text-navy outline-none focus:border-gold"
              />
              <button type="submit" className="min-h-11 rounded-full bg-navy px-5 text-sm text-ivory">
                Envoyer
              </button>
            </form>
          ) : (
            <button onClick={() => setLibre(true)} className="min-h-11 self-start text-sm text-gold-deep underline underline-offset-4">
              Autre chose ? Dites-le à Anne
            </button>
          )}
          {erreur && <p className="text-xs text-graphite">Vos réponses n&apos;ont pas pu être envoyées. Réessayez.</p>}
        </div>
      ) : (
        <div className="adl-entree flex flex-col gap-4">
          {!dejaRepondu && (
            <div className="rounded-[20px] bg-navy p-5 text-ivory">
              <p className="text-[11px] font-medium tracking-[0.18em] text-gold-light">VOTRE PROFIL DE DORMEUR</p>
              <p className="mt-1 font-serif text-[32px] italic leading-none text-gold-light">{profil.titre}</p>
              <ul className="mt-2 space-y-1 text-sm text-ivory/85">
                {profil.traits.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
            </div>
          )}
          <p className="rounded-[20px] rounded-tl-md border border-linen bg-white px-4 py-3 text-[15px] leading-relaxed text-graphite">
            Merci{prenomConjoint ? ` ${prenomConjoint}` : ""}. {client} est prévenu(e) : je lui propose maintenant un lit pour vous deux.
          </p>
          {!dejaRepondu && (
            <button
              onClick={() => {
                setReponses({});
                setEtape(0);
              }}
              className="min-h-11 self-start text-sm text-gold-deep underline underline-offset-4"
            >
              Revoir mes réponses
            </button>
          )}
        </div>
      )}

      <p className="text-center text-[11px] leading-relaxed text-graphite">
        {client} verra votre profil, pas le détail de vos réponses. Anne est une intelligence artificielle.
      </p>
    </div>
  );
}
