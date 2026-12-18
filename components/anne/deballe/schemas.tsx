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

export function SchemaCoupe({ capitonneMain = true }: { capitonneMain?: boolean }) {
  const ressorts: { x: number; d: string }[] = [];
  for (let x = 66; x + 30 <= 576; x += 34) {
    const cx = x + 15;
    let d = `M${cx - 9} 118`;
    for (let i = 0; i < 6; i++) {
      const y = 118 + i * 16;
      d += ` L${cx + 9} ${y + 8} L${cx - 9} ${y + 16}`;
    }
    ressorts.push({ x, d });
  }
  const capitons: number[] = [];
  for (let x = 100; x <= 540; x += 55) capitons.push(x);
  const reperes = [
    { n: "1", x: 155, y: 57, y2: 18 },
    { n: "2", x: 300, y: 85, y2: 18 },
    { n: "3", x: 451, y: 160, y2: 284 },
    { n: "4", x: 50, y: 160, y2: 284 },
  ];
  const legende = [
    capitonneMain
      ? ["1 · Capitonnage fait main", "les deux faces sont nouées, elles ne bougent pas"]
      : ["1 · Plateau de confort", "le premier contact avec le matelas"],
    ["2 · Garnissage", "la matière de confort, sous la surface"],
    ["3 · Ressorts ensachés", "chacun dans son sachet, il travaille seul"],
    ["4 · Carénage intégral", "un caisson de mousse tient tout le plateau"],
  ];
  return (
    <figure className="m-0 flex flex-col gap-3 rounded-[18px] border border-linen bg-white px-4 pb-3.5 pt-4">
      <figcaption className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <span className="font-serif text-[26px] leading-none text-navy">Le matelas en coupe</span>
        <span className="text-[11px] tracking-[0.18em] text-gold-deep">RESSORTS ENSACHÉS</span>
      </figcaption>
      <svg
        viewBox="0 0 640 300"
        role="img"
        aria-label="Coupe d'un matelas : capitonnage en surface, garnissage, plateau de ressorts ensachés enfermé dans un caisson de mousse, le carénage intégral"
        className="block h-auto w-full"
      >
        <rect x="40" y="96" width="560" height="140" rx="10" fill="#E1DCD2" stroke={NAVY} strokeWidth="1.4" />
        <rect x="60" y="106" width="520" height="120" rx="4" fill="#FFFFFF" stroke="#C9C0AE" strokeWidth="1" />
        {ressorts.map((r) => (
          <g key={r.x}>
            <rect x={r.x} y="112" width="30" height="108" rx="12" fill={LIN} stroke="#D9D2C3" strokeWidth="1" />
            <path d={r.d} fill="none" stroke={NAVY} strokeWidth="1.2" strokeLinecap="round" />
          </g>
        ))}
        <path d="M44 96 L44 84 C44 78 48 74 54 74 L586 74 C592 74 596 78 596 84 L596 96 Z" fill="#F1EDE4" stroke={NAVY} strokeWidth="1.2" />
        <path d="M40 74 C40 50 48 44 64 44 L576 44 C592 44 600 50 600 74 Z" fill="#FFFFFF" stroke={NAVY} strokeWidth="1.4" />
        {capitonneMain &&
          capitons.map((x) => (
            <g key={x}>
              <path d={`M${x - 27} 46 Q${x} 64 ${x + 27} 46`} fill="none" stroke="#D9D2C3" strokeWidth="1" />
              <circle cx={x} cy="57" r="2.6" fill="#A68234" />
            </g>
          ))}
        <path d="M44 236 L44 248 C44 254 48 258 54 258 L586 258 C592 258 596 254 596 248 L596 236 Z" fill="#F1EDE4" stroke={NAVY} strokeWidth="1.2" />
        {reperes.map((p) => (
          <g key={p.n}>
            <line x1={p.x} y1={p.y} x2={p.x} y2={p.y2} stroke="#A68234" strokeWidth="1" />
            <circle cx={p.x} cy={p.y2} r="11" fill={NAVY} />
            <text x={p.x} y={p.y2 + 4} textAnchor="middle" fontSize="12" fill={LIN} fontFamily="var(--font-jost), sans-serif">
              {p.n}
            </text>
          </g>
        ))}
      </svg>
      <ol className="m-0 grid list-none grid-cols-2 gap-x-3.5 gap-y-2 p-0 text-xs leading-snug text-graphite">
        {legende.map(([t, d]) => (
          <li key={t}>
            <b className="font-medium text-navy">{t}</b>
            <br />
            {d}
          </li>
        ))}
      </ol>
    </figure>
  );
}
