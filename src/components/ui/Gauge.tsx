/** Half-circle gauge with ticks and a needle, 0–100. */
export function Gauge({ percent, size = 150 }: { percent: number; size?: number }) {
  const w = size;
  const r = w * 0.4;
  const cx = w / 2;
  const cy = w * 0.52;
  const p = Math.max(0, Math.min(100, percent));
  const a = Math.PI * (1 - p / 100);
  const pt = (t: number, rr = r) => [cx + rr * Math.cos(t), cy - rr * Math.sin(t)];
  const arc = (from: number, to: number) => {
    const [x1, y1] = pt(from);
    const [x2, y2] = pt(to);
    return `M${x1} ${y1} A${r} ${r} 0 0 1 ${x2} ${y2}`;
  };
  const ticks = [];
  for (let i = 0; i <= 10; i++) {
    const t = Math.PI * (1 - i / 10);
    const [x1, y1] = pt(t, r - 9);
    const [x2, y2] = pt(t, r - (i % 5 ? 4 : 0));
    ticks.push(<line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="currentColor" strokeOpacity={0.5} strokeWidth={1} />);
  }
  const [nx, ny] = pt(a, r - 14);
  return (
    <svg width={w} height={w * 0.62} viewBox={`0 0 ${w} ${w * 0.62}`} className="gauge" role="img" aria-label={`${Math.round(percent)}%`}>
      <path d={arc(Math.PI, 0.0001)} fill="none" stroke="currentColor" strokeOpacity={0.18} strokeWidth={w * 0.07} />
      {p > 0 && <path d={arc(Math.PI, Math.max(a, 0.0001))} fill="none" style={{ stroke: "var(--red)" }} strokeWidth={w * 0.07} />}
      {ticks}
      <line x1={cx} y1={cy} x2={nx} y2={ny} stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" />
      <circle cx={cx} cy={cy} r={4} style={{ fill: "var(--red)" }} />
      <text x={cx} y={cy - r * 0.32} textAnchor="middle" style={{ fontFamily: "var(--f-display)" }} fontWeight={800} fontSize={w * 0.13} fill="currentColor">
        {Math.round(percent)}%
      </text>
    </svg>
  );
}

/** Two concentric progress rings (outer red, inner gold), 0–1 each, with the outer value in the middle. */
export function Ring({ outer, inner }: { outer: number; inner: number }) {
  const R1 = 40;
  const R2 = 29;
  const C1 = 2 * Math.PI * R1;
  const C2 = 2 * Math.PI * R2;
  return (
    <svg width={104} height={104} viewBox="0 0 104 104" className="ring">
      <circle cx={52} cy={52} r={R1} fill="none" stroke="currentColor" strokeOpacity={0.15} strokeWidth={9} />
      <circle cx={52} cy={52} r={R1} fill="none" style={{ stroke: "var(--red)" }} strokeWidth={9} strokeDasharray={`${C1 * outer} ${C1}`} transform="rotate(-90 52 52)" />
      <circle cx={52} cy={52} r={R2} fill="none" stroke="currentColor" strokeOpacity={0.15} strokeWidth={7} />
      <circle cx={52} cy={52} r={R2} fill="none" style={{ stroke: "var(--goldHi)" }} strokeWidth={7} strokeDasharray={`${C2 * inner} ${C2}`} transform="rotate(-90 52 52)" />
      <text x={52} y={58} textAnchor="middle" style={{ fontFamily: "var(--f-display)" }} fontWeight={800} fontSize={17} fill="currentColor">
        {Math.round(outer * 100)}%
      </text>
    </svg>
  );
}
