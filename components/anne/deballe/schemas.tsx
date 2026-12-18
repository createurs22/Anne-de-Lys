// Schémas de la déballe (maquettes du 18/12/2026, page 3), en SVG aux couleurs de la charte.
const NAVY = "#162442";
const OR_PALE = "#EFE3C6";
const LIN = "#F8F5EE";

type Segment = [string, number, string];
const ZONES_3: Segment[] = [
  ["Épaules", 200, LIN],
  ["Bassin et lombaires", 150, NAVY],
  ["Jambes", 222, LIN],
];
const ZONES_7: Segment[] = [
  ["Nuque", 52, OR_PALE],
  ["Épaules", 96, OR_PALE],
  ["Dos", 72, LIN],
  ["Lombaires", 70, NAVY],
  ["Bassin", 80, NAVY],
  ["Cuisses", 98, LIN],
  ["Jambes", 104, LIN],
];

export function SchemaZones({ zones, collection }: { zones: number; collection?: string }) {
  const sept = zones >= 7;
  const def = sept ? ZONES_7 : ZONES_3;
  const segments = def.map(([nom, w, fond], i) => {
    const x = 34 + def.slice(0, i).reduce((somme, seg) => somme + seg[1], 0);
    const dense = fond === NAVY;
    const rw = dense ? 9 : 12;
    const pas = dense ? 13 : 18;
    const ressorts: number[] = [];
    for (let rx = x + 5; rx + rw <= x + w - 4; rx += pas) ressorts.push(rx);
    return { nom, x, w, fond, rw, ressorts, trait: dense ? "#C9A55A" : "#D9D2C3", n: i + 1 };
  });
  const legende = sept
    ? [
        { c: OR_PALE, t: "1, 2 · Nuque et épaules assouplies" },
        { c: NAVY, t: "4, 5 · Lombaires et bassin renforcés" },
        { c: LIN, t: "3, 6, 7 · Dos, cuisses, jambes" },
      ]
    : [
        { c: NAVY, t: "2 · Zone bassin renforcée : soutien lombaire" },
        { c: LIN, t: "1, 3 · Épaules, jambes" },
      ];
  return (
    <figure className="m-0 flex flex-col gap-3 rounded-[18px] border border-linen bg-white px-4 pb-3.5 pt-4">
      <figcaption className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <span className="font-serif text-[26px] leading-none text-navy">{sept ? "7" : "3"} zones de confort</span>
        {collection && <span className="text-[11px] tracking-[0.18em] text-gold-deep">{collection.toUpperCase()}</span>}
      </figcaption>
      <svg
        viewBox="0 100 640 136"
        role="img"
        aria-label={
          sept
            ? "Silhouette allongée sur un matelas à 7 zones : nuque et épaules assouplies, lombaires et bassin renforcés"
            : "Silhouette allongée sur un matelas à 3 zones : la zone du bassin et des lombaires est renforcée"
        }
        className="block h-auto w-full"
      >
        <path
          d="M95 150 C98 124 132 113 176 116 L292 121 C322 111 356 114 374 126 L556 136 C578 136 590 140 592 146 L592 150 Z"
          fill={LIN}
          stroke={NAVY}
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <circle cx="74" cy="131" r="19" fill={LIN} stroke={NAVY} strokeWidth="1.6" />
        <rect x="30" y="150" width="580" height="62" rx="10" fill="#FFFFFF" stroke={NAVY} strokeWidth="1.4" />
        {segments.map((s) => (
          <g key={s.nom}>
            <rect x={s.x} y="154" width={s.w} height="54" fill={s.fond} />
            {s.ressorts.map((r) => (
              <rect key={r} x={r} y="161" width={s.rw} height="40" rx="4" fill="none" stroke={s.trait} strokeWidth="1" />
            ))}
            <text x={s.x + s.w / 2} y="228" textAnchor="middle" fontSize="13" fill="#7A5C1E" fontFamily="var(--font-jost), sans-serif">
              {s.n}
            </text>
          </g>
        ))}
        {segments.slice(1).map((s) => (
          <line key={s.x} x1={s.x} y1="150" x2={s.x} y2="212" stroke="#A68234" strokeWidth="1.2" strokeDasharray="3 3" />
        ))}
      </svg>
      <ul className="m-0 flex list-none flex-wrap gap-x-3.5 gap-y-1.5 p-0 text-xs text-graphite">
        {legende.map((l) => (
          <li key={l.t} className="flex items-center gap-1.5">
            <span className="size-3 rounded-[3px] border border-input" style={{ background: l.c }} />
            {l.t}
          </li>
        ))}
      </ul>
    </figure>
  );
}

// La coupe, refaite après le test du 18/12/2026 : annoncée par Anne, lue « De haut en bas »,
// une ligne par couche (numéro, petit dessin, nom, matière). La couche 1 dépend du modèle.
function Dessin({ couche }: { couche: number }) {
  return (
    <svg viewBox="0 0 56 32" aria-hidden className="h-8 w-14 shrink-0">
      <rect x="2" y="4" width="52" height="24" rx="5" fill={LIN} stroke="#E1DCD2" />
      {couche === 1 && (
        <>
          <path d="M4 12 Q16 20 28 12 T52 12" fill="none" stroke={NAVY} strokeWidth="1.4" />
          {[16, 40].map((x) => (
            <circle key={x} cx={x} cy="16" r="2" fill="#A68234" />
          ))}
        </>
      )}
      {couche === 11 && <path d="M4 14 Q14 10 24 14 T44 14 T56 14" fill="none" stroke={NAVY} strokeWidth="1.4" />}
      {couche === 2 && [10, 20, 30, 40].map((x) => <circle key={x} cx={x + 3} cy="16" r="4" fill="none" stroke={NAVY} strokeWidth="1.2" />)}
      {couche === 3 &&
        [9, 21, 33, 45].map((x) => (
          <path key={x} d={`M${x - 3} 8 L${x + 3} 11 L${x - 3} 14 L${x + 3} 17 L${x - 3} 20 L${x + 3} 23`} fill="none" stroke={NAVY} strokeWidth="1.2" />
        ))}
      {couche === 4 && <rect x="6" y="8" width="44" height="16" rx="3" fill="none" stroke={NAVY} strokeWidth="2.2" />}
    </svg>
  );
}

export function SchemaCoupe({ capitonne, garnissage }: { capitonne: boolean; garnissage?: string | null }) {
  const couches = [
    capitonne
      ? { dessin: 1, nom: "Le capitonnage", matiere: "Noué à la main : les couches restent en place, le confort dure." }
      : { dessin: 11, nom: "Le tissu de surface", matiere: "Le premier contact : un tissu stretch, souple, qui suit le corps." },
    { dessin: 2, nom: "Le garnissage", matiere: garnissage ? `${garnissage}.` : "La matière de confort, sous le tissu." },
    { dessin: 3, nom: "Les ressorts ensachés", matiere: "Chacun dans son sachet : il travaille seul." },
    { dessin: 4, nom: "Le carénage intégral", matiere: "Le caisson de mousse qui tient tout le plateau." },
  ];
  return (
    <figure className="m-0 flex flex-col gap-3 rounded-[18px] border border-linen bg-white px-4 pb-4 pt-4">
      <figcaption className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <span className="font-serif text-[26px] leading-none text-navy">Le matelas en coupe</span>
        <span className="text-[11px] tracking-[0.18em] text-gold-deep">DE HAUT EN BAS</span>
      </figcaption>
      <ol className="m-0 flex list-none flex-col divide-y divide-linen p-0">
        {couches.map((c, i) => (
          <li key={c.nom} className="flex items-center gap-3 py-2.5">
            <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-navy text-xs text-ivory">{i + 1}</span>
            <Dessin couche={c.dessin} />
            <span className="min-w-0 text-sm leading-snug">
              <b className="block font-medium text-navy">{c.nom}</b>
              <span className="text-graphite">{c.matiere}</span>
            </span>
          </li>
        ))}
      </ol>
    </figure>
  );
}
