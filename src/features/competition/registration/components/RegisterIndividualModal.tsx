"use client";

import { useState } from "react";
import { Alert, Badge, Button, Card, ErrorState, Field, Help, Icon, LinkButton, LoadingState, Modal, SearchInput, WarnChip } from "@/components/ui";
import { AthleteFormModal, useAthletes } from "@/features/competition/athletes";
import { ageRange, type CategorySummary } from "@/features/competition/categories";
import { cn } from "@/lib/cn";
import { ageByYear, formatDate, genderLabel, initials } from "@/lib/format";
import { useAthleteEntries, useRegisterIndividual } from "../entry-hooks";
import { STATUS_BADGE } from "../model";
import { RegistrationStatusBadge } from "./RegistrationStatusBadge";

/** BTC nhập đăng ký cá nhân cho VĐV của CLB, có cảnh báo khi VĐV đã đăng ký nội dung khác. */
export function RegisterIndividualModal({ eventId, eventStart, unitId, clubName, categories, onClose }: {
  eventId: string;
  eventStart: string;
  unitId: number;
  clubName: string;
  categories: CategorySummary[];
  onClose: () => void;
}) {
  const athletesQ = useAthletes(unitId);
  const entriesQ = useAthleteEntries(eventId, unitId);
  const { data: athletes = [] } = athletesQ;
  const { data: entries = [] } = entriesQ;
  const loading = athletesQ.isPending || entriesQ.isPending;
  const failed = athletesQ.isError || entriesQ.isError;
  const register = useRegisterIndividual();
  const [catQ, setCatQ] = useState("");
  const [athQ, setAthQ] = useState("");
  const [catId, setCatId] = useState("");
  const [athId, setAthId] = useState<number | null>(null);
  const [tried, setTried] = useState(false);
  const [stage, setStage] = useState<"pick" | "health" | "newAthlete">("pick");

  const individual = categories.filter((c) => c.type === "INDIVIDUAL");
  const cat = individual.find((c) => c.id === catId);
  const cq = catQ.trim().toLowerCase();
  const aq = athQ.trim().toLowerCase();
  const catRows = individual.filter((c) => !cq || c.name.toLowerCase().includes(cq) || c.disciplineName.toLowerCase().includes(cq));
  const athRows = athletes.filter((a) => a.isActive && (!aq || a.fullName.toLowerCase().includes(aq))).map((a) => {
    const taken = cat ? entries.find((e) => e.categoryId === cat.id && e.athleteId === a.id && !e.removed) : undefined;
    const wrongGender = !!cat?.gender && cat.gender !== a.gender;
    const age = ageByYear(a.dob, eventStart);
    const outAge = !!cat && age != null && ((cat.ageMax != null && age > cat.ageMax) || (cat.ageMin != null && age < cat.ageMin));
    return { a, taken, wrongGender, outAge, age, disabled: !cat || !!taken || wrongGender };
  });
  const ath = athletes.find((a) => a.id === athId);
  const others = ath ? entries.filter((e) => e.athleteId === ath.id && !e.removed) : [];

  const send = () => {
    if (!cat || !ath) return;
    register.mutate(
      { eventId, categoryId: cat.id, athleteId: ath.id, athleteName: ath.fullName, categoryName: cat.name },
      { onSuccess: onClose },
    );
  };
  const submit = () => {
    setTried(true);
    if (!cat || !ath) return;
    if (others.length) setStage("health");
    else send();
  };

  if (stage === "newAthlete")
    return (
      <AthleteFormModal
        unitId={unitId}
        lockUnit
        athlete={null}
        defaultGender={cat?.gender ?? "M"}
        onClose={() => setStage("pick")}
        onSaved={(id) => {
          setAthId(id);
          setStage("pick");
        }}
      />
    );

  if (stage === "health" && cat && ath)
    return (
      <Modal
        open
        onClose={onClose}
        eyebrow={`${ath.fullName} · ${clubName}`}
        title="Cảnh báo sức khỏe: nhiều nội dung"
        note="Đây là cảnh báo, không chặn đăng ký."
        actions={
          <>
            <Button variant="ghost" icon="back" onClick={() => setStage("pick")}>
              Quay lại
            </Button>
            <Button variant="primary" loading={register.isPending} onClick={send}>
              Vẫn đăng ký
            </Button>
          </>
        }
      >
        <p className="rg-lead">
          <b>{ath.fullName}</b> đã có hồ sơ ở nội dung khác trong giải. Khuyến nghị mỗi VĐV thi một nội dung để đảm bảo sức khỏe.
        </p>
        <Card>
          {others.map((o) => (
            <div key={o.registrationId} className="lrow">
              <span className="grow">{o.categoryName}</span>
              <RegistrationStatusBadge status={o.status} />
            </div>
          ))}
          <div className="lrow">
            <span className="grow">
              <b>{cat.name}</b> (đang đăng ký)
            </span>
            <Badge tone="ink">Mới</Badge>
          </div>
        </Card>
      </Modal>
    );

  return (
    <Modal
      open
      onClose={onClose}
      size="lg"
      eyebrow={clubName}
      title="Đăng ký cá nhân"
      note={
        <>
          <b>{cat && ath ? `${ath.fullName} → ${cat.name}` : "Chọn hạng thi đấu và VĐV"}</b>
          {" · Nhập xong hồ sơ ở trạng thái Chờ duyệt."}
        </>
      }
      actions={
        <>
          <Button variant="ghost" onClick={onClose}>
            Hủy
          </Button>
          <Button variant="primary" disabled={loading || failed} loading={register.isPending} loadingText="Đang lưu…" onClick={submit}>
            Nhập đăng ký
          </Button>
        </>
      }
    >
      {failed ? <ErrorState what="hồ sơ VĐV của CLB" onRetry={() => {
        if (athletesQ.isError) athletesQ.refetch();
        if (entriesQ.isError) entriesQ.refetch();
      }} /> : loading ? <LoadingState label="Đang tải hồ sơ VĐV của CLB…" /> : (<>
      {individual.length === 0 && <Alert tone="warn">Giải chưa cấu hình hạng mục cá nhân. Cấu hình nội dung trước khi nhập đăng ký.</Alert>}
      <div className="split even">
        <Field as="div" label="1 · Hạng thi đấu" error={tried && !cat ? "Chọn hạng thi đấu." : undefined}>
          <SearchInput aria-label="Tìm hạng thi đấu" value={catQ} onChange={(e) => setCatQ(e.target.value)} placeholder="Tìm loại hình, kg, tên nội dung" />
          <div className="stack rg-picklist">
            {catRows.map((c) => (
              <button
                key={c.id}
                type="button"
                aria-pressed={c.id === catId}
                disabled={c.isLocked}
                className={cn("chip rg-pick", c.id === catId && "on")}
                onClick={() => {
                  setCatId(c.id);
                  setAthId(null);
                }}
              >
                <span className="tagk">{c.kg ? `${c.kg}kg` : "DUO"}</span>
                <span className="grow">
                  <b>{c.name}</b>
                  <div className="rg-pick-sub">
                    {c.disciplineName} · {genderLabel(c.gender)} · {ageRange(c.ageMin, c.ageMax)}
                  </div>
                </span>
                {c.isLocked && (
                  <Badge tone="outline">
                    <Icon name="lockSm" />
                    Đã khóa
                  </Badge>
                )}
              </button>
            ))}
          </div>
        </Field>
        <Field as="div" label={
          <span className="row sb">
            2 · VĐV của CLB
            <LinkButton icon="plus" onClick={() => setStage("newAthlete")}>
              Tạo VĐV mới
            </LinkButton>
          </span>
        } error={tried && !ath ? "Chọn VĐV để đăng ký." : undefined}>
          <SearchInput aria-label="Tìm VĐV" value={athQ} onChange={(e) => setAthQ(e.target.value)} placeholder="Tìm tên VĐV" />
          {!cat && <Help>Chọn hạng thi đấu trước để kiểm tra VĐV hợp lệ.</Help>}
          <div className="stack rg-picklist">
            {athRows.map(({ a, taken, wrongGender, outAge, age, disabled }) => (
              <button
                key={a.id}
                type="button"
                aria-pressed={a.id === athId}
                disabled={disabled}
                className={cn("chip rg-pick is-athlete", a.id === athId && "on")}
                onClick={() => setAthId(a.id)}
              >
                <span className="av" aria-hidden="true">
                  {initials(a.fullName)}
                </span>
                <span className="grow">
                  <b>{a.fullName}</b>
                  <div className="rg-pick-sub">
                    {a.dob ? `${formatDate(a.dob)} · ${age} tuổi` : "Thiếu ngày sinh"} · {genderLabel(a.gender)}
                  </div>
                </span>
                {taken && <Badge tone={STATUS_BADGE[taken.status].tone}>{`Đã ĐK · ${STATUS_BADGE[taken.status].label}`}</Badge>}
                {wrongGender && <Badge tone="red">Sai giới</Badge>}
                {outAge && <WarnChip icon={false}>Ngoài tuổi</WarnChip>}
              </button>
            ))}
          </div>
        </Field>
      </div>
      </>)}
    </Modal>
  );
}
