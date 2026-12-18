// Schéma du lit en couches (tête, protection, matelas, sommier, pieds) et barre de 5 segments or.
// Chaque couche descend se poser (600 ms) quand Anne l'ajoute.
import { cn } from "@/lib/utils";

export const COUCHES = [
  { cle: "tete_de_lit", nom: "Tête" },
  { cle: "protection", nom: "Protection" },
  { cle: "matelas", nom: "Matelas" },
  { cle: "sommier", nom: "Sommier" },
  { cle: "pieds", nom: "Pieds" },
] as const;

export type CleCouche = (typeof COUCHES)[number]["cle"];

export function SchemaCouches({ presentes, pisteMatelas }: { presentes: Set<CleCouche>; pisteMatelas: boolean }) {
  const n = COUCHES.filter((c) => presentes.has(c.cle)).length;
  return (
    <div className="flex flex-col gap-3.5 rounded-[20px] border border-linen bg-white px-[18px] pb-4 pt-5">
      <div aria-hidden className="relative h-[150px]">
        {presentes.has("tete_de_lit") && (
          <div className="adl-pose absolute bottom-[22px] left-2 h-[120px] w-[22px] rounded-t-md rounded-b-sm bg-linen" />
        )}
        {presentes.has("protection") && (
          <div className="adl-pose absolute bottom-[84px] left-[34px] right-2 h-1 rounded-sm bg-gold-light" />
        )}
        {presentes.has("matelas") ? (
          <div className="adl-pose absolute bottom-[50px] left-[34px] right-2 h-[34px] rounded-lg border border-input bg-ivory" />
        ) : (
          pisteMatelas && (
            <div className="absolute bottom-[50px] left-[34px] right-2 flex h-[34px] items-center justify-center rounded-lg border border-dashed border-gold text-[11px] tracking-[0.18em] text-gold-deep">
              À VOUS DE CHOISIR
            </div>
          )
        )}
        {presentes.has("sommier") && <div className="adl-pose absolute bottom-7 left-[34px] right-2 h-[22px] rounded-[3px] bg-navy" />}
        {presentes.has("pieds") && (
          <>
            <div className="adl-pose absolute bottom-1.5 left-11 h-[22px] w-1.5 rounded-[1px] bg-gold" />
            <div className="adl-pose absolute bottom-1.5 right-[18px] h-[22px] w-1.5 rounded-[1px] bg-gold" />
          </>
        )}
      </div>
      <div className="grid grid-cols-5 gap-1.5">
        {COUCHES.map((c) => (
          <div key={c.cle} className="flex flex-col gap-1.5">
            <span className={cn("h-[3px] rounded-sm transition-colors duration-500", presentes.has(c.cle) ? "bg-gold" : "bg-linen")} />
            <span className="text-[11px] text-graphite">{c.nom}</span>
          </div>
        ))}
      </div>
      <p className="text-sm text-navy">
        {n === 5 ? "Votre lit est complet : 5 couches sur 5." : `Votre lit prend forme : ${n} couche${n > 1 ? "s" : ""} sur 5.`}
      </p>
    </div>
  );
}
