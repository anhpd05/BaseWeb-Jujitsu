import { Ring, SignatureBand } from "@/components/ui";
import type { ClubEntryDTO } from "@/api/competition/entries";

/** Signature band of one club's registrations: red ring = approved share, gold ring = share already processed. */
export function ClubRegistrationRing({ entries }: { entries: ClubEntryDTO[] }) {
  const live = entries.filter((r) => !r.removed);
  const ok = live.filter((r) => r.status === "CONFIRMED").length;
  const pending = live.filter((r) => r.status === "PENDING").length;
  return (
    <SignatureBand
      kind="ring"
      visual={<Ring outer={live.length ? ok / live.length : 0} inner={live.length ? live.filter((r) => r.status !== "PENDING").length / live.length : 0} />}
      stats={[
        ["Hồ sơ", live.length],
        ["Đã duyệt", ok],
        ["Chờ duyệt", pending],
      ]}
      caption="Vòng đỏ: tỷ lệ đã duyệt · vòng vàng: đã được BTC xử lý"
    />
  );
}
