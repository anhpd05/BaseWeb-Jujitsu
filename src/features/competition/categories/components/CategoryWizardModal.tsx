"use client";

import { useState } from "react";
import { Alert, Button, Card, CardFooter, Chips, Help, Icon, IconButton, Input, KeyValue, Label, Modal, Segmented, Steps, Table } from "@/components/ui";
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

/** Tạo nhiều nội dung từ loại hình, giới tính, lứa tuổi và danh sách hạng cân. */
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
      eyebrow={d?.name ?? "Hạng cân & Nội dung"}
      title="Tạo nội dung hàng loạt"
      footerStart={
        step > 0 && (
          <Button variant="ghost" icon="back" onClick={() => setStep(step - 1)}>
            Quay lại
          </Button>
        )
      }
      note={!valid ? ["Chọn loại hình thi đấu.", "Chọn giới tính.", "", "Nhập hạng cân hợp lệ cho mỗi dòng."][step] : undefined}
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
              <Button variant="ghost" loading={create.isPending} loadingText="Đang tạo…" onClick={() => submit(true)}>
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
          <div className="wt-wizard-options">
            {disciplines
              .filter((x) => x.isActive)
              .map((x) => (
                <Button
                  key={x.id}
                  className="wt-wizard-option"
                  variant={x.id === discId ? "dark" : "default"}
                  aria-pressed={x.id === discId}
                  onClick={() => setDiscId(x.id)}
                >
                  <b>{x.name} · {x.shortCode}</b>
                  <small>{x.description}</small>
                </Button>
              ))}
          </div>
          <Help>Chỉ hiện loại hình đang bật.</Help>
        </>
      )}

      {step === 1 && (
        <>
          <div className="wt-wizard-fields">
            <Segmented<WizGender>
              label="Giới tính"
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
            Chọn hỗn hợp để tạo nội dung thi đấu theo đội cho <b>Duo System</b>.
          </Alert>
        </>
      )}

      {step === 2 && (
        <>
          <div className="field">
            <Label>Chọn nhóm tuổi</Label>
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
          <div className="fgrid wt-wizard-fields">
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
            Chọn nhóm tuổi có sẵn hoặc nhập giới hạn tuổi.{" "}
            {preset ? `${preset} · ${ageRange(amin, amax)}` : amin == null && amax == null ? "Bỏ trống: không giới hạn tuổi" : `Tùy chỉnh · ${ageRange(amin, amax)}`}.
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
          <Card>
            <Table minWidth={516} className="wt-wizard-table">
                <thead>
                  <tr>
                    <th className="stt" scope="col">STT</th>
                    <th className="wt-wizard-kg">Hạng cân (kg)</th>
                    <th>Tên sẽ tạo</th>
                    <th>Mã</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r, i) => (
                    <tr key={i}>
                      <td className="stt">{i + 1}</td>
                      <td>
                        <Input aria-label={`Hạng cân dòng ${i + 1}`} invalid={!!r.kg && gender !== "X" && !/^\+?\d+(\.\d+)?$/.test(r.kg.trim())} value={r.kg} onChange={(e) => setKgs(kgs.map((k, j) => (j === i ? e.target.value : k)))} placeholder="VD: 62" />
                      </td>
                      <td><b>{r.name}</b></td>
                      <td className="mono">{r.code}</td>
                      <td className="r">{kgs.length > 1 && <IconButton icon="x" label="Xóa dòng" tone="red" onClick={() => setKgs(kgs.filter((_, j) => j !== i))} />}</td>
                    </tr>
                  ))}
                </tbody>
            </Table>
            <CardFooter>
              <span>
                Tổng sẽ tạo: <b>{rows.length} nội dung</b>
              </span>
            </CardFooter>
          </Card>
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
              ["Hình thức", gender === "X" ? "Đội · Duo System" : "Cá nhân"],
              ["Thể thức", "Loại trực tiếp (mặc định)"],
              ["Số nội dung", <b key="n">{rows.length}</b>],
            ]}
          />
          <div className="card">
            {rows.map((r, i) => (
              <div key={i} className="lrow">
                <span className="mono wt-wizard-code">
                  {r.code}
                </span>
                <b>{r.name}</b>
              </div>
            ))}
          </div>
          <Alert tone="warn">
            Kiểm tra tên, mã và thể thức trước khi tạo nội dung.
          </Alert>
        </>
      )}
    </Modal>
  );
}
