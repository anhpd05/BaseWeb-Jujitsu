import { medalImage } from "@/lib/dai-hoi-assets";

/** Decorative medal of a rank (1 gold, 2 silver, 3 bronze); the rank number and name beside it already say it. */
export function MedalIcon({ rank, side = "front", width }: { rank: 1 | 2 | 3; side?: "front" | "back"; width: number }) {
  const m = medalImage(rank, side);
  return (
    // eslint-disable-next-line @next/next/no-img-element -- decorative static medal PNG, drawn at or below its native size
    <img className="rs-medal" src={m.src} width={width} height={Math.round((width * m.height) / m.width)} alt="" />
  );
}
