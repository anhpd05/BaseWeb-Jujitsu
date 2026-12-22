"use client";

import { Field, Select } from "@/components/ui";
import { useAthletes } from "@/features/competition/athletes";
import { useMatches } from "@/features/competition/matches";
import { athleteOptions, matchOptions } from "../link-options";

/** Hai ô "Trận" và "VĐV" của form nội dung (video, thông báo). Trận lấy theo giải; đổi trận thì bỏ VĐV đang chọn. Giá trị
 * rỗng là không gắn. */
export function MatchAthleteFields({ eventId, matchId, athleteId, onChange }: {
  eventId: string;
  matchId: string;
  athleteId: string;
  onChange: (links: { matchId: string; athleteId: string }) => void;
}) {
  const { data: matches = [] } = useMatches(eventId);
  const { data: athletes = [] } = useAthletes();
  const match = matches.find((m) => m.id === matchId);
  return (
    <>
      <Field label="Trận" full>
        <Select value={matchId} disabled={!eventId} onChange={(e) => onChange({ matchId: e.target.value, athleteId: "" })} options={matchOptions(matches, matchId)} />
      </Field>
      <Field label="VĐV" full>
        <Select value={athleteId} onChange={(e) => onChange({ matchId, athleteId: e.target.value })} options={athleteOptions(athletes, match, athleteId)} />
      </Field>
    </>
  );
}
