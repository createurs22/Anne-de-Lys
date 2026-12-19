// « Le prix d'Anne » : un élément de marque, le même partout (planche « Le prix d'Anne » de la DA, 19/12/2026).
// Trois lignes : l'étiquette (fleur de lys + « Le prix d'Anne »), le prix payé (toujours le plus grand chiffre),
// la référence « Prix conseillé par Epeda : … ». Jamais de pourcentage, de prix barré, de badge ni de rouge.
import { prixAnne } from "@/lib/prix-anne";
import { euros } from "@/lib/vue-produit";
import { cn } from "@/lib/utils";

const LYS = [
  "M50 3 C56 13 61 24 60.5 36 C60 46 57 53 55.5 59 L50 59 Z",
  "M54 59 C54.5 46 61 34 72.5 30.5 C83 27.5 92 33.5 91.5 43.5 C91 50.5 85 54.5 80 52.5 C76.5 51 76.5 46 80 45 C82.5 44.3 84 45.8 84 47.3 C85.5 41.5 82 36.5 75.5 37.5 C67.5 39 62.5 48 62.5 59 Z",
  "M50 60.5 L65.5 60.5 C66.3 60.5 66.3 64.5 65.5 64.5 L50 64.5 Z",
  "M54.5 66 L61.5 66 C62.5 71.5 66.5 75 72 75 C75.5 75 77.5 72.5 76.8 70 C79.5 71.8 79.6 77 75 79.5 C67.5 83.5 57.5 78.5 54.5 66 Z",
  "M50 66 L53.5 66 C53.5 72 52.5 78 50 86 Z",
];

export function FleurDeLys({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden fill="currentColor">
      {LYS.map((d) => (
        <path key={d} d={d} />
      ))}
      <g transform="translate(100 0) scale(-1 1)">
        {LYS.map((d) => (
          <path key={d} d={d} />
        ))}
      </g>
    </svg>
  );
}

const TAILLES = {
  carte: "text-[36px] md:text-[44px]", // carte de la révélation (44 px sur ordinateur)
  encart: "text-[28px]", // encart « Si vous voulez vous faire plaisir »
  face: "text-[26px]", // face-à-face
  ligne: "text-[24px]", // lignes de « Mon lit » et du récapitulatif
  total: "text-[32px]",
};

const lu = (n: number) => `${new Intl.NumberFormat("fr-FR").format(n)} euros`;

export function PrixAnne({
  prix,
  prixConseille,
  prixCatalogue,
  marque = "Epeda",
  taille = "carte",
  surNuit = false,
  align = "start",
  mention,
  etiquette = "Le prix d'Anne",
  className,
}: {
  prix?: number; // prix payé, déjà calculé côté serveur
  prixConseille?: number | null; // référence affichée sous le prix
  prixCatalogue?: number; // ou : le prix catalogue, et le composant calcule le prix d'Anne
  marque?: string;
  taille?: keyof typeof TAILLES;
  surNuit?: boolean;
  align?: "start" | "end" | "center";
  mention?: string; // ex. « Prix TTC » sous le total
  etiquette?: string;
  className?: string;
}) {
  const paye = prix ?? (prixCatalogue !== undefined ? prixAnne(Math.round(prixCatalogue * 100)) : undefined);
  const reference = prixConseille ?? (prix === undefined ? prixCatalogue : undefined) ?? null;
  if (paye === undefined) return null;
  const libelleRef = `Prix conseillé${marque === "plusieurs" ? "s" : ""} par ${marque === "plusieurs" ? "les marques" : marque}`;
  return (
    <div
      className={cn(
        "flex flex-col gap-1",
        align === "end" && "items-end text-right",
        align === "center" && "items-center text-center",
        className
      )}
    >
      <p className="sr-only">
        {etiquette} : {lu(paye)}.{reference ? ` ${libelleRef} : ${lu(reference)}.` : ""}
        {mention ? ` ${mention}.` : ""}
      </p>
      <span aria-hidden className={cn("flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-[0.18em]", surNuit ? "text-gold-light" : "text-gold-deep")}>
        <FleurDeLys className="size-3 shrink-0" />
        {etiquette}
      </span>
      <span aria-hidden className={cn("font-serif leading-none [font-variant-numeric:lining-nums]", TAILLES[taille], surNuit ? "text-ivory" : "text-navy")}>
        {euros(paye)}
      </span>
      {reference ? (
        <span aria-hidden className={cn("text-xs", surNuit ? "text-[#C9C3B6]" : "text-graphite")}>
          {libelleRef} : <span className="whitespace-nowrap">{euros(reference)}</span>
        </span>
      ) : null}
      {mention && (
        <span aria-hidden className={cn("text-xs", surNuit ? "text-[#C9C3B6]" : "text-graphite")}>
          {mention}
        </span>
      )}
    </div>
  );
}
