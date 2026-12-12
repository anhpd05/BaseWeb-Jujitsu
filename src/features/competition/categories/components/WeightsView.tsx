"use client";

import { useState } from "react";
import { Access } from "@/components/layout/Access";
import { Badge, Button, Card, ConfirmDialog, EmptyState, IconButton, PageHeader, Switch, Table, Tabs, type StatTone } from "@/components/ui";
import { useToast } from "@/store/toast";
import { NoEventState, useCurrentEvent } from "@/features/competition/events";
import { queryGate } from "@/components/layout/PageStates";
import { PERMS } from "@/lib/permissions";
import type { CategorySummary, DisciplineSummary } from "@/api/competition/categories";
import { useCategories, useDeleteCategory, useDeleteDiscipline, useDisciplines, useSetDisciplineActive } from "../hooks";
import { LockConfirmModal } from "./LockConfirmModal";
import { ageRange, categoryLabels, lockBadge, unlockBlocked } from "../model";
import { CategoryEditModal } from "./CategoryEditModal";
import { CategoryTiles } from "./CategoryTiles";
import { CategoryWizardModal } from "./CategoryWizardModal";
import { DisciplineFormModal } from "./DisciplineFormModal";

/** Màu loại hình theo thứ tự hiển thị (id do từng giải tạo nên không cố định): ô tatami, vạch ô số, vạch đầu khối. */
const DISC_PALETTE: { tone: StatTone; color: string }[] = [
  { tone: "blue", color: "var(--brand-cyan)" },
  { tone: "red", color: "var(--brand-red)" },
  { tone: "gold", color: "var(--brand-yellow)" },
  { tone: "green", color: "var(--brand-green)" },
  { tone: "amber", color: "var(--brand-orange)" },
];
const palette = (i: number) => DISC_PALETTE[i % DISC_PALETTE.length];

type Dialog =
  | { kind: "wizard" | "newDisc" }
  | { kind: "editCat" | "deleteCat" | "lockCat"; cat: CategorySummary }
  | { kind: "editDisc" | "deleteDisc"; disc: DisciplineSummary };

/** BTC-05 · Hạng cân & Nội dung */
export function WeightsView() {
  const current = useCurrentEvent();
  const { event, eventId } = current;
  const catsQ = useCategories(eventId);
  const discsQ = useDisciplines();
  const { data: cats = [] } = catsQ;
  const { data: discs = [], refetch } = discsQ;
  const toast = useToast();
  const delCat = useDeleteCategory();
  const setActive = useSetDisciplineActive();
  const delDisc = useDeleteDiscipline();
  const [tab, setTab] = useState<"cats" | "disc">("cats");
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const close = () => setDialog(null);
  const order = new Map(discs.map((d, i) => [d.id, i]));

  const gate = queryGate(current, catsQ, discsQ);
  if (gate) return gate;

  return (
    <Access perm={PERMS.CATEGORIES_LIST}>
      <PageHeader
        eyebrow="Quản trị"
        title="Hạng cân & Nội dung"
        subtitle="Nội dung = loại hình × giới tính × hạng cân × lứa tuổi, kèm cá nhân/đội và thể thức. Danh sách thuộc giải đang chọn."
        actions={
          tab === "cats" ? (
            event && <Access perm={PERMS.CATEGORIES_CREATE} hide>
              <Button variant="primary" size="lg" icon="plus" onClick={() => setDialog({ kind: "wizard" })}>
                {" Tạo nội dung hàng loạt"}
              </Button>
            </Access>
          ) : (
            <>
              <Button variant="ghost" icon="refresh" onClick={() => refetch().then(() => toast("Đã tải lại danh mục loại hình."))}>
                Tải lại
              </Button>
              <Access perm={PERMS.DISCIPLINES_CREATE} hide>
                <Button variant="primary" size="lg" icon="plus" onClick={() => setDialog({ kind: "newDisc" })}>
                  {" Thêm loại hình"}
                </Button>
              </Access>
            </>
          )
        }
      />
      <CategoryTiles
        tiles={cats.map((c) => ({ color: order.has(c.disciplineId) ? palette(order.get(c.disciplineId)!).color : "var(--muted)", ink: "var(--black)", title: c.name, label: c.kg ?? "D" }))}
        stats={discs.map((d, i) => [d.name, cats.filter((c) => c.disciplineId === d.id).length, palette(i).tone])}
        caption="Mỗi ô là một nội dung, cùng màu với loại hình ở dải số bên cạnh"
      />
      <Tabs
        value={tab}
        onChange={setTab}
        items={[
          { value: "cats", label: "Hạng cân & Nội dung", count: cats.length },
          { value: "disc", label: "Loại hình thi đấu", count: discs.length },
        ]}
      />

      {/* Nội dung thuộc từng giải: chưa có giải thì báo, không vẽ các khối loại hình rỗng. Tab loại hình dùng chung mọi giải. */}
      {tab === "cats" && !event && <NoEventState />}
      {tab === "cats" &&
        event &&
        discs.map((d, i) => {
          const list = cats.filter((c) => c.disciplineId === d.id);
          return (
            <Card key={d.id}>
              <div className={`card-h wt-disc is-k${i % DISC_PALETTE.length}`}>
                <div className="row" style={{ gap: 12 }}>
                  <span className="h2">{d.name}</span>
                  <span className="tag">{d.shortCode}</span>
                  <span className="wt-desc">{d.description}</span>
                  {!d.isActive && <Badge>Loại hình đang tắt</Badge>}
                </div>
                <span className="wt-count">{list.length} nội dung</span>
              </div>
              {list.length === 0 ? (
                <div className="wt-empty">
                  Chưa có nội dung nào của loại hình này trong giải.
                  <Access perm={PERMS.CATEGORIES_CREATE} hide>
                    <Button variant="ghost" size="sm" icon="plus" onClick={() => setDialog({ kind: "wizard" })}>
                      Tạo nội dung
                    </Button>
                  </Access>
                </div>
              ) : (
                <Table minWidth={960}>
                  <thead>
                    <tr>
                      <th>Nội dung</th>
                      <th>Hình thức</th>
                      <th>Giới · Hạng · Lứa</th>
                      <th>Thể thức</th>
                      <th>Đăng ký</th>
                      <th className="r">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody>
                    {list.map((c) => {
                      const l = categoryLabels(c);
                      return (
                        <tr key={c.id} className="hov">
                          <td>
                            <div style={{ fontWeight: 600 }}>{c.name}</div>
                            <div className="mono wt-sub">{c.code}</div>
                          </td>
                          <td>{l.typeLabel}</td>
                          <td>
                            <div className="row" style={{ gap: 6 }}>
                              <span className="tagk">{l.kgLabel}</span>
                              <span>{l.genderLabel}</span>
                              <span className="tag">{c.ageGroup}</span>
                            </div>
                            <div className="wt-sub">{ageRange(c.ageMin, c.ageMax)}</div>
                          </td>
                          <td style={{ fontSize: 12 }}>{l.formatLabel}</td>
                          <td className="wt-reg">
                            <Badge tone={lockBadge(c).tone}>{lockBadge(c).label}</Badge>
                            <small>
                              {c.total} VĐV · {c.approved} đã duyệt · {c.pending} chờ
                            </small>
                          </td>
                          <td>
                            <div className="acts" style={{ flexWrap: "nowrap" }}>
                              <Access perm={PERMS.CATEGORIES_UPDATE} hide>
                                <IconButton icon="edit" label="Sửa nội dung" onClick={() => setDialog({ kind: "editCat", cat: c })} />
                              </Access>
                              <Access perm={c.isLocked ? PERMS.CATEGORIES_UNLOCK : PERMS.CATEGORIES_LOCK} hide>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  icon={c.isLocked ? "unlock" : "lockSm"}
                                  disabled={!!unlockBlocked(c)}
                                  title={unlockBlocked(c) ?? undefined}
                                  onClick={() => setDialog({ kind: "lockCat", cat: c })}
                                >
                                  {c.isLocked ? "Mở đăng ký" : "Khóa đăng ký"}
                                </Button>
                              </Access>
                              <Access perm={PERMS.CATEGORIES_DELETE} hide>
                                <IconButton icon="trash" label="Xóa nội dung" tone="red" onClick={() => setDialog({ kind: "deleteCat", cat: c })} />
                              </Access>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </Table>
              )}
            </Card>
          );
        })}

      {tab === "disc" && (
        <Card>
          {discs.length === 0 ? (
            <EmptyState title="Chưa có loại hình" />
          ) : (
          <Table minWidth={900}>
            <thead>
              <tr>
                <th>Thứ tự</th>
                <th>Tên · Code · Viết tắt</th>
                <th>Mô tả</th>
                <th>Đang dùng</th>
                <th>Bật/tắt</th>
                <th className="r">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {discs.map((d) => (
                <tr key={d.id} className="hov">
                  <td className="num">{d.displayOrder}</td>
                  <td>
                    <div style={{ fontWeight: 600 }}>{d.name}</div>
                    <div className="mono" style={{ fontSize: 11 }}>
                      {d.code} · {d.shortCode}
                    </div>
                  </td>
                  <td style={{ fontSize: 12.5, color: "var(--ink2)", maxWidth: 360 }}>{d.description}</td>
                  <td>{d.usedBy} nội dung</td>
                  <td>
                    <Access perm={PERMS.DISCIPLINES_UPDATE} hide>
                      <Switch on={d.isActive} label={d.isActive ? "Đang bật" : "Đang tắt"} onToggle={() => setActive.mutate({ id: d.id, active: !d.isActive })} />
                    </Access>
                  </td>
                  <td>
                    <div className="acts">
                      <Access perm={PERMS.DISCIPLINES_UPDATE} hide>
                        <IconButton icon="edit" label="Sửa" onClick={() => setDialog({ kind: "editDisc", disc: d })} />
                      </Access>
                      <Access perm={PERMS.DISCIPLINES_DELETE} hide>
                        <IconButton icon="trash" label="Xóa" tone="red" onClick={() => setDialog({ kind: "deleteDisc", disc: d })} />
                      </Access>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
          )}
        </Card>
      )}

      {dialog?.kind === "wizard" && <CategoryWizardModal eventId={eventId} disciplines={discs} onClose={close} />}
      {dialog?.kind === "newDisc" && <DisciplineFormModal nextOrder={discs.length + 1} onClose={close} />}
      {dialog?.kind === "editDisc" && <DisciplineFormModal discipline={dialog.disc} nextOrder={discs.length + 1} onClose={close} />}
      {dialog?.kind === "editCat" && <CategoryEditModal category={dialog.cat} disciplines={discs} onClose={close} />}
      {dialog?.kind === "lockCat" && <LockConfirmModal category={dialog.cat} onClose={close} />}
      {dialog?.kind === "deleteCat" && (
        <ConfirmDialog
          title="Xóa nội dung"
          eyebrow={dialog.cat.name}
          body={
            dialog.cat.total
              ? [
                  `Nội dung đang có ${dialog.cat.total} hồ sơ đăng ký. Sau khi xóa, nội dung bị ẩn khỏi danh sách này.`,
                  "Hồ sơ, sơ đồ và kết quả gắn với nội dung không bị xóa theo nhưng không còn truy cập từ danh sách nội dung.",
                ]
              : ["Nội dung chưa có đăng ký nào."]
          }
          confirmLabel="Xóa nội dung"
          danger
          loading={delCat.isPending}
          onConfirm={() => delCat.mutate({ id: dialog.cat.id, name: dialog.cat.name }, { onSuccess: close })}
          onClose={close}
        />
      )}
      {dialog?.kind === "deleteDisc" && (
        <ConfirmDialog
          title="Xóa loại hình"
          eyebrow={dialog.disc.name}
          body={
            dialog.disc.usedBy
              ? [`Có ${dialog.disc.usedBy} nội dung (ở mọi giải) đang dùng loại hình này. Xóa loại hình sẽ ảnh hưởng tới tên, mã và bộ lọc của các nội dung đó.`]
              : ["Chưa có nội dung nào dùng loại hình này."]
          }
          confirmLabel="Xóa loại hình"
          danger
          loading={delDisc.isPending}
          onConfirm={() => delDisc.mutate({ id: dialog.disc.id, name: dialog.disc.name }, { onSuccess: close })}
          onClose={close}
        />
      )}
    </Access>
  );
}
