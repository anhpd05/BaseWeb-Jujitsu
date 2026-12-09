"use client";

import { useState } from "react";
import { Alert, Badge, Button, Card, Help, Icon, LinkButton, Modal, SearchInput, WarnChip } from "@/components/ui";
import { AthleteFormModal, useAthletes } from "@/features/competition/athletes";
import { ageRange, type CategorySummary } from "@/features/competition/categories";
import { cn } from "@/lib/cn";
import { ageByYear, formatDate, genderLabel, initials } from "@/lib/format";
import { useAthleteEntries, useRegisterIndividual } from "../entry-hooks";
import { STATUS_BADGE } from "../model";
import { RegistrationStatusBadge } from "./RegistrationStatusBadge";

/** BTC registers one athlete of the chosen club into an individual category. Warns (never blocks) when the athlete has other entries. */
export function RegisterIndividualModal({ eventId, eventStart, unitId, categories, onClose }: {
  eventId: string;
  eventStart: string;
  unitId: number;
  categories: CategorySummary[];
  onClose: () => void;
}) {
  const { data: athletes = [] } = useAthletes(unitId);
  const { data: entries = [] } = useAthleteEntries(eventId, unitId);
  const register = useRegisterIndividual();
  const [catQ, setCatQ] = useState("");
  const [athQ, setAthQ] = useState("");
  const [catId, setCatId] = useState("");
  const [athId, setAthId] = useState<number | null>(null);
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
  const submit = () => (others.length ? setStage("health") : send());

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
        eyebrow="Cảnh báo sức khỏe"
        title="VĐV đăng ký nhiều nội dung"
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
        <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.55 }}>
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
      eyebrow="Đăng ký cá nhân"
      title="Chọn hạng thi đấu và VĐV"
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
          <Button variant="primary" disabled={!cat || !ath} loading={register.isPending} loadingText="Đang lưu…" onClick={submit}>
            Nhập đăng ký
          </Button>
        </>
      }
    >
      {individual.length === 0 && <Alert tone="warn">Giải chưa cấu hình hạng mục cá nhân. Cấu hình nội dung trước khi nhập đăng ký.</Alert>}
      <div className="split even">
        <div className="stack">
          <span className="lbl">1 · Hạng thi đấu</span>
          <SearchInput value={catQ} onChange={(e) => setCatQ(e.target.value)} placeholder="Tìm loại hình, kg, tên nội dung" />
          <div className="stack" style={{ gap: 6, maxHeight: 380, overflowY: "auto" }}>
            {catRows.map((c) => (
              <button
                key={c.id}
                type="button"
                className={cn("chip", c.id === catId && "on", c.isLocked && "dis")}
                style={{ textAlign: "left", display: "flex", alignItems: "center", gap: 10, padding: "10px 12px" }}
                onClick={() => {
                  if (c.isLocked) return;
                  setCatId(c.id);
                  setAthId(null);
                }}
              >
                <span className="tagk">{c.kg ? `${c.kg}kg` : "DUO"}</span>
                <span className="grow">
                  <b style={{ fontSize: 13 }}>{c.name}</b>
                  <div style={{ fontSize: 11.5, fontWeight: 500, opacity: 0.8 }}>
                    {c.disciplineName} · {genderLabel(c.gender)} · {ageRange(c.ageMin, c.ageMax)}
                  </div>
                </span>
                {c.isLocked && (
                  <span className="badge">
                    <Icon name="lockSm" />
                    Đã khóa
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>
        <div className="stack">
          <div className="row sb">
            <span className="lbl">2 · VĐV của CLB</span>
            <LinkButton icon="plus" onClick={() => setStage("newAthlete")}>
              Tạo VĐV mới
            </LinkButton>
          </div>
          <SearchInput value={athQ} onChange={(e) => setAthQ(e.target.value)} placeholder="Tìm tên VĐV" />
          {!cat && <Help>Chọn hạng thi đấu trước để kiểm tra VĐV hợp lệ.</Help>}
          <div className="stack" style={{ gap: 6, maxHeight: 380, overflowY: "auto" }}>
            {athRows.map(({ a, taken, wrongGender, outAge, age, disabled }) => (
              <button
                key={a.id}
                type="button"
                className={cn("chip", a.id === athId && "on", disabled && "dis")}
                style={{ textAlign: "left", display: "flex", alignItems: "center", gap: 10, padding: "8px 10px" }}
                onClick={() => !disabled && setAthId(a.id)}
              >
                <span className="av" style={{ width: 30, height: 30 }}>
                  {initials(a.fullName)}
                </span>
                <span className="grow">
                  <b style={{ fontSize: 13 }}>{a.fullName}</b>
                  <div style={{ fontSize: 11.5, fontWeight: 500, opacity: 0.8 }}>
                    {a.dob ? `${formatDate(a.dob)} · ${age} tuổi` : "Thiếu ngày sinh"} · {genderLabel(a.gender)}
                  </div>
                </span>
                {taken && <Badge tone={STATUS_BADGE[taken.status].tone}>{`Đã ĐK · ${STATUS_BADGE[taken.status].label}`}</Badge>}
                {wrongGender && <Badge tone="red">Sai giới</Badge>}
                {outAge && <WarnChip icon={false}>Ngoài tuổi</WarnChip>}
              </button>
            ))}
          </div>
        </div>
      </div>
    </Modal>
  );
}
