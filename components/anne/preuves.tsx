// Trois preuves sous la recommandation. Les deux premières valent pour les matelas Epeda
// (catalogue 2025 : 10 ans avec le sommier, 100 nuits) ; la troisième seulement si le produit
// est fabriqué en France (champ du catalogue).
export function Preuves({ fabriqueEnFrance = true }: { fabriqueEnFrance?: boolean }) {
  const preuves = [
    { grand: "10 ans", petit: "de garantie avec le sommier" },
    { grand: "100", petit: "nuits pour l'adopter" },
    ...(fabriqueEnFrance ? [{ grand: "Normandie", petit: "fabriqué à Criquebeuf-sur-Seine" }] : []),
  ];
  return (
    <div className="grid grid-cols-3 divide-x divide-linen rounded-2xl border border-linen bg-white py-4">
      {preuves.map((p) => (
        <div key={p.grand} className="px-2 text-center">
          <p className="font-serif text-[24px] leading-none text-navy">{p.grand}</p>
          <p className="mt-1.5 text-[11px] leading-tight text-graphite">{p.petit}</p>
        </div>
      ))}
    </div>
  );
}
