"use client";

import { useRouter } from "next/navigation";
import { Button, Card, CardFooter, CardHeader, CategoryCell, EmptyState, IconButton, LinkButton, Pager, PersonCell, Table, Tr, usePagination } from "@/components/ui";
import { useRegistrationActions, useRegistrations } from "../hooks";
import { pendingOldestFirst, registrationView } from "../model";
import { RegistrationDialogs, useRegistrationDialog } from "./RegistrationDialogs";
import { RegistrationStatusBadge } from "./RegistrationStatusBadge";

/** Dashboard widget: oldest pending entries with quick approve / reject. */
export function PendingRegistrationsCard({ eventId }: { eventId: string }) {
  const router = useRouter();
  const { data: all = [] } = useRegistrations(eventId);
  const actions = useRegistrationActions();
  const dialogs = useRegistrationDialog();
  const pending = pendingOldestFirst(all);
  const page = usePagination(pending, 5);

  return (
    <Card>
      <CardHeader title="Hồ sơ chờ duyệt" count={`${pending.length} hồ sơ`} actions={<LinkButton onClick={() => router.push("/btc/approval")}>Xem tất cả →</LinkButton>} />
      {pending.length === 0 ? (
        <EmptyState title="Không còn hồ sơ chờ duyệt">Mọi hồ sơ của giải đã được xử lý.</EmptyState>
      ) : (
        <>
          <Table minWidth={900}>
            <thead>
              <tr>
                <th>Vận động viên</th>
                <th>CLB</th>
                <th>Nội dung</th>
                <th>Ngày nộp</th>
                <th>Trạng thái</th>
                <th className="r">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {page.rows.map((r) => {
                const v = registrationView(r);
                return (
                  <Tr hover key={r.id}>
                    <td>
                      <PersonCell initials={v.initials} color={v.color} name={v.name} meta={`Hồ sơ #${r.id} · ${v.gender} · ${v.year}`} />
                    </td>
                    <td>
                      {v.unitShort}
                      <div className="m" style={{ fontSize: 11, color: "var(--muted)" }}>
                        {v.unit}
                      </div>
                    </td>
                    <td>
                      <CategoryCell tag={v.categoryTag} name={v.category} meta={v.categoryMeta} />
                    </td>
                    <td className="nw">{v.submitted}</td>
                    <td>
                      <RegistrationStatusBadge status={r.status} />
                    </td>
                    <td>
                      <div className="acts">
                        <Button variant="ghost" size="sm" icon="eye" onClick={() => dialogs.open("review", r.id)}>
                          Kiểm tra hồ sơ
                        </Button>
                        <IconButton icon="check" label="Duyệt" tone="green" onClick={() => actions.approve.mutate({ id: r.id, name: v.name })} />
                        <IconButton icon="x" label="Từ chối" tone="red" onClick={() => actions.reject.mutate({ id: r.id, name: v.name })} />
                      </div>
                    </td>
                  </Tr>
                );
              })}
            </tbody>
          </Table>
          <CardFooter>
            <span>Duyệt / từ chối xử lý riêng từng hồ sơ. Hồ sơ đã xử lý rời khỏi danh sách này.</span>
            <Pager p={page} />
          </CardFooter>
        </>
      )}
      <RegistrationDialogs dialog={dialogs.dialog} rows={all} actions={actions} onClose={dialogs.close} />
    </Card>
  );
}
