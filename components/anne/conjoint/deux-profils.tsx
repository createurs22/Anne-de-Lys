"use client";

// Écran 3 : vos deux profils. Le profil du client vient de ce qu'Anne a compris ; celui du conjoint,
// de ses trois réponses. La proposition de matelas (un commun ou un par personne) revient à Anne.
import type { EtatInvitation, ProfilDormeur } from "@/lib/conjoint";
import type { EtatMonLit } from "@/lib/mon-lit";
import { BulleAnne } from "@/components/anne/bulles";

function CarteProfil({
  prenom,
  profil,
}: {
  prenom: string;
  profil: ProfilDormeur;
}) {
  return (
    <div className="flex flex-col gap-2 rounded-[20px] bg-navy p-4 text-ivory">
      <p className="text-[11px] font-medium tracking-[0.18em] text-gold-light">
        PROFIL DE DORMEUR
      </p>
      <p className="font-serif text-[28px] leading-none">{prenom}</p>
      <p className="font-serif text-[24px] italic leading-none text-gold-light">
        {profil.titre}
      </p>
      <ul className="mt-1 space-y-1 text-[13px] text-ivory/85">
        {profil.traits.map((t) => (
          <li key={t}>{t}</li>
        ))}
      </ul>
    </div>
  );
}

export function profilClient(etat?: EtatMonLit): ProfilDormeur {
  const p = etat?.profil ?? {};
  const c = p.confort ?? "";
  const titre = /moelleux/i.test(c)
    ? "Moelleux"
    : /ferme/i.test(c) && !/quilibr/i.test(c)
      ? "Ferme"
      : c
        ? "Équilibré"
        : "À préciser";
  return {
    titre,
    traits: [p.probleme, p.confort, p.position]
      .filter((x): x is string => !!x)
      .slice(0, 3),
  };
}

export function resumePourAnne(inv: EtatInvitation) {
  const qui = inv.prenomConjoint || "Mon conjoint";
  return `${qui} a répondu aux trois questions. Son profil : ${inv.profil?.titre ?? "à préciser"} (${(inv.profil?.traits ?? []).join(", ")}). Proposez-nous un lit pour deux.`;
}

export function DeuxProfils({
  invitation,
  etat,
  prenomClient,
  dejaEnvoye,
  onDemander,
}: {
  invitation: EtatInvitation;
  etat?: EtatMonLit;
  prenomClient?: string;
  dejaEnvoye: boolean;
  onDemander: () => void;
}) {
  if (!invitation.profil) return null;
  const qui = invitation.prenomConjoint || "Votre conjoint";
  return (
    <div className="flex flex-col gap-3">
      {/* Anne le signale dans le chat (test du 18/12/2026) */}
      <BulleAnne>
        <p>{qui} a répondu à mes trois questions. Voici vos deux profils.</p>
      </BulleAnne>
      <div className="adl-entree my-2 rounded-[20px] border border-linen bg-white p-5">
        <p className="text-[11px] font-medium tracking-[0.18em] text-gold-deep">
          {qui.toUpperCase()} A RÉPONDU
        </p>
        <p className="mt-1 font-serif text-[32px] leading-tight text-navy">
          Vos deux <i>profils</i>
        </p>
        <div className="mt-4 grid grid-cols-2 gap-2">
          <CarteProfil
            prenom={prenomClient || "Vous"}
            profil={profilClient(etat)}
          />
          <CarteProfil prenom={qui} profil={invitation.profil} />
        </div>
        <button
          onClick={onDemander}
          disabled={dejaEnvoye}
          className="mt-4 min-h-11 w-full rounded-full bg-navy text-sm font-medium text-ivory disabled:opacity-50"
        >
          {dejaEnvoye
            ? "Anne compose votre lit à deux"
            : "Composer notre lit à deux"}
        </button>
        <p className="mt-2 text-center text-[11px] text-graphite">
          Vous voyez son profil, pas le détail de ses réponses.
        </p>
      </div>
    </div>
  );
}
