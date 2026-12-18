"use client";

import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, type UIMessage } from "ai";
import { ArrowUp, BedDouble, Check, ChevronUp, PenLine, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import type { EtatMonLit } from "@/lib/mon-lit";
import { cn } from "@/lib/utils";
import { enregistrerProjet, lireProjet, nouvelId } from "@/lib/projets";

// Accueil d'Anne (décision d'Alex du 18/12/2026) : version du jour (A) et version du soir (C).
const SUGGESTIONS = [
  "Mon lit me déçoit",
  "Je déménage ou j'emménage",
  "Envie d'un lit plus confortable",
  "Juste un oreiller ou une couette",
  "Je regarde, sans projet précis",
];

const ACCUEIL_JOUR = [
  "Bonjour, je suis Anne de Lys, conseillère en literie.",
  "Je suis une IA, formée par des experts qui cumulent 25 ans en boutiques de marque. En une minute, nous allons trouver le lit qui vous va.",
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

const euros = (n: number) =>
  new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(n);

// Le dernier état de « Mon lit » envoyé par Anne.
function dernierEtat(messages: UIMessage[]): EtatMonLit | undefined {
  for (let i = messages.length - 1; i >= 0; i--) {
    const parts = messages[i].parts;
    for (let j = parts.length - 1; j >= 0; j--) {
      const part = parts[j] as { type: string; state?: string; input?: unknown };
      if (
        part.type === "tool-mettre_a_jour_mon_lit" &&
        (part.state === "input-available" || part.state === "output-available") &&
        part.input
      ) {
        return part.input as EtatMonLit;
      }
    }
  }
  return undefined;
}

// Mise en forme légère : **gras** et retours à la ligne.
function Texte({ texte }: { texte: string }) {
  return (
    <>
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
    </>
  );
}

type Question = { question?: string; reponses?: { libelle?: string; detail?: string }[] };

// Question d'Anne avec réponses toutes prêtes : le client clique pour avancer.
function QuestionAnne({
  q,
  active,
  choisie,
  onChoisir,
  onPreciser,
}: {
  q: Question;
  active: boolean;
  choisie?: string;
  onChoisir: (texte: string) => void;
  onPreciser: () => void;
}) {
  const reponses = (q.reponses ?? []).filter((r) => r?.libelle);
  return (
    <div className="my-2">
      {q.question && <p className="mb-3 font-serif text-[21px] leading-snug text-navy">{q.question}</p>}
      <div className="grid gap-2 sm:grid-cols-2">
        {reponses.map((r, i) => {
          const estChoisie = choisie === r.libelle;
          return (
            <button
              key={i}
              disabled={!active}
              onClick={() => onChoisir(r.libelle!)}
              className={cn(
                "group flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-left transition-all",
                active && "border-linen bg-white hover:-translate-y-px hover:border-gold hover:shadow-sm",
                !active && estChoisie && "border-navy bg-navy text-ivory",
                !active && !estChoisie && "border-linen bg-white opacity-45"
              )}
            >
              <span>
                <span className={cn("block text-[15px] font-medium", estChoisie && !active ? "text-ivory" : "text-navy")}>
                  {r.libelle}
                </span>
                {r.detail && (
                  <span className={cn("block text-xs", estChoisie && !active ? "text-ivory/70" : "text-muted-foreground")}>
                    {r.detail}
                  </span>
                )}
              </span>
              {estChoisie && !active ? (
                <Check className="size-4 shrink-0 text-gold" aria-hidden />
              ) : (
                <span className="size-4 shrink-0 rounded-full border border-linen transition-colors group-hover:border-gold" />
              )}
            </button>
          );
        })}
      </div>
      {active && reponses.length > 0 && (
        <button
          onClick={onPreciser}
          className="mt-3 inline-flex items-center gap-1.5 text-sm text-gold-deep underline-offset-4 hover:underline"
        >
          <PenLine className="size-3.5" aria-hidden />
          Autre chose ? Précisez-le à Anne
        </button>
      )}
    </div>
  );
}

function AvatarAnne({ taille = 36 }: { taille?: number }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/anne-avatar.png"
      alt="Anne de Lys"
      width={taille}
      height={taille}
      className="shrink-0 rounded-full ring-1 ring-linen"
      style={{ width: taille, height: taille }}
    />
  );
}

export function AnneChat({ premierMessage, projetId }: { premierMessage?: string; projetId?: string }) {
  const [initial, setInitial] = useState<{ id: string; messages: UIMessage[] } | null>(null);
  useEffect(() => {
    let actif = true;
    (projetId ? lireProjet(projetId) : Promise.resolve(undefined)).then((existant) => {
      if (actif) setInitial(existant ? { id: existant.id, messages: existant.messages } : { id: nouvelId(), messages: [] });
    });
    return () => {
      actif = false;
    };
  }, [projetId]);
  if (!initial) return <div className="flex-1" />;
  return (
    <ChatAnne
      key={initial.id}
      projetId={initial.id}
      messagesInitiaux={initial.messages}
      premierMessage={initial.messages.length ? undefined : premierMessage}
    />
  );
}

function ChatAnne({
  premierMessage,
  projetId,
  messagesInitiaux,
}: {
  premierMessage?: string;
  projetId: string;
  messagesInitiaux: UIMessage[];
}) {
  const { messages, sendMessage, status, error, regenerate } = useChat({
    id: projetId,
    messages: messagesInitiaux,
    transport: new DefaultChatTransport({ api: "/api/chat" }),
  });
  const [sauvegarde, setSauvegarde] = useState<{ pour?: unknown; statut: "non" | "ok" | "local" | "erreur" }>({ statut: "non" });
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

  const etat = useMemo(() => dernierEtat(messages), [messages]);
  // Le statut « enregistré » ne vaut que pour l'état du lit au moment de l'enregistrement.
  const enregistre = sauvegarde.pour === etat || sauvegarde.statut === "erreur" ? sauvegarde.statut : "non";
  const total = (etat?.lignes ?? []).reduce((s, l) => s + l.prixUnitaire * (l.quantite ?? 1), 0);
  const occupe = status === "submitted" || status === "streaming";

  const envoyer = (texte: string) => {
    const t = texte.trim();
    if (!t || occupe) return;
    sendMessage({ text: t });
    setSaisie("");
    setPrecision(false);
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

  const rechercheEnCours = messages.at(-1)?.parts.some(
    (p) => p.type === "tool-rechercher_produits" && (p as { state?: string }).state !== "output-available"
  );

  return (
    <div className="flex min-h-0 flex-1">
      {/* Conversation */}
      <section className="flex min-w-0 flex-1 flex-col">
        <div className="flex-1 overflow-y-auto">
          <div className="mx-auto w-full max-w-2xl px-5 pb-6 pt-8 md:px-8">
            {/* Présentation d'Anne */}
            <div className="mb-8 flex items-center gap-4">
              <AvatarAnne taille={56} />
              <div>
                <p className="font-serif text-2xl leading-none text-navy">Anne de Lys</p>
                <p className="mt-1.5 text-[11px] font-medium tracking-[0.16em] text-gold-deep">
                  CONSEILLÈRE LITERIE · IA
                </p>
              </div>
            </div>

            {messages.length === 0 && (
              <div className="flex gap-3">
                <AvatarAnne />
                <div className="text-[15px] leading-relaxed text-graphite">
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
                  <div key={m.id} className="flex justify-end">
                    <div className="max-w-[85%] rounded-2xl rounded-br-md bg-navy px-4 py-2.5 text-[15px] leading-relaxed text-ivory">
                      {m.parts.map((p, i) => (p.type === "text" ? <span key={i}>{p.text}</span> : null))}
                    </div>
                  </div>
                ) : (
                  <div key={m.id} className="flex gap-3">
                    <AvatarAnne />
                    <div className="min-w-0 flex-1 text-[15px] leading-relaxed text-graphite">
                      {m.parts.map((p, i) => {
                        if (p.type === "text") return <Texte key={i} texte={p.text} />;
                        if (p.type === "tool-poser_question") {
                          const q = (p as { input?: Question }).input;
                          if (!q) return null;
                          const derniere = idx === messages.length - 1;
                          return (
                            <QuestionAnne
                              key={i}
                              q={q}
                              active={derniere && !occupe}
                              choisie={reponseApres(idx)}
                              onChoisir={envoyer}
                              onPreciser={preciser}
                            />
                          );
                        }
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
                    </div>
                  </div>
                )
              )}

              {(status === "submitted" || rechercheEnCours) && (
                <div className="flex items-center gap-3">
                  <AvatarAnne />
                  <span className="text-sm italic text-muted-foreground">
                    {rechercheEnCours ? "Anne consulte le catalogue…" : "Anne réfléchit…"}
                  </span>
                </div>
              )}

              {error && (
                <div className="rounded-xl border border-linen bg-ivory px-4 py-3 text-sm text-graphite">
                  Anne n&apos;a pas pu répondre. Vérifiez votre connexion, puis{" "}
                  <button onClick={() => regenerate()} className="text-navy underline underline-offset-4">
                    réessayez
                  </button>
                  .
                </div>
              )}
            </div>
            <div ref={finRef} />
          </div>
        </div>

        {/* Saisie */}
        <div className="border-t border-border bg-white">
          <div className="mx-auto w-full max-w-2xl px-5 py-4 md:px-8">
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
            <form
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
                placeholder={precision ? "Dites-en plus à Anne avec vos mots…" : "Écrivez à Anne…"}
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
          </div>
        </div>

        {/* Bouton « Mon lit » sur mobile */}
        <button
          onClick={() => setPanneauOuvert(true)}
          className="flex items-center justify-between border-t border-border bg-ivory px-5 py-3 text-sm text-navy lg:hidden"
        >
          <span className="flex items-center gap-2 font-medium">
            <BedDouble className="size-4" aria-hidden /> Mon lit
            {etat?.lignes?.length ? ` · ${etat.lignes.length} article${etat.lignes.length > 1 ? "s" : ""}` : ""}
          </span>
          <span className="flex items-center gap-2">
            {total > 0 && euros(total)}
            <ChevronUp className="size-4" aria-hidden />
          </span>
        </button>
      </section>

      {/* Panneau « Mon lit » */}
      <aside
        className={cn(
          "flex w-full flex-col border-l border-border bg-ivory lg:static lg:flex lg:w-[380px] xl:w-[420px]",
          panneauOuvert ? "fixed inset-0 z-50" : "hidden"
        )}
      >
        <MonLit
          etat={etat}
          total={total}
          enregistre={enregistre}
          onEnregistrer={async () => {
            if (!etat) return;
            const r = await enregistrerProjet({ id: projetId, total, etat, messages });
            setSauvegarde({ pour: etat, statut: !r ? "erreur" : r.enLigne ? "ok" : "local" });
          }}
          onFermer={() => setPanneauOuvert(false)}
        />
      </aside>
    </div>
  );
}

const LIBELLES: Record<string, string> = {
  probleme: "Ce qui ne va pas",
  dormeurs: "Qui dort",
  dimension: "Dimension",
  confort: "Confort",
  position: "Position",
  budget: "Budget",
  acces: "Accès",
  logement: "Logement",
  chambres: "Chambres",
  chambre: "Cette chambre",
};

const ORDRE = ["matelas", "sommier", "surmatelas", "pieds", "tete_de_lit", "oreiller", "couette", "protection", "service"];

function MonLit({
  etat,
  total,
  enregistre,
  onEnregistrer,
  onFermer,
}: {
  etat?: EtatMonLit;
  total: number;
  enregistre: "non" | "ok" | "local" | "erreur";
  onEnregistrer: () => void;
  onFermer: () => void;
}) {
  const profil = Object.entries(etat?.profil ?? {}).filter(([, v]) => v);
  const lignes = [...(etat?.lignes ?? [])].sort(
    (a, b) => ORDRE.indexOf(a.categorie) - ORDRE.indexOf(b.categorie)
  );

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex items-center justify-between border-b border-linen px-6 py-5">
        <div>
          <p className="font-serif text-3xl leading-none text-navy">Mon lit</p>
          <p className="mt-1.5 text-[11px] font-medium tracking-[0.16em] text-gold-deep">
            VOTRE PROJET, CONSTRUIT AVEC ANNE
          </p>
        </div>
        <button onClick={onFermer} aria-label="Fermer" className="text-navy lg:hidden">
          <X className="size-5" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-6 py-5">
        {!etat && (
          <div className="mt-10 text-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/anne-de-lys-embleme-or.svg" alt="" className="mx-auto mb-5 size-20 opacity-70" />
            <p className="font-serif text-xl text-navy">Votre lit se dessine ici.</p>
            <p className="mx-auto mt-2 max-w-[260px] text-sm text-graphite">
              Au fil de la conversation, Anne y note ce qu&apos;elle comprend de vous et les produits retenus.
            </p>
          </div>
        )}

        {profil.length > 0 && (
          <div className="mb-6">
            <p className="mb-2 text-[11px] font-medium tracking-[0.16em] text-gold-deep">CE QU&apos;ANNE A COMPRIS</p>
            <dl className="space-y-1.5 text-sm">
              {profil.map(([k, v]) => (
                <div key={k} className="flex gap-2">
                  <dt className="w-32 shrink-0 text-muted-foreground">{LIBELLES[k] ?? k}</dt>
                  <dd className="text-navy">{v}</dd>
                </div>
              ))}
            </dl>
          </div>
        )}

        {lignes.length > 0 && (
          <div>
            <p className="mb-2 text-[11px] font-medium tracking-[0.16em] text-gold-deep">VOTRE SÉLECTION</p>
            <ul className="divide-y divide-linen">
              {lignes.map((l, i) => (
                <li key={`${l.ref}-${i}`} className="py-3">
                  <div className="flex items-baseline justify-between gap-3">
                    <p className="font-medium text-navy">
                      {l.quantite > 1 ? `${l.quantite} × ` : ""}
                      {l.nom}
                    </p>
                    <p className="shrink-0 text-navy">{l.prixUnitaire === 0 ? "Offert" : euros(l.prixUnitaire * l.quantite)}</p>
                  </div>
                  {l.dimension && <p className="text-xs text-muted-foreground">{l.dimension.replace(/x/g, " × ")} cm</p>}
                  <p className="mt-1 text-sm leading-snug text-graphite">{l.pourquoi}</p>
                </li>
              ))}
            </ul>
          </div>
        )}

        {etat?.aVerifier && etat.aVerifier.length > 0 && (
          <div className="mt-6 rounded-xl border border-linen bg-white px-4 py-3">
            <p className="mb-1.5 text-[11px] font-medium tracking-[0.16em] text-gold-deep">À VÉRIFIER AVANT DE COMMANDER</p>
            <ul className="list-disc space-y-1 pl-4 text-sm text-graphite">
              {etat.aVerifier.map((v) => (
                <li key={v}>{v}</li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {lignes.length > 0 && (
        <div className="border-t border-linen bg-white px-6 py-5">
          <div className="mb-1 flex items-baseline justify-between">
            <span className="text-sm text-graphite">Total TTC</span>
            <span className="font-serif text-3xl text-navy">{euros(total)}</span>
          </div>
          <p className="mb-4 text-xs text-muted-foreground">Éco-participation incluse · livraison au pied de l&apos;immeuble offerte</p>
          {enregistre === "ok" || enregistre === "local" ? (
            <div className="flex items-center justify-between rounded-full border border-linen bg-ivory px-5 py-3 text-sm">
              <span className="flex items-center gap-2 text-navy">
                <Check className="size-4 text-gold-deep" aria-hidden /> Projet enregistré
              </span>
              <Link href="/projets" className="text-navy underline underline-offset-4">
                Mes projets
              </Link>
            </div>
          ) : (
            <button
              onClick={onEnregistrer}
              className="w-full rounded-full bg-navy py-3 text-sm font-medium text-ivory hover:bg-[#22355E]"
            >
              Enregistrer mon projet
            </button>
          )}
          {enregistre === "erreur" && (
            <p className="mt-2 text-xs text-destructive">
              L&apos;enregistrement n&apos;a pas fonctionné sur ce navigateur (navigation privée ?).
            </p>
          )}
          {enregistre === "local" ? (
            <p className="mt-2 text-center text-[11px] text-muted-foreground">
              Enregistré sur cet appareil.{" "}
              <Link href={`/login?retour=${encodeURIComponent("/projets")}`} className="underline underline-offset-2">
                Connectez-vous
              </Link>{" "}
              pour le retrouver partout.
            </p>
          ) : (
            <p className="mt-2 text-center text-[11px] text-muted-foreground">
              Vous pourrez le reprendre et le commander à tout moment.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
