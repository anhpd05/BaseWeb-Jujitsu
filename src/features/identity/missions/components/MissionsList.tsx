"use client";

import dynamic from "next/dynamic";
import { useCallback, useMemo, useState } from "react";
import { AdminList } from "@/components/patterns";
import { ConfirmDialog } from "@/components/ui";
import { withAccess } from "@/components/layout/withAccess";
import type { IMission, MissionAction, MissionPeriod, MissionTracking } from "@/api/identity/missions";
import { useCan } from "@/context/AuthContext";
import { PERMS } from "@/lib/permissions";
import { useDeleteMission, useMissions, useSaveMission } from "../hooks";
import { formatNumber } from "@/lib/format";
import { ACTION_LABEL, PERIOD_LABEL, TRACKING_LABEL } from "../model";

// Form chỉ tải khi mở lần đầu: không đưa vào bundle của màn danh sách.
const SchemaFormModal = dynamic(() => import("@/components/patterns/SchemaFormModal").then((m) => m.SchemaFormModal), { ssr: false });

const str = (v: string | boolean | null | undefined) => (typeof v === "string" ? v : "");
const int = (v: string | boolean | null | undefined) => Math.max(0, Math.floor(Number(v) || 0));
const options = <K extends string>(labels: Record<K, string>) => (Object.keys(labels) as K[]).map((value) => ({ value, label: labels[value] }));

/** Nội dung · Nhiệm vụ — nhiệm vụ ngày/tuần mà app fan hiển thị, kèm số Xu thưởng. Cần quyền MISSIONS_LIST (HOC withAccess). */
export const MissionsList = withAccess(MissionsListView, PERMS.MISSIONS_LIST);

function MissionsListView() {
  const { data: all = [], isLoading, isError, refetch } = useMissions();
  const save = useSaveMission();
  const del = useDeleteMission();
  const canCreate = useCan(PERMS.MISSIONS_CREATE);
  const canUpdate = useCan(PERMS.MISSIONS_UPDATE);
  const canDelete = useCan(PERMS.MISSIONS_DELETE);
  const [q, setQ] = useState("");
  const [period, setPeriod] = useState("all");
  const [form, setForm] = useState<{ mission: IMission | null } | null>(null);
  const [deleting, setDeleting] = useState<IMission | null>(null);
  const key = q.trim().toLowerCase();
  const rows = useMemo(
    () => all.filter((m) => (!key || m.title.toLowerCase().includes(key) || m.code.toLowerCase().includes(key)) && (period === "all" || m.period === period)),
    [all, key, period],
  );
  const dailyReward = useMemo(() => all.filter((m) => m.is_active && m.period === "DAILY").reduce((sum, m) => sum + m.reward, 0), [all]);
  const closeForm = useCallback(() => setForm(null), []);
  const editing = form?.mission ?? null;

  return (
    <>
      <AdminList
        eyebrow="Tổng quan · Nhiệm vụ"
        title="Nhiệm vụ & Xu"
        subtitle="Nhiệm vụ ngày và tuần trên app fan. Fan dùng Xu thưởng để đổi quà trên app, không đổi được thành tiền."
        addLabel="Thêm nhiệm vụ"
        onAdd={canCreate ? () => setForm({ mission: null }) : undefined}
        search={{ value: q, onChange: setQ, label: "Tìm nhiệm vụ", placeholder: "Tên hoặc mã nhiệm vụ" }}
        filters={[
          {
            label: "Kỳ",
            value: period,
            set: setPeriod,
            options: [["all", "Mọi kỳ"], ...(Object.keys(PERIOD_LABEL) as MissionPeriod[]).map((p) => [p, PERIOD_LABEL[p]] as [string, string])],
          },
        ]}
        filtered={!!key || period !== "all"}
        onReset={() => {
          setQ("");
          setPeriod("all");
        }}
        resetKey={`${key}|${period}`}
        loading={isLoading}
        error={isError}
        onRetry={() => refetch()}
        stats={[
          ["Đang bật", all.filter((m) => m.is_active).length, "green"],
          ["Hằng ngày", all.filter((m) => m.period === "DAILY").length, "ink"],
          ["Hằng tuần", all.filter((m) => m.period === "WEEKLY").length, "ink"],
          ["Xu tối đa mỗi ngày", dailyReward, "gold"],
        ]}
        cols={["Nhiệm vụ", "Kỳ", "Việc phải làm", "Trạng thái", { label: "Số lần", r: true }, { label: "Xu thưởng", r: true }]}
        minWidth={860}
        rows={rows.map((m) => ({
          key: m.id,
          cells: [
            { t: m.title, s: m.code },
            PERIOD_LABEL[m.period],
            { t: ACTION_LABEL[m.action], s: TRACKING_LABEL[m.tracking] },
            { badge: m.is_active ? { label: "Đang bật", tone: "ok" } : { label: "Đang tắt", tone: "neutral" } },
            { t: String(m.target), num: true },
            { t: formatNumber(m.reward), num: true },
          ],
          onClick: canUpdate ? () => setForm({ mission: m }) : undefined,
          deleteLabel: `Xóa nhiệm vụ “${m.title}”`,
          onDelete: canDelete
            ? () => setDeleting(m)
            : undefined,
        }))}
        emptyTitle="Chưa có nhiệm vụ"
        emptyHint="Thêm nhiệm vụ đầu tiên để app fan hiển thị."
      />
      {form && (
        <SchemaFormModal
          eyebrow={editing ? editing.title : "Nhiệm vụ"}
          title={editing ? "Sửa nhiệm vụ" : "Thêm nhiệm vụ"}
          note={editing ? "Mã nhiệm vụ không đổi được sau khi tạo." : "App gọi nhiệm vụ theo mã."}
          loading={save.isPending}
          fields={[
            ...(editing ? [] : [{ key: "code", label: "Mã", required: true, hint: "Chữ hoa, số, gạch dưới, vd. WATCH_VIDEO_3." }]),
            { key: "title", label: "Tên nhiệm vụ", required: true, value: editing?.title },
            { key: "period", label: "Kỳ", type: "select", required: true, value: editing?.period ?? "DAILY", options: options(PERIOD_LABEL) },
            { key: "action", label: "Việc phải làm", type: "select", required: true, value: editing?.action ?? "WATCH_VIDEO", options: options(ACTION_LABEL) },
            { key: "tracking", label: "Cách cộng tiến độ", type: "select", required: true, value: editing?.tracking ?? "CLIENT", options: options(TRACKING_LABEL) },
            { key: "target", label: "Số lần phải làm", type: "number", required: true, min: 1, value: editing?.target ?? 1 },
            { key: "reward", label: "Xu thưởng", type: "number", required: true, min: 1, value: editing?.reward ?? 10 },
            { key: "icon", label: "Icon", required: true, value: editing?.icon ?? "star", hint: "Vd. play-circle." },
            { key: "display_order", label: "Thứ tự hiển thị", type: "number", min: 0, value: editing?.display_order ?? all.length + 1 },
            { key: "is_active", label: "Đang bật", type: "switch", value: editing?.is_active ?? true },
          ]}
          onClose={closeForm}
          onSubmit={(v) =>
            save.mutate(
              {
                id: editing?.id ?? null,
                input: {
                  code: editing?.code ?? str(v.code).trim().toUpperCase(),
                  title: str(v.title).trim(),
                  icon: str(v.icon).trim(),
                  period: str(v.period) as MissionPeriod,
                  action: str(v.action) as MissionAction,
                  tracking: str(v.tracking) as MissionTracking,
                  target: int(v.target),
                  reward: int(v.reward),
                  display_order: int(v.display_order),
                  is_active: v.is_active === true,
                },
              },
              { onSuccess: () => setForm(null) },
            )
          }
        />
      )}
      {deleting && (
        <ConfirmDialog
          title="Xóa nhiệm vụ"
          eyebrow={deleting.title}
          body={["Nhiệm vụ biến mất khỏi app. Nhiệm vụ đã có fan nhận thưởng thì không xóa được, hãy tắt."]}
          confirmLabel="Xóa nhiệm vụ"
          danger
          loading={del.isPending}
          onConfirm={() => del.mutate({ id: deleting.id, title: deleting.title }, { onSettled: () => setDeleting(null) })}
          onClose={() => setDeleting(null)}
        />
      )}
    </>
  );
}
