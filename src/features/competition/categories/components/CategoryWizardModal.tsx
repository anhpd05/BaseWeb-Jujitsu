"use client";

import { useState } from "react";
import { Alert, Button, Chips, Help, Icon, IconButton, Input, KeyValue, Label, Modal, Segmented, Steps } from "@/components/ui";
import type { AgePreset } from "@/types/domain";
import type { DisciplineSummary } from "@/api/competition/categories";
import { useCreateCategories } from "../hooks";
import { ageRange } from "../model";

type WizGender = "M" | "F" | "X";

const PRESETS: Record<AgePreset, [number | null, number | null]> = { U14: [null, 13], U16: [14, 15], U18: [16, 17], O18: [18, null] };

/** Suggested weight classes per gender and age group. */
const KG_PRESETS: Record<"M" | "F", Record<AgePreset, number[]>> = {
  M: { O18: [56, 62, 69, 77, 85, 94], U18: [46, 50, 55, 60, 66, 73], U16: [38, 42, 46, 50, 55, 60], U14: [30, 34, 38, 42, 46] },
  F: { O18: [45, 48, 52, 57, 63, 70], U18: [40, 44, 48, 52, 57, 63], U16: [36, 40, 44, 48, 52], U14: [28, 32, 36, 40, 44] },
};

const STEPS = ["Loại hình", "Giới tính", "Lứa tuổi", "Hạng cân", "Xác nhận"];

/** Creates several categories at once: discipline × gender × age group × a list of weight classes. */
export function CategoryWizardModal({ eventId, disciplines, onClose }: { eventId: string; disciplines: DisciplineSummary[]; onClose: () => void }) {
  const create = useCreateCategories();
  const [step, setStep] = useState(0);
  const [discId, setDiscId] = useState<number | null>(null);
  const [gender, setGender] = useState<WizGender | undefined>();
  const [preset, setPreset] = useState<AgePreset | "">("");
  const [ageMin, setAgeMin] = useState("");
  const [ageMax, setAgeMax] = useState("");
  const [kgs, setKgs] = useState<string[]>([""]);
  const [failed, setFailed] = useState<{ name: string; reason: string }[]>([]);

  const d = disciplines.find((x) => x.id === discId);
  const [amin, amax] = preset ? PRESETS[preset] : [ageMin === "" ? null : +ageMin, ageMax === "" ? null : +ageMax];
  const ageLabel = preset || (amin == null && amax == null ? "" : `${amin ?? ""}–${amax ?? ""} tuổi`);
  const gl = gender === "M" ? "Nam" : gender === "F" ? "Nữ" : "Hỗn hợp";
  const rows = kgs.map((kg) => ({
    kg,
    name: d ? `${d.name} ${gl}${kg ? ` ${kg}kg` : ""}${ageLabel ? ` ${ageLabel}` : ""}` : "—",
    code: d ? `${d.shortCode || ""}${gender ?? ""}${kg || ""}` : "—",
  }));
  const valid = [!!d, !!gender, true, kgs.length > 0 && kgs.every((k) => gender === "X" || /^\+?\d+(\.\d+)?$/.test(k.trim())), true][step];

  const submit = (keepOpen: boolean) =>
    create.mutate(
      { eventId, spec: { disciplineId: discId!, gender: gender!, ageMin: amin, ageMax: amax }, rows },
      {
        onSuccess: (r) => {
          if (r.failed.length) {
            setKgs(r.failed.map((x) => x.kg));
            setFailed(r.failed);
            setStep(3);
          } else if (keepOpen) {
            setKgs([""]);
            setFailed([]);
            setStep(3);
          } else onClose();
        },
      },
    );

  const kgPreset = gender && gender !== "X" ? (preset || "O18") : null;

  return (
    <Modal
      open
      onClose={onClose}
      size="lg"
      eyebrow="Tạo nội dung hàng loạt"
      title="Wizard nội dung"
      footerStart={
        step > 0 && (
          <Button variant="ghost" icon="back" onClick={() => setStep(step - 1)}>
            Quay lại
          </Button>
        )
      }
      note=""
      actions={
        <>
          {step < 4 && (
            <Button variant="dark" disabled={!valid} onClick={() => valid && setStep(step + 1)}>
              {"Tiếp "}
              <Icon name="chevron" />
            </Button>
          )}
          {step === 4 && (
            <>
              <Button variant="ghost" onClick={() => submit(true)}>
                Tạo rồi tiếp tục
              </Button>
              <Button variant="primary" loading={create.isPending} loadingText="Đang tạo…" onClick={() => submit(false)}>
                Tạo và đóng
              </Button>
            </>
          )}
        </>
      }
    >
      <Steps steps={STEPS} current={step} />

      {step === 0 && (
        <>
          <div className="grid-cards" style={{ gridTemplateColumns: "repeat(auto-fill,minmax(220px,1fr))" }}>
            {disciplines
              .filter((x) => x.isActive)
              .map((x) => (
                <button
                  key={x.id}
                  type="button"
                  className={`chip ${x.id === discId ? "on" : ""}`}
                  style={{ textAlign: "left", padding: 14, display: "flex", flexDirection: "column", gap: 4 }}
                  onClick={() => setDiscId(x.id)}
                >
                  <b style={{ fontSize: 15 }}>
                    {x.name} · {x.shortCode}
                  </b>
                  <span style={{ fontSize: 12, fontWeight: 500, opacity: 0.85 }}>{x.description}</span>
                </button>
              ))}
          </div>
          <Help>Chỉ hiện loại hình đang bật.</Help>
        </>
      )}

      {step === 1 && (
        <>
          <div style={{ maxWidth: 420 }}>
            <Segmented<WizGender>
              value={gender}
              onChange={setGender}
              options={[
                { value: "M", label: "Nam" },
                { value: "F", label: "Nữ" },
                { value: "X", label: "Hỗn hợp" },
              ]}
            />
          </div>
          <Alert tone="info">
            Hỗn hợp áp dụng cho <b>Duo System</b> — nội dung tạo ra là dạng đội (TEAM), không gửi trường giới tính.
          </Alert>
        </>
      )}

      {step === 2 && (
        <>
          <div className="field">
            <Label>Chọn một preset</Label>
            <Chips<AgePreset | "">
              value={preset}
              onChange={(k) => {
                setPreset(preset === k ? "" : k);
                setAgeMin("");
                setAgeMax("");
              }}
              options={(["U14", "U16", "U18", "O18"] as const).map((k) => ({ value: k, label: k }))}
            />
          </div>
          <div className="fgrid" style={{ maxWidth: 420 }}>
            <label className="field">
              <Label>Hoặc tuổi từ</Label>
              <Input type="number" value={ageMin} onChange={(e) => (setAgeMin(e.target.value), setPreset(""))} />
            </label>
            <label className="field">
              <Label>đến</Label>
              <Input type="number" value={ageMax} onChange={(e) => (setAgeMax(e.target.value), setPreset(""))} />
            </label>
          </div>
          <Help>
            Preset và tuổi tùy chỉnh loại trừ nhau.{" "}
            {preset ? `Preset ${preset} · ${ageRange(amin, amax)}` : amin == null && amax == null ? "Bỏ trống: không giới hạn tuổi" : `Tùy chỉnh · ${ageRange(amin, amax)}`}.
          </Help>
        </>
      )}

      {step === 3 && (
        <>
          {failed.length > 0 && (
            <Alert tone="err">
              <b>Chỉ giữ lại các dòng lỗi:</b>
              <ul>
                {failed.map((x) => (
                  <li key={x.name}>
                    {x.name} — {x.reason}
                  </li>
                ))}
              </ul>
            </Alert>
          )}
          <div className="row sb">
            <Label>Hạng cân (kg)</Label>
            <div className="row">
              {kgPreset && gender !== "X" && gender && (
                <Button variant="ghost" size="sm" onClick={() => setKgs(KG_PRESETS[gender][kgPreset].map(String))}>
                  Áp hạng cân {gender === "M" ? "Nam" : "Nữ"} {kgPreset}
                </Button>
              )}
              <Button variant="ghost" size="sm" icon="plus" onClick={() => setKgs([...kgs, ""])}>
                Thêm dòng
              </Button>
            </div>
          </div>
          {gender === "X" && <Help>Duo System có thể để trống hạng cân.</Help>}
          <div className="card">
            <div className="tw">
              <table className="tbl">
                <thead>
                  <tr>
                    <th style={{ width: 140 }}>Kg</th>
                    <th>Tên sẽ tạo</th>
                    <th>Mã</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r, i) => (
                    <tr key={i}>
                      <td>
                        <Input style={{ height: 34 }} value={r.kg} onChange={(e) => setKgs(kgs.map((k, j) => (j === i ? e.target.value : k)))} placeholder="VD: 62" />
                      </td>
                      <td style={{ fontWeight: 600 }}>{r.name}</td>
                      <td className="mono">{r.code}</td>
                      <td className="r">{kgs.length > 1 && <IconButton icon="x" label="Xóa dòng" tone="red" onClick={() => setKgs(kgs.filter((_, j) => j !== i))} />}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="card-f">
              <span>
                Tổng sẽ tạo: <b>{rows.length} nội dung</b>
              </span>
            </div>
          </div>
          <Help>Sức chứa nhập sau ở màn Sửa nội dung — dòng hạng hiện chỉ nhận kg.</Help>
        </>
      )}

      {step === 4 && (
        <>
          <KeyValue
            items={[
              ["Loại hình", d?.name ?? "—"],
              ["Giới tính", gender ? gl : "—"],
              ["Lứa tuổi", ageLabel || "Không giới hạn tuổi"],
              ["Hình thức", gender === "X" ? "Đội (TEAM) · Duo System" : "Cá nhân (INDIVIDUAL)"],
              ["Thể thức", "SINGLE_ELIMINATION (mặc định)"],
              ["Số nội dung", <b key="n">{rows.length}</b>],
            ]}
          />
          <div className="card">
            {rows.map((r, i) => (
              <div key={i} className="lrow">
                <span className="mono" style={{ width: 90 }}>
                  {r.code}
                </span>
                <b>{r.name}</b>
              </div>
            ))}
          </div>
          <Alert tone="warn">
            Tên, mã và thể thức theo cách hệ thống hiện tạo — <b>chưa phải xác nhận luật Jujitsu</b>.
          </Alert>
        </>
      )}
    </Modal>
  );
}
