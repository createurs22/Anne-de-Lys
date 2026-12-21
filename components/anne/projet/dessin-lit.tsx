// Le lit qui se dessine (19/12/2026, 18 h) : matelas, sommier, pieds, tête de lit, chacun apparaît en 600 ms
// en descendant de 8 px. Le sommier et la tête prennent la teinte du coloris choisi. Dessin au trait, sans dégradé.
import { cn } from "@/lib/utils";

export type CouchesDessin = { sommier: boolean; pieds: boolean; tete: boolean; deux?: boolean; coffre?: boolean };

export function DessinLit({
  couches,
  teinte,
  teinteTete,
  teintePieds,
  className,
}: {
  couches: CouchesDessin;
  teinte?: string | null;
  teinteTete?: string | null;
  teintePieds?: string | null; // le dessin suit la vraie couleur des pieds (B26)
  className?: string;
}) {
  const t = teinte ?? "#E1DCD2";
  const tt = teinteTete ?? t;
  return (
    <svg viewBox="0 0 200 110" className={cn("block", className)} role="img" aria-label="Votre lit">
      {/* Les pièces non prises : en pointillés (6). */}
      {couches.tete ? (
        <rect key={`t${tt}`} className="adl-couche" x="6" y="8" width="18" height="86" rx="4" fill={tt} stroke="#162442" strokeWidth="1" />
      ) : (
        <rect x="6" y="8" width="18" height="86" rx="4" fill="none" stroke="#525252" strokeWidth="0.8" strokeDasharray="3 3" opacity="0.6" />
      )}
      {!couches.sommier && <rect x="28" y="66" width="166" height="22" rx="3" fill="none" stroke="#525252" strokeWidth="0.8" strokeDasharray="3 3" opacity="0.6" />}
      {couches.pieds && !couches.coffre && (
        <g key={`p${teintePieds}`} className="adl-couche" fill={teintePieds ?? "#7A5C1E"} stroke="#162442" strokeWidth="0.5">
          <rect x="34" y="88" width="5" height="12" rx="1" />
          <rect x="184" y="88" width="5" height="12" rx="1" />
          {couches.deux && <rect x="110" y="88" width="5" height="12" rx="1" />}
        </g>
      )}
      {couches.sommier && (
        <g key={`s${t}`} className="adl-couche">
          <rect x="28" y="66" width="166" height={couches.coffre ? 34 : 22} rx="3" fill={t} stroke="#162442" strokeWidth="1" />
          {couches.deux && <line x1="111" y1="66" x2="111" y2="88" stroke="#162442" strokeWidth="1" />}
        </g>
      )}
      <rect className="adl-couche" x="28" y="40" width="166" height="26" rx="7" fill="#F8F5EE" stroke="#162442" strokeWidth="1" />
      <line x1="34" y1="53" x2="188" y2="53" stroke="#C9A55A" strokeWidth="0.8" strokeDasharray="2 3" />
    </svg>
  );
}
