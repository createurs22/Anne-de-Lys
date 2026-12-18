// Deux échelles (accueil, soutien) Moelleux → Équilibré → Ferme, avec un point bleu nuit.
// La position vient du libellé de confort du catalogue (« Accueil équilibré, soutien ferme »).

const NIVEAUX: [RegExp, number][] = [
  [/ultra[- ]?moelleux|tres moelleux|enveloppant/, 0],
  [/moelleux|cocooning/, 0.15],
  [/equilibre|medium|mi-ferme/, 0.5],
  [/tonique/, 0.72],
  [/tres ferme/, 1],
  [/ferme/, 0.85],
];

const sansAccents = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

function niveau(texte?: string): number | null {
  if (!texte) return null;
  const t = sansAccents(texte);
  for (const [re, v] of NIVEAUX) if (re.test(t)) return v;
  return null;
}

export function lireConfort(confort?: string | null): { accueil: number | null; soutien: number | null } {
  if (!confort) return { accueil: null, soutien: null };
  const t = sansAccents(confort);
  const accueil = t.match(/accueil\s+([a-z\s-]+?)(?:,|\bsoutien\b|$)/)?.[1];
  const soutien = t.match(/soutien\s+([a-z\s-]+?)(?:,|$)/)?.[1];
  if (accueil || soutien) return { accueil: niveau(accueil), soutien: niveau(soutien) };
  const seul = niveau(t);
  return { accueil: seul, soutien: seul };
}

function Ligne({ nom, valeur }: { nom: string; valeur: number }) {
  return (
    <div>
      <p className="mb-1.5 text-[11px] font-medium tracking-[0.18em] text-gold-deep">{nom.toUpperCase()}</p>
      <div className="relative h-5">
        <div className="absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-linen" />
        {[0, 0.5, 1].map((x) => (
          <span key={x} className="absolute top-1/2 size-1.5 -translate-1/2 rounded-full bg-linen" style={{ left: `${x * 100}%` }} />
        ))}
        <span
          className="absolute top-1/2 size-3.5 -translate-1/2 rounded-full bg-navy ring-4 ring-white"
          style={{ left: `${valeur * 100}%` }}
          aria-hidden
        />
      </div>
      <div className="mt-1 flex justify-between text-xs text-graphite">
        <span>Moelleux</span>
        <span>Équilibré</span>
        <span>Ferme</span>
      </div>
    </div>
  );
}

export function EchelleConfort({ confort }: { confort?: string | null }) {
  const { accueil, soutien } = lireConfort(confort);
  if (accueil === null && soutien === null) return null;
  return (
    <div className="space-y-4" role="img" aria-label={`Confort : ${confort}`}>
      {accueil !== null && <Ligne nom="Accueil" valeur={accueil} />}
      {soutien !== null && <Ligne nom="Soutien" valeur={soutien} />}
    </div>
  );
}
