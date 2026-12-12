"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Access } from "@/components/layout/Access";
import { queryGate, StateFrame } from "@/components/layout/PageStates";
import { Alert, Button, Card, CardHeader, ConfirmDialog, Field, Icon, Input, LinkButton, PageHeader, Select } from "@/components/ui";
import { IMAGE_ACCEPT } from "@/api/competition/uploads";
import { useImageUpload } from "@/lib/use-image-upload";
import { formatDate } from "@/lib/format";
import { PERMS } from "@/lib/permissions";
import type { EventStatus } from "@/types/domain";
import type { EventSummary } from "@/api/competition/events";
import { useDeleteEvent, useEvents, useSaveEvent } from "../hooks";
import { EventPoster } from "./EventPoster";

type Form = { name: string; status: EventStatus; sd: string; st: string; od: string; ot: string; cd: string; ct: string; loc: string; addr: string; poster: string | null };

const split = (iso: string | null) => (iso ? [iso.slice(0, 10), iso.slice(11, 16)] : ["", ""]);
const join = (d: string, t: string) => (d ? `${d}T${t || "00:00"}` : null);

function initialForm(e?: EventSummary): Form {
  if (!e) return { name: "", status: "UPCOMING", sd: "", st: "08:00", od: "", ot: "", cd: "", ct: "", loc: "", addr: "", poster: null };
  const [sd, st] = split(e.startTime);
  const [od, ot] = split(e.registrationOpenAt);
  const [cd, ct] = split(e.registrationCloseAt);
  return { name: e.name, status: e.status, sd, st, od, ot, cd, ct, loc: e.locationName, addr: e.locationAddress, poster: e.posterUrl };
}

function validate(f: Form) {
  const errs: Partial<Record<"name" | "start" | "close" | "time", string>> = {};
  if (!f.name.trim()) errs.name = "Nhập tên giải.";
  if (!f.sd || !f.st) errs.start = "Chọn ngày và giờ bắt đầu.";
  if (f.od && f.cd && f.cd + (f.ct || "00:00") <= f.od + (f.ot || "00:00")) errs.close = "Thời điểm đóng đăng ký phải sau thời điểm mở.";
  if ((f.od && !f.ot) || (f.cd && !f.ct)) errs.time = "Mốc đăng ký cần đủ ngày và giờ, hoặc để trống cả hai.";
  return errs;
}

/** Create (`eventId` undefined) or edit an event. */
export function EventFormView({ eventId }: { eventId?: string }) {
  const eventsQ = useEvents();
  const gate = queryGate(eventsQ);
  if (gate) return gate;
  const event = eventId ? eventsQ.data?.find((e) => e.id === eventId) : undefined;
  if (eventId && !event)
    return (
      <StateFrame title="Không tìm thấy giải">
        <span>Giải này đã bị xóa hoặc đường dẫn không đúng.</span>
        <div className="st-acts">
          <Button variant="primary" icon="back" href="/btc/events">
            Về danh sách giải
          </Button>
        </div>
      </StateFrame>
    );
  return (
    <Access perm={eventId ? PERMS.EVENTS_UPDATE : PERMS.EVENTS_CREATE}>
      <EventForm key={eventId ?? "new"} event={event} />
    </Access>
  );
}

function EventForm({ event }: { event?: EventSummary }) {
  const router = useRouter();
  const save = useSaveEvent();
  const del = useDeleteEvent();
  const posterUpload = useImageUpload("event_poster");
  const [f, setF] = useState<Form>(() => initialForm(event));
  const [tried, setTried] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const set = <K extends keyof Form>(k: K) => (v: Form[K]) => setF((x) => ({ ...x, [k]: v }));
  const errs = validate(f);
  const err = (k: keyof typeof errs) => (tried ? errs[k] : undefined);
  const back = () => router.push("/btc/events");

  const submit = () => {
    if (Object.keys(errs).length) return setTried(true);
    save.mutate(
      {
        id: event?.id ?? null,
        input: {
          name: f.name,
          status: f.status,
          startTime: join(f.sd, f.st)!,
          registrationOpenAt: join(f.od, f.ot),
          registrationCloseAt: join(f.cd, f.ct),
          locationName: f.loc,
          locationAddress: f.addr,
          posterUrl: f.poster,
        },
      },
      { onSuccess: back },
    );
  };

  const window =
    f.od || f.cd
      ? `Chỉ nhận đăng ký trong khung ${f.od ? `${formatDate(f.od)} ${f.ot}` : "không giới hạn"} → ${f.cd ? `${formatDate(f.cd)} ${f.ct}` : "không giới hạn"}.`
      : "Không đặt mốc: nhận đăng ký không giới hạn thời gian.";

  // Field as="div" không gắn nhãn cho ô con: tự đặt aria-label để trình đọc màn hình đọc được.
  const dateTime = (d: keyof Form, t: keyof Form, label: string) => (
    <div className="row" style={{ flexWrap: "nowrap" }}>
      <Input type="date" aria-label={`${label}: ngày`} value={f[d] as string} onChange={(e) => set(d)(e.target.value)} />
      <Input type="time" aria-label={`${label}: giờ`} style={{ maxWidth: 120 }} value={f[t] as string} onChange={(e) => set(t)(e.target.value)} />
    </div>
  );

  return (
    <>
      <PageHeader back={{ label: "Danh sách giải", onClick: back }} eyebrow={event ? event.name : "Quản trị · Giải mới"} title={event ? "Sửa giải đấu" : "Tạo giải đấu"} subtitle="Thông tin chung, thời gian đăng ký và địa điểm của giải." />
      <div className="split">
        <Card>
          <CardHeader title="Thông tin giải" />
          <div className="card-b fgrid">
            <Field label="Tên giải" required full error={err("name")}>
              <Input invalid={!!err("name")} value={f.name} onChange={(e) => set("name")(e.target.value)} placeholder="VD: Giải Vô địch Jujitsu Quốc gia 2027" />
            </Field>
            <Field label="Trạng thái" as="div">
              <Select
                value={f.status}
                onChange={(e) => set("status")(e.target.value as EventStatus)}
                options={[
                  { value: "UPCOMING", label: "Sắp tới (UPCOMING)" },
                  { value: "LIVE", label: "Đang đấu (LIVE)" },
                  { value: "ENDED", label: "Đã kết thúc (ENDED)" },
                ]}
              />
            </Field>
            <Field label="Thời gian bắt đầu" required as="div" error={err("start")}>
              {dateTime("sd", "st", "Thời gian bắt đầu")}
            </Field>
            <Field label="Mở đăng ký" hint="có thể bỏ trống" as="div">
              {dateTime("od", "ot", "Mở đăng ký")}
            </Field>
            <Field label="Đóng đăng ký" hint="có thể bỏ trống" as="div" error={err("close") ?? err("time")}>
              {dateTime("cd", "ct", "Đóng đăng ký")}
            </Field>
            <div className="field full">
              <Alert tone="info">{window} Nếu đặt cả hai mốc, thời điểm đóng phải sau thời điểm mở.</Alert>
            </div>
            <Field label="Tên nhà thi đấu">
              <Input value={f.loc} onChange={(e) => set("loc")(e.target.value)} placeholder="VD: Nhà thi đấu Hà Nội" />
            </Field>
            <Field label="Địa chỉ chi tiết">
              <Input value={f.addr} onChange={(e) => set("addr")(e.target.value)} placeholder="Số nhà, đường, quận/huyện, tỉnh/thành" />
            </Field>
          </div>
          <div className="mf">
            {event && (
              <Button variant="danger" icon="trash" onClick={() => setConfirmDelete(true)}>
                Xóa giải
              </Button>
            )}
            <span className="note">Trường có dấu * là bắt buộc.</span>
            <div className="row">
              <Button variant="ghost" onClick={back}>
                Hủy
              </Button>
              <Button variant="primary" loading={save.isPending} loadingText="Đang lưu…" onClick={submit}>
                {event ? "Lưu thay đổi" : "Tạo giải"}
              </Button>
            </div>
          </div>
        </Card>
        <div className="stack">
          <Card>
            <CardHeader title="Poster" actions={f.poster ? <LinkButton onClick={() => set("poster")(null)}>Gỡ ảnh</LinkButton> : undefined} />
            <div className="card-b stack">
              <label className="upload" style={{ minHeight: 220 }} aria-busy={posterUpload.busy}>
                <input
                  type="file"
                  accept={IMAGE_ACCEPT}
                  disabled={posterUpload.busy}
                  onChange={async (e) => {
                    const input = e.currentTarget;
                    const file = input.files?.[0];
                    if (!file) return;
                    const url = await posterUpload.pick(file);
                    input.value = ""; // chọn lại đúng file cũ (sau khi gỡ) vẫn kích hoạt onChange
                    if (url) set("poster")(url);
                  }}
                />
                {/* eslint-disable-next-line @next/next/no-img-element -- ảnh Cloudinary, không qua next/image */}
                {f.poster && <img src={f.poster} alt="" />}
                <Icon name="upload" />
                <b>{posterUpload.busy ? "Đang tải lên…" : "Tải ảnh poster"}</b>
                <span>PNG/JPG/WebP · tối đa 4 MB</span>
              </label>
            </div>
          </Card>
          <Card>
            <div className="card-h">
              <div className="h3">Xem trước thẻ giải</div>
            </div>
            <EventPoster word={event?.posterWord ?? "GIẢI ĐẤU"} startTime={f.sd || null} posterUrl={f.poster} corner={f.name || "Tên giải"} style={{ minHeight: 170 }} />
          </Card>
        </div>
      </div>
      {confirmDelete && event && (
        <ConfirmDialog
          title="Xóa giải đấu"
          eyebrow="Thao tác không hoàn tác"
          body={[`Xóa "${event.name}" khỏi toàn hệ thống.`, "Khác với Ẩn khỏi trang công khai: thao tác này không thể khôi phục từ giao diện."]}
          confirmLabel="Xóa giải"
          danger
          loading={del.isPending}
          onConfirm={() => del.mutate({ id: event.id, name: event.name }, { onSuccess: back })}
          onClose={() => setConfirmDelete(false)}
        />
      )}
    </>
  );
}
